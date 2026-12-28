import { CountryCode, PaymentMethod, PaymentRegion, SubscriptionPlanId } from '../types/payment';

export interface CountryPricingProfile {
  code: CountryCode;
  flag: string;
  name: string;
  region: PaymentRegion;
  currency: 'INR' | 'USD' | 'AED' | 'GBP' | 'SGD' | 'EUR' | 'CNY' | 'JPY' | 'RUB';
  symbol: string;
  locale: string;
  taxLabel: string;
  taxRate: number;
  methods: PaymentMethod[];
  defaultMethod: PaymentMethod;
  monthlyPrices: Record<SubscriptionPlanId, number>;
}

export interface PlanDefinition {
  id: SubscriptionPlanId;
  name: string;
  shortDesc: string;
  projectLimitLabel: string;
  conversationQuotaLabel: string;
  features: string[];
}

export const PLAN_CATALOG: Record<SubscriptionPlanId, PlanDefinition> = {
  starter: {
    id: 'starter',
    name: 'Starter Plan',
    shortDesc: 'Built for single residential towers, villas, or boutique commercial launches.',
    projectLimitLabel: '1 Active Project • Up to 5 Sales Seats',
    conversationQuotaLabel: 'Up to 1,000 AI Conversations/mo',
    features: [
      '1 Active Project (Flats, Bungalows, or Shops)',
      'Up to 5 Sales Executive Seats',
      '5 Core PDF Hybrid RAG Knowledge Base',
      '1,000 AI Web Chat & WhatsApp Conversations/mo',
      'Unit Inventory & Site Visit Calendar',
    ],
  },
  growth: {
    id: 'growth',
    name: 'Growth Plan',
    shortDesc: 'Engineered for multi-phase developers automating voice, quotes, and conversions.',
    projectLimitLabel: 'Up to 5 Active Projects • Up to 20 Sales Seats',
    conversationQuotaLabel: 'Up to 4,000 AI Conversations/mo + Voice AI',
    features: [
      'Up to 5 Active Projects & Bulk CSV/Excel Inventory',
      'Up to 20 Sales Executive Seats',
      '4,000 AI Conversations/mo + Voice AI (TTS)',
      'Auto Hot / Warm / Cold Lead Scoring & HITL',
      'Lead → Quote → Buyer Pipeline & Admin Metrics',
    ],
  },
  enterprise: {
    id: 'enterprise',
    name: 'Enterprise Builder',
    shortDesc: 'Full-scale infrastructure for townships, multi-city builders & holding groups.',
    projectLimitLabel: 'Unlimited Projects & Unlimited Sales Seats',
    conversationQuotaLabel: '15,000 AI Conversations/mo',
    features: [
      'Unlimited Projects, Units & 5-PDF Vector Vaults',
      'Unlimited Sales Executive Seats & Role Controls',
      '15,000 AI Conversations/mo + Priority Voice & RAG',
      'Custom Branded Widget, CDN Assets & Admin Analytics',
      'Priority Support & 99.9% Uptime SLA',
    ],
  },
};

export const COUNTRY_PRICING_OPTIONS: CountryPricingProfile[] = [
  {
    code: 'IN',
    flag: '🇮🇳',
    name: 'India',
    region: 'india',
    currency: 'INR',
    symbol: '₹',
    locale: 'en-IN',
    taxLabel: 'GST (18%)',
    taxRate: 0.18,
    methods: ['razorpay', 'upi', 'card', 'netbanking'],
    defaultMethod: 'razorpay',
    monthlyPrices: {
      starter: 3499,
      growth: 5999,
      enterprise: 8449,
    },
  },
  {
    code: 'US',
    flag: '🇺🇸',
    name: 'United States',
    region: 'international',
    currency: 'USD',
    symbol: '$',
    locale: 'en-US',
    taxLabel: 'US Sales Tax (5%)',
    taxRate: 0.05,
    methods: ['razorpay', 'card', 'paypal', 'applepay'],
    defaultMethod: 'razorpay',
    monthlyPrices: {
      starter: 79,
      growth: 149,
      enterprise: 249,
    },
  },
  {
    code: 'AE',
    flag: '🇦🇪',
    name: 'United Arab Emirates',
    region: 'international',
    currency: 'AED',
    symbol: 'AED ',
    locale: 'en-AE',
    taxLabel: 'UAE VAT (5%)',
    taxRate: 0.05,
    methods: ['razorpay', 'card', 'applepay'],
    defaultMethod: 'razorpay',
    monthlyPrices: {
      starter: 289,
      growth: 549,
      enterprise: 915,
    },
  },
  {
    code: 'GB',
    flag: '🇬🇧',
    name: 'United Kingdom',
    region: 'international',
    currency: 'GBP',
    symbol: '£',
    locale: 'en-GB',
    taxLabel: 'UK VAT (20%)',
    taxRate: 0.2,
    methods: ['razorpay', 'card', 'paypal', 'applepay'],
    defaultMethod: 'razorpay',
    monthlyPrices: {
      starter: 62,
      growth: 119,
      enterprise: 195,
    },
  },
  {
    code: 'SG',
    flag: '🇸🇬',
    name: 'Singapore',
    region: 'international',
    currency: 'SGD',
    symbol: 'S$',
    locale: 'en-SG',
    taxLabel: 'Singapore GST (9%)',
    taxRate: 0.09,
    methods: ['razorpay', 'card', 'applepay'],
    defaultMethod: 'razorpay',
    monthlyPrices: {
      starter: 105,
      growth: 199,
      enterprise: 335,
    },
  },
  {
    code: 'EU',
    flag: '🇪🇺',
    name: 'Europe (EUR)',
    region: 'international',
    currency: 'EUR',
    symbol: '€',
    locale: 'en-IE',
    taxLabel: 'VAT (15%)',
    taxRate: 0.15,
    methods: ['razorpay', 'card', 'paypal'],
    defaultMethod: 'razorpay',
    monthlyPrices: {
      starter: 73,
      growth: 139,
      enterprise: 229,
    },
  },
  {
    code: 'CN',
    flag: '🇨🇳',
    name: 'China',
    region: 'international',
    currency: 'CNY',
    symbol: '¥',
    locale: 'zh-CN',
    taxLabel: 'VAT (6%)',
    taxRate: 0.06,
    methods: ['razorpay', 'card', 'applepay'],
    defaultMethod: 'razorpay',
    monthlyPrices: {
      starter: 575,
      growth: 1080,
      enterprise: 1800,
    },
  },
  {
    code: 'JP',
    flag: '🇯🇵',
    name: 'Japan',
    region: 'international',
    currency: 'JPY',
    symbol: '¥',
    locale: 'ja-JP',
    taxLabel: 'Consumption Tax (10%)',
    taxRate: 0.1,
    methods: ['razorpay', 'card', 'applepay'],
    defaultMethod: 'razorpay',
    monthlyPrices: {
      starter: 11990,
      growth: 22600,
      enterprise: 37800,
    },
  },
  {
    code: 'RU',
    flag: '🇷🇺',
    name: 'Russia',
    region: 'international',
    currency: 'RUB',
    symbol: '₽',
    locale: 'ru-RU',
    taxLabel: 'VAT (20%)',
    taxRate: 0.2,
    methods: ['razorpay', 'card'],
    defaultMethod: 'razorpay',
    monthlyPrices: {
      starter: 7490,
      growth: 14150,
      enterprise: 23650,
    },
  },
];

export const LANG_TO_BILLING_COUNTRY: Record<string, CountryCode> = {
  hi: 'IN',
  en: 'US',
  ar: 'AE',
  zh: 'CN',
  ja: 'JP',
  ru: 'RU',
  es: 'EU',
  fr: 'EU',
  de: 'EU',
};

export const BILLING_COUNTRY_KEY = 'propsales_billing_country';
export const BILLING_CYCLE_KEY = 'propsales_billing_cycle';

export function getCountryPricingProfile(countryCode?: string | null): CountryPricingProfile {
  const normalized = (countryCode || '').trim().toUpperCase();
  return COUNTRY_PRICING_OPTIONS.find((c) => c.code === normalized) || COUNTRY_PRICING_OPTIONS[0];
}

export function detectCountryFromTimezone(): CountryCode {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz.includes('Kolkata') || tz.includes('Calcutta')) return 'IN';
    if (tz.includes('Dubai') || tz.includes('Riyadh') || tz.includes('Qatar')) return 'AE';
    if (tz.includes('Singapore')) return 'SG';
    if (tz.includes('Tokyo')) return 'JP';
    if (tz.includes('Shanghai') || tz.includes('Hong_Kong')) return 'CN';
    if (tz.includes('Moscow')) return 'RU';
    if (tz.includes('London')) return 'GB';
    if (tz.startsWith('Europe/')) return 'EU';
    if (tz.startsWith('America/')) return 'US';
  } catch { }
  return 'IN';
}

export function getInitialBillingCountry(): CountryCode {
  if (typeof window !== 'undefined') {
    const saved = (localStorage.getItem(BILLING_COUNTRY_KEY) || '').trim().toUpperCase();
    if (COUNTRY_PRICING_OPTIONS.some((c) => c.code === saved)) {
      return saved as CountryCode;
    }
  }
  return detectCountryFromTimezone();
}

export function persistBillingCountry(code: CountryCode): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem(BILLING_COUNTRY_KEY, code);
    window.dispatchEvent(new CustomEvent('propsales:billing-country-changed', { detail: code }));
  }
}

export function getInitialBillingCycle(): 'monthly' | 'annually' {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem(BILLING_CYCLE_KEY);
    if (saved === 'annually' || saved === 'monthly') return saved;
  }
  return 'monthly';
}

export function persistBillingCycle(cycle: 'monthly' | 'annually'): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem(BILLING_CYCLE_KEY, cycle);
  }
}

export function formatCountryAmount(countryCode: CountryCode, amount: number): string {
  const profile = getCountryPricingProfile(countryCode);
  return `${profile.symbol}${Math.round(amount).toLocaleString(profile.locale)}`;
}

export function computeOrderTotals(
  countryCode: CountryCode,
  planId: SubscriptionPlanId,
  billingCycle: 'monthly' | 'annually'
) {
  const profile = getCountryPricingProfile(countryCode);
  const plan = PLAN_CATALOG[planId] || PLAN_CATALOG.growth;
  const monthlyAmount = profile.monthlyPrices[plan.id];
  const baseAmount =
    billingCycle === 'annually' ? Math.round(monthlyAmount * 12 * 0.8) : monthlyAmount;
  const monthlyEquivalent =
    billingCycle === 'annually' ? Math.round(baseAmount / 12) : monthlyAmount;
  const taxAmount = Math.round(baseAmount * profile.taxRate);
  const totalAmount = baseAmount + taxAmount;

  return {
    profile,
    plan,
    monthlyAmount,
    monthlyEquivalent,
    baseAmount,
    taxAmount,
    totalAmount,
  };
}
