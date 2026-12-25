import React from 'react';

export interface ValidationResult {
  valid: boolean;
  normalized: string;
  error?: string;
}

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

export function validateEmail(
  raw?: string | null,
  options: { required?: boolean; label?: string } = {}
): ValidationResult {
  const { required = false, label = 'Email address' } = options;
  const trimmed = (raw || '').trim().toLowerCase();

  if (!trimmed) {
    if (required) {
      return { valid: false, normalized: '', error: `${label} is required.` };
    }
    return { valid: true, normalized: '' };
  }

  if (trimmed.length > 254 || trimmed.includes('..') || !EMAIL_REGEX.test(trimmed)) {
    return {
      valid: false,
      normalized: trimmed,
      error: `Enter a valid ${label.toLowerCase()} (e.g. name@company.com).`,
    };
  }

  return { valid: true, normalized: trimmed };
}

export function sanitizePhoneInput(raw: string): string {
  const trimmed = (raw || '').trim();
  let digits = trimmed.replace(/\D/g, '');
  if (trimmed.startsWith('+91') && digits.length >= 12) {
    digits = digits.slice(2);
  } else if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  return digits.slice(0, 10);
}

export function blockNonPhoneKeyDown(e: React.KeyboardEvent<HTMLInputElement>): void {
  if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
    if (!/[0-9]/.test(e.key)) {
      e.preventDefault();
    }
  }
}

export function validatePhone(
  raw?: string | null,
  options: { required?: boolean; label?: string } = {}
): ValidationResult {
  const { required = false, label = 'Phone number' } = options;
  const trimmed = (raw || '').trim();

  if (!trimmed) {
    if (required) {
      return { valid: false, normalized: '', error: `${label} is required.` };
    }
    return { valid: true, normalized: '' };
  }

  if (/[a-zA-Z]/.test(trimmed)) {
    return {
      valid: false,
      normalized: trimmed,
      error: `${label} must contain only numbers (no letters).`,
    };
  }

  let digitsOnly = trimmed.replace(/\D/g, '');
  if (trimmed.startsWith('+91') && digitsOnly.length === 12) {
    digitsOnly = digitsOnly.slice(2);
  } else if (digitsOnly.length === 12 && digitsOnly.startsWith('91')) {
    digitsOnly = digitsOnly.slice(2);
  } else if (digitsOnly.length === 11 && digitsOnly.startsWith('0')) {
    digitsOnly = digitsOnly.slice(1);
  }

  if (digitsOnly.length !== 10) {
    return {
      valid: false,
      normalized: digitsOnly.slice(0, 10),
      error: `${label} must be exactly 10 digits (cannot be longer or shorter than 10 digits).`,
    };
  }

  // Reject clearly fake repeated single-digit numbers (e.g. 0000000000)
  if (/^(\d)\1{9}$/.test(digitsOnly)) {
    return {
      valid: false,
      normalized: digitsOnly,
      error: `Enter a real 10-digit ${label.toLowerCase()}.`,
    };
  }

  return { valid: true, normalized: digitsOnly };
}

/**
 * Normalize a phone number into clean digits for WhatsApp wa.me links.
 * - 10-digit local Indian numbers get the `91` country prefix (`91XXXXXXXXXX`).
 * - Numbers already containing a country code (11-15 digits) are kept as-is.
 * - Empty/invalid inputs return `""` so callers never silently route to a hardcoded dummy number.
 */
export function formatWhatsAppDigits(raw?: string | null): string {
  const digits = (raw || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
  if (digits.length >= 10) return digits;
  return '';
}

/**
 * Build a WhatsApp chat URL strictly from the user-configured phone number.
 * Returns `null` if no valid phone number has been configured.
 */
export function buildWhatsAppUrl(phone?: string | null, messageText?: string): string | null {
  const waDigits = formatWhatsAppDigits(phone);
  if (!waDigits) return null;
  if (messageText && messageText.trim()) {
    return `https://wa.me/${waDigits}?text=${encodeURIComponent(messageText)}`;
  }
  return `https://wa.me/${waDigits}`;
}

/**
 * Choose crisp foreground text color (#FFFFFF or #0F172A) for any hex background color.
 */
export function getContrastTextColor(hex?: string | null): '#FFFFFF' | '#0F172A' {
  const clean = (hex || '').replace('#', '').trim();
  if (!/^[0-9A-Fa-f]{6}$/.test(clean)) return '#FFFFFF';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.65 ? '#0F172A' : '#FFFFFF';
}

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface HsvColor {
  h: number; // 0 - 360
  s: number; // 0 - 100
  v: number; // 0 - 100
}

export function hexToRgb(hex?: string | null): RgbColor {
  const clean = (hex || '').replace('#', '').trim();
  if (!/^[0-9A-Fa-f]{6}$/.test(clean)) return { r: 2, g: 132, b: 199 };
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(Number.isFinite(n) ? n : 0)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

export function rgbToHsv(r: number, g: number, b: number): HsvColor {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h = Math.round(h * 60);
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : Math.round((d / max) * 100);
  const v = Math.round(max * 100);
  return { h, s, v };
}

export function hsvToRgb(h: number, s: number, v: number): RgbColor {
  const hn = ((h % 360) + 360) % 360;
  const sn = Math.max(0, Math.min(100, s)) / 100;
  const vn = Math.max(0, Math.min(100, v)) / 100;
  const c = vn * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = vn - c;
  let rp = 0, gp = 0, bp = 0;
  if (hn < 60) { rp = c; gp = x; bp = 0; }
  else if (hn < 120) { rp = x; gp = c; bp = 0; }
  else if (hn < 180) { rp = 0; gp = c; bp = x; }
  else if (hn < 240) { rp = 0; gp = x; bp = c; }
  else if (hn < 300) { rp = x; gp = 0; bp = c; }
  else { rp = c; gp = 0; bp = x; }
  return {
    r: Math.round((rp + m) * 255),
    g: Math.round((gp + m) * 255),
    b: Math.round((bp + m) * 255),
  };
}

export function hsvToHex(h: number, s: number, v: number): string {
  const { r, g, b } = hsvToRgb(h, s, v);
  return rgbToHex(r, g, b);
}

export function hexToHsv(hex?: string | null): HsvColor {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHsv(r, g, b);
}
