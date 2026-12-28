export type PaymentRegion = 'india' | 'international';

export type CountryCode = 'IN' | 'US' | 'AE' | 'GB' | 'SG' | 'EU' | 'CN' | 'JP' | 'RU';

export type PaymentMethod =
  | 'razorpay'
  | 'upi'
  | 'phonepe'
  | 'card'
  | 'netbanking'
  | 'paypal'
  | 'applepay'
  | 'stripe';

export type SubscriptionPlanId = 'starter' | 'growth' | 'enterprise';

export interface CountryPaymentProfile {
  country_code: CountryCode;
  country_name: string;
  region: PaymentRegion;
  currency: 'INR' | 'USD' | 'AED' | 'GBP' | 'SGD' | 'EUR' | 'CNY' | 'JPY' | 'RUB';
  symbol: string;
  tax_label: string;
  tax_rate: number;
  methods: PaymentMethod[];
  default_method: PaymentMethod;
}

export interface SubscriptionPlanDetails {
  id: SubscriptionPlanId;
  name: string;
  inrPrice: number;
  usdPrice: number;
  billingCycle: 'monthly' | 'annually';
  features: string[];
  maxProjects: number;
  maxConversations: number;
}

export interface PaymentTransaction {
  id: string;
  invoiceNo: string;
  planId: SubscriptionPlanId;
  planName: string;
  region: PaymentRegion;
  countryCode?: CountryCode;
  amount: number;
  currency: 'INR' | 'USD' | 'AED' | 'GBP' | 'SGD' | 'EUR' | 'CNY' | 'JPY' | 'RUB';
  paymentMethod: PaymentMethod;
  paymentMethodLabel: string;
  gatewayOrderId?: string;
  gatewayPaymentId?: string;
  status: 'SUCCESS' | 'PENDING' | 'FAILED';
  date: string;
  customerName: string;
  customerEmail: string;
  companyName: string;
  gstin?: string;
  vatNo?: string;
  taxAmount: number;
  baseAmount: number;
}
