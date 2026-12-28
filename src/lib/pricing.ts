import { CountryCode, PaymentMethod, PaymentRegion, SubscriptionPlanId } from '../types/payment';

export interface CountryPricingProfile {
  code: CountryCode;
  flag: string;
  name: string;
  region: PaymentRegion;
  currency: 'INR' | 'USD' | 'AED' | 'GBP' | 'SGD' | 'EUR';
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
    projectLimitLabel: '1 Active Project (Flats, Bungalows, or Shops)',
    conversationQuotaLabel: 'Up to 1,500 AI Conversations/mo',
    features: [
      '1 Active Project (Flats, Bungalows, or Shops)',
      'Up to 1,500 AI Conversations/mo',
      '5 Core PDF Hybrid RAG Knowledge Base',
      '24×7 Web Widget & WhatsApp Lead Capture',
      'Site Visit Scheduling & Unlimited Sales Seats',
    ],
  },
  growth: {
    id: 'growth',
    name: 'Growth Plan',
    shortDesc: 'Engineered for multi-phase developers automating voice, quotes, and conversions.',
    projectLimitLabel: 'Up to 5 Active Projects',
    conversationQuotaLabel: 'Up to 7,500 AI Conversations/mo + Voice AI',
    features: [
      'Up to 5 Active Projects & Multi-Tower Inventory',
      'Up to 7,500 AI Conversations/mo',
      '24×7 Voice AI Phone & Web Executive',
      'Auto Hot / Warm / Cold Lead Scoring',
      'Lead → Quote → Buyer Pipeline & Admin Metrics',
    ],
  },
  enterprise: {
    id: 'enterprise',
    name: 'Enterprise Builder',
    shortDesc: 'Full-scale infrastructure for pan-regional developers & holding groups.',
    projectLimitLabel: 'Unlimited Projects & Towers',
    conversationQuotaLabel: '50,000+ AI Conversations/mo',
    features: [
      'Unlimited Projects, Units & Document Vaults',
      '50,000+ AI Conversations & Priority Voice Compute',
      'Custom CRM Webhooks (Salesforce / HubSpot / Zoho)',
      'White-Label Branding, Custom Domain & 99.99% SLA',
      'Dedicated Solutions Architect & Onboarding',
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
      starter: 14999,
      growth: 29999,
      enterprise: 59999,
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
      starter: 199,
      growth: 399,
      enterprise: 799,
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
      starter: 749,
      growth: 1499,
      enterprise: 2999,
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
      starter: 159,
      growth: 319,
      enterprise: 639,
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
      starter: 269,
      growth: 539,
      enterprise: 1079,
    },
  },
  {
    code: 'EU',
    flag: '🇪🇺',
    name: 'Europe / Other',
    region: 'international',
    currency: 'EUR',
    symbol: '€',
    locale: 'en-IE',
    taxLabel: 'VAT (15%)',
    taxRate: 0.15,
    methods: ['razorpay', 'card', 'paypal'],
    defaultMethod: 'razorpay',
    monthlyPrices: {
      starter: 179,
      growth: 369,
      enterprise: 739,
    },
  },
];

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
