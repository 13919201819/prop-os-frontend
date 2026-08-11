export type PaymentRegion = 'india' | 'international';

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
  amount: number;
  currency: 'INR' | 'USD';
  paymentMethod: PaymentMethod;
  paymentMethodLabel: string;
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
