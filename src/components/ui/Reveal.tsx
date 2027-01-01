'use client';

import React, { useEffect, useRef, useState } from 'react';

export type RevealVariant = 'up' | 'down' | 'left' | 'right' | 'scale' | 'fade';

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  variant?: RevealVariant;
  /** Stagger delay in milliseconds (prefer 80ms / 8pt multiples) */
  delay?: number;
  /** Whether to trigger animation only once when entering viewport */
  once?: boolean;
  as?: 'div' | 'section' | 'article' | 'header' | 'li';
}

/**
 * Scroll-triggered motion reveal wrapper with reduced-motion and viewport failsafes.
 */
export const Reveal: React.FC<RevealProps> = ({
  children,
  className = '',
  variant = 'up',
  delay = 0,
  once = true,
  as = 'div',
}) => {
  const ref = useRef<HTMLElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    const rect = node.getBoundingClientRect();
    const viewHeight = window.innerHeight || document.documentElement.clientHeight;
    if (rect.top <= viewHeight * 0.96 && rect.bottom >= 0) {
      setIsVisible(true);
      if (once) return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
            if (once) observer.unobserve(entry.target);
          } else if (!once) {
            setIsVisible(false);
          }
        });
      },
      {
        threshold: 0.04,
        rootMargin: '0px 0px -24px 0px',
      }
    );

    observer.observe(node);

    // Failsafe so content never remains hidden on non-standard viewports or anchor jumps
    const failsafe = window.setTimeout(() => setIsVisible(true), 1200 + delay);

    return () => {
      observer.disconnect();
      window.clearTimeout(failsafe);
    };
  }, [once, delay]);

  const Component = as as React.ElementType;

  return (
    <Component
      ref={ref}
      style={delay > 0 ? { transitionDelay: `${delay}ms` } : undefined}
      className={`reveal-base reveal-${variant} ${isVisible ? 'is-revealed' : ''} ${className}`.trim()}
    >
      {children}
    </Component>
  );
};

export default Reveal;
