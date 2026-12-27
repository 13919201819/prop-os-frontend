import React from 'react';
import { Cookie } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { LegalModalType } from '../legal/LegalModals';
import { publicAsset } from '../../lib/env';

interface FooterProps {
  onOpenLegalModal: (type: LegalModalType) => void;
  cookieConsent: 'accepted' | 'declined' | null;
}

export const Footer: React.FC<FooterProps> = ({ onOpenLegalModal, cookieConsent }) => {
  const { darkMode } = useApp();

  return (
    <footer className="bg-white dark:bg-[#05080f] border-t border-slate-200 dark:border-slate-800/80 py-6 sm:py-8 px-4 sm:px-6 text-xs text-slate-500 dark:text-slate-400 transition-colors">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Top Footer Tier */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
          
          {/* Logo */}
          <div className="flex items-center gap-3 cursor-pointer notranslate" translate="no">
            <img
              src={publicAsset(darkMode ? '/logo-dark.png' : '/logo-light.png')}
              alt="PropOS Logo"
              className="h-8 sm:h-10 object-contain transition-all duration-300"
            />
          </div>

          {/* Legal Navigation Links */}
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2.5 sm:gap-6 font-semibold text-slate-600 dark:text-slate-300">
            <a
              href="#contact"
              className="hover:text-blue-600 dark:hover:text-blue-400 transition cursor-pointer"
            >
              Contact Us
            </a>

            <button
              onClick={() => onOpenLegalModal('terms')}
              className="hover:text-blue-600 dark:hover:text-blue-400 transition cursor-pointer"
            >
              Terms and Conditions
            </button>
            
            <button
              onClick={() => onOpenLegalModal('privacy')}
              className="hover:text-blue-600 dark:hover:text-blue-400 transition cursor-pointer"
            >
              Privacy Policy
            </button>
            
            <button
              onClick={() => onOpenLegalModal('disclaimer')}
              className="hover:text-blue-600 dark:hover:text-blue-400 transition cursor-pointer"
            >
              Disclaimer
            </button>

            <button
              onClick={() => onOpenLegalModal('cookies')}
              className="hover:text-blue-600 dark:hover:text-blue-400 transition flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-amber-600 dark:text-amber-400 cursor-pointer"
            >
              <Cookie className="w-3.5 h-3.5" />
              <span>Cookies ({cookieConsent === 'accepted' ? 'Accepted' : cookieConsent === 'declined' ? 'Declined' : 'Preferences'})</span>
            </button>
          </div>

        </div>

        {/* Bottom Copyright & Centered Developer Attribution (Single Line) */}
        <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-4 text-[11px] text-slate-500 dark:text-slate-400 pt-5 border-t border-slate-200/80 dark:border-slate-800/60">
          <p className="text-center md:text-left font-medium">
            © 2026 PropSales AI Technologies Inc. All rights reserved.
          </p>

          <p className="text-center font-medium whitespace-normal md:whitespace-nowrap leading-relaxed">
            Designed, Developed and maintained by{' '}
            <a
              href="https://www.themistrai.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-extrabold text-blue-600 dark:text-blue-400 hover:underline"
            >
              MistrAI
            </a>{' '}
            a{' '}
            <a
              href="https://www.clumoss.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-extrabold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              CLUMOSS
            </a>{' '}
            subsidiary
          </p>

          <div className="hidden md:block"></div>
        </div>

      </div>
    </footer>
  );
};
