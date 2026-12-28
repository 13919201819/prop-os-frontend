import React, { useState, useEffect } from 'react';
import {
  X,
  CreditCard,
  Building2,
  ShieldCheck,
  CheckCircle2,
  QrCode,
  ArrowRight,
  Download,
  Lock,
  Globe,
  Sparkles,
  Zap,
  Clock,
  ChevronRight,
  ExternalLink,
  AlertCircle,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useApp } from '../../context/AppContext';
import { apiService } from '../../lib/api';
import { ENV } from '../../lib/env';
import {
  CountryCode,
  PaymentRegion,
  PaymentMethod,
  SubscriptionPlanId,
  PaymentTransaction,
} from '../../types/payment';

interface PaymentCheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface CountryMeta {
  code: CountryCode;
  flag: string;
  name: string;
  region: PaymentRegion;
  currency: 'INR' | 'USD' | 'AED' | 'GBP' | 'SGD' | 'EUR';
  symbol: string;
  fxFromUsd: number;
  taxLabel: string;
  taxRate: number;
  methods: PaymentMethod[];
  defaultMethod: PaymentMethod;
}

const COUNTRY_OPTIONS: CountryMeta[] = [
  {
    code: 'IN',
    flag: '🇮🇳',
    name: 'India',
    region: 'india',
    currency: 'INR',
    symbol: '₹',
    fxFromUsd: 83.5,
    taxLabel: 'GST (18%)',
    taxRate: 0.18,
    methods: ['razorpay', 'upi', 'card', 'netbanking'],
    defaultMethod: 'razorpay',
  },
  {
    code: 'US',
    flag: '🇺🇸',
    name: 'United States',
    region: 'international',
    currency: 'USD',
    symbol: '$',
    fxFromUsd: 1,
    taxLabel: 'US Sales Tax (5%)',
    taxRate: 0.05,
    methods: ['card', 'razorpay', 'paypal', 'applepay'],
    defaultMethod: 'card',
  },
  {
    code: 'AE',
    flag: '🇦🇪',
    name: 'United Arab Emirates',
    region: 'international',
    currency: 'AED',
    symbol: 'AED ',
    fxFromUsd: 3.67,
    taxLabel: 'UAE VAT (5%)',
    taxRate: 0.05,
    methods: ['card', 'razorpay', 'applepay'],
    defaultMethod: 'card',
  },
  {
    code: 'GB',
    flag: '🇬🇧',
    name: 'United Kingdom',
    region: 'international',
    currency: 'GBP',
    symbol: '£',
    fxFromUsd: 0.79,
    taxLabel: 'UK VAT (20%)',
    taxRate: 0.2,
    methods: ['card', 'razorpay', 'paypal', 'applepay'],
    defaultMethod: 'card',
  },
  {
    code: 'SG',
    flag: '🇸🇬',
    name: 'Singapore',
    region: 'international',
    currency: 'SGD',
    symbol: 'S$',
    fxFromUsd: 1.34,
    taxLabel: 'Singapore GST (9%)',
    taxRate: 0.09,
    methods: ['card', 'razorpay', 'applepay'],
    defaultMethod: 'card',
  },
  {
    code: 'EU',
    flag: '🇪🇺',
    name: 'Europe / Other',
    region: 'international',
    currency: 'EUR',
    symbol: '€',
    fxFromUsd: 0.92,
    taxLabel: 'VAT (15%)',
    taxRate: 0.15,
    methods: ['card', 'paypal', 'razorpay'],
    defaultMethod: 'card',
  },
];

function detectInitialCountry(): CountryCode {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz.includes('Kolkata') || tz.includes('Calcutta')) return 'IN';
    if (tz.includes('Dubai')) return 'AE';
    if (tz.includes('Singapore')) return 'SG';
    if (tz.includes('London')) return 'GB';
    if (tz.startsWith('Europe/')) return 'EU';
    if (tz.startsWith('America/')) return 'US';
  } catch { }
  return 'IN';
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') return resolve(false);
    if ((window as any).Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export const PaymentCheckoutModal: React.FC<PaymentCheckoutModalProps> = ({ isOpen, onClose }) => {
  const { selectedPlanForPayment, addTransaction, activeTenant, currentUser, reloadTenantData, isAuthenticated } = useApp();

  const [countryCode, setCountryCode] = useState<CountryCode>(detectInitialCountry);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annually'>('monthly');
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlanId>(selectedPlanForPayment || 'growth');
  const activeCountry = COUNTRY_OPTIONS.find((c) => c.code === countryCode) || COUNTRY_OPTIONS[0];
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(activeCountry.defaultMethod);

  const [checkoutStep, setCheckoutStep] = useState<'details' | 'otp' | 'upi_waiting' | 'success'>('details');
  const [vpaHandle, setVpaHandle] = useState('');
  const [cardDetails, setCardDetails] = useState({
    number: '',
    name: currentUser?.name || activeTenant?.name || '',
    expiry: '',
    cvv: '',
  });
  const [selectedBank, setSelectedBank] = useState('HDFC Bank');
  const [otpCode, setOtpCode] = useState('789456');
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [upiTimer, setUpiTimer] = useState(300);
  const [pendingOrder, setPendingOrder] = useState<any>(null);
  const [completedTx, setCompletedTx] = useState<PaymentTransaction | null>(null);
  const [gatewayConfig, setGatewayConfig] = useState<{
    razorpay_enabled: boolean;
    razorpay_configured: boolean;
    razorpay_key_id: string;
    razorpay_mode: 'live' | 'test_key' | 'test';
  } | null>(null);

  const envRzpKey = (gatewayConfig?.razorpay_key_id || ENV.RAZORPAY_KEY_ID || '').trim();
  const isRazorpayConfigured = Boolean(gatewayConfig?.razorpay_configured || envRzpKey);
  const isLiveGateway = gatewayConfig?.razorpay_mode === 'live' || envRzpKey.startsWith('rzp_live_');
  const envUpiVpa = ENV.UPI_MERCHANT_VPA;

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setCheckoutStep('details');
    apiService
      .getPaymentConfig(countryCode)
      .then((cfg) => {
        if (cfg) {
          setGatewayConfig({
            razorpay_enabled: Boolean(cfg.razorpay_enabled),
            razorpay_configured: Boolean(cfg.razorpay_configured),
            razorpay_key_id: String(cfg.razorpay_key_id || ''),
            razorpay_mode: cfg.razorpay_mode || 'test',
          });
        }
      })
      .catch(() => null);
  }, [isOpen, countryCode]);

  useEffect(() => {
    if (selectedPlanForPayment) {
      setSelectedPlan(selectedPlanForPayment);
    }
  }, [selectedPlanForPayment]);

  useEffect(() => {
    if (!activeCountry.methods.includes(paymentMethod)) {
      setPaymentMethod(activeCountry.defaultMethod);
    }
  }, [countryCode]);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (checkoutStep === 'upi_waiting' && upiTimer > 0) {
      interval = setInterval(() => setUpiTimer((t) => t - 1), 1000);
    }
    return () => clearInterval(interval);
  }, [checkoutStep, upiTimer]);

  if (!isOpen) return null;

  const isAnnual = billingCycle === 'annually';
  const planPricing = {
    starter: { name: 'Starter Plan', inrMonthly: 24999, usdMonthly: 299, projects: 1, conversations: 1000 },
    growth: { name: 'Growth Plan', inrMonthly: 49999, usdMonthly: 599, projects: 5, conversations: 5000 },
    enterprise: { name: 'Enterprise Plan', inrMonthly: 124999, usdMonthly: 1499, projects: 99, conversations: 50000 },
  }[selectedPlan];

  const monthlyInLocal =
    activeCountry.currency === 'INR'
      ? planPricing.inrMonthly
      : Math.round(planPricing.usdMonthly * activeCountry.fxFromUsd);
  const rawBase = isAnnual ? Math.round(monthlyInLocal * 12 * 0.8) : monthlyInLocal;
  const taxAmount = Math.round(rawBase * activeCountry.taxRate);
  const totalAmount = Math.round(rawBase + taxAmount);

  function getPaymentMethodLabel(method: PaymentMethod): string {
    switch (method) {
      case 'razorpay':
        return `Razorpay (${activeCountry.code})`;
      case 'upi':
        return `UPI (${vpaHandle || pendingOrder?.upi_merchant_vpa || envUpiVpa})`;
      case 'card':
        return `Credit / Debit Card (${activeCountry.currency})`;
      case 'netbanking':
        return `Net Banking (${selectedBank})`;
      case 'paypal':
        return 'PayPal Express';
      case 'applepay':
        return 'Apple Pay / Google Pay';
      default:
        return 'Online Payment';
    }
  }

  const finalizeVerifiedPayment = async (verifyArgs?: {
    razorpay_order_id?: string;
    razorpay_payment_id?: string;
    razorpay_signature?: string;
  }) => {
    setIsProcessing(true);
    setErrorMsg(null);
    try {
      const verifyRes = await apiService.verifyPayment({
        tenant_id: activeTenant?.id,
        transaction_id: pendingOrder?.transaction_id,
        invoice_no: pendingOrder?.invoice_no,
        plan_id: selectedPlan,
        plan_name: planPricing.name,
        country_code: activeCountry.code,
        currency: activeCountry.currency,
        payment_method: paymentMethod,
        base_amount: rawBase,
        tax_amount: taxAmount,
        total_amount: totalAmount,
        customer_name: cardDetails.name || currentUser?.name || 'Builder Admin',
        customer_email: currentUser?.email || activeTenant?.contactEmail || 'admin@propos.ai',
        razorpay_order_id: verifyArgs?.razorpay_order_id || pendingOrder?.order_id,
        razorpay_payment_id: verifyArgs?.razorpay_payment_id,
        razorpay_signature: verifyArgs?.razorpay_signature,
      });

      const tx: PaymentTransaction = {
        id: verifyRes?.transaction?.id || pendingOrder?.transaction_id || `tx-${Date.now().toString().slice(-6)}`,
        invoiceNo: verifyRes?.transaction?.invoice_no || pendingOrder?.invoice_no || `INV-${Date.now().toString().slice(-6)}`,
        planId: selectedPlan,
        planName: planPricing.name,
        region: activeCountry.region,
        countryCode: activeCountry.code,
        amount: totalAmount,
        currency: activeCountry.currency,
        paymentMethod,
        paymentMethodLabel: getPaymentMethodLabel(paymentMethod),
        gatewayOrderId: verifyArgs?.razorpay_order_id || pendingOrder?.order_id,
        gatewayPaymentId: verifyArgs?.razorpay_payment_id || verifyRes?.transaction?.gateway_transaction_id,
        status: 'SUCCESS',
        date: new Date().toISOString().split('T')[0],
        customerName: cardDetails.name || currentUser?.name || 'Builder Admin',
        customerEmail: currentUser?.email || activeTenant?.contactEmail || 'admin@propos.ai',
        companyName: activeTenant?.name || 'PropOS Workspace',
        gstin: activeCountry.code === 'IN' ? activeTenant?.gstin || '27AABCP1234F1Z5' : undefined,
        baseAmount: rawBase,
        taxAmount,
      };

      setCompletedTx(tx);
      addTransaction(tx);
      setCheckoutStep('success');
      reloadTenantData?.().catch(() => null);

      try {
        confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
      } catch { }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Payment verification failed. Please retry.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleInitiatePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!isAuthenticated) {
      setErrorMsg('Please sign in or create your builder account before activating a paid subscription.');
      return;
    }

    // Only validate raw card/VPA inputs when falling back to local non-Razorpay sandbox mode
    const usesHostedRazorpay =
      isRazorpayConfigured && ['razorpay', 'upi', 'card', 'netbanking'].includes(paymentMethod);

    if (!usesHostedRazorpay && paymentMethod === 'card') {
      const digits = cardDetails.number.replace(/\D/g, '');
      if (digits.length < 12) {
        setErrorMsg('Enter a valid Credit / Debit Card number (at least 12 digits).');
        return;
      }
      if (!/^\d{2}\/\d{2,4}$/.test(cardDetails.expiry.trim())) {
        setErrorMsg('Enter card expiry in MM/YY format.');
        return;
      }
      if (!/^\d{3,4}$/.test(cardDetails.cvv.trim())) {
        setErrorMsg('Enter a valid 3 or 4 digit CVV.');
        return;
      }
    }

    if (!usesHostedRazorpay && paymentMethod === 'upi' && vpaHandle.trim() && !vpaHandle.includes('@')) {
      setErrorMsg('Enter a valid UPI ID / VPA (for example, name@okicici or mobile@ybl).');
      return;
    }

    setIsProcessing(true);
    try {
      const orderRes = await apiService.createPaymentOrder({
        tenant_id: activeTenant?.id,
        plan_id: selectedPlan,
        plan_name: planPricing.name,
        billing_cycle: billingCycle,
        country_code: activeCountry.code,
        currency: activeCountry.currency,
        payment_method: paymentMethod,
        base_amount: rawBase,
        tax_amount: taxAmount,
        total_amount: totalAmount,
        customer_name: cardDetails.name || currentUser?.name || 'Builder Admin',
        customer_email: currentUser?.email || activeTenant?.contactEmail || 'admin@propos.ai',
        vpa_handle: vpaHandle.trim() || undefined,
      });
      setPendingOrder(orderRes);

      const rzpKey = String(orderRes?.key_id || envRzpKey || '').trim();
      const isGatewayOrder = orderRes?.gateway_mode === 'live' || orderRes?.gateway_mode === 'test_key';
      const shouldOpenRazorpay =
        Boolean(rzpKey) &&
        (isGatewayOrder || ['razorpay', 'upi', 'card', 'netbanking'].includes(paymentMethod));

      if (shouldOpenRazorpay) {
        const sdkLoaded = await loadRazorpayScript();
        if (!sdkLoaded || !(window as any).Razorpay) {
          setIsProcessing(false);
          setErrorMsg('Unable to load Razorpay Checkout SDK. Please disable ad-blockers or check your connection and retry.');
          return;
        }

        const methodHint =
          paymentMethod === 'upi' || paymentMethod === 'card' || paymentMethod === 'netbanking'
            ? paymentMethod
            : undefined;

        const rzpOptions = {
          key: rzpKey,
          amount: orderRes.amount_minor,
          currency: orderRes.currency,
          name: orderRes.upi_merchant_name || 'PropOS Platform',
          description: `${planPricing.name} (${billingCycle}) • ${orderRes.invoice_no}`,
          order_id: orderRes.order_id,
          prefill: {
            name: cardDetails.name || currentUser?.name || '',
            email: currentUser?.email || activeTenant?.contactEmail || '',
            ...(methodHint ? { method: methodHint } : {}),
          },
          notes: {
            tenant_id: activeTenant?.id || '',
            plan_id: selectedPlan,
            billing_cycle: billingCycle,
            invoice_no: orderRes.invoice_no || '',
          },
          theme: { color: '#0284c7' },
          handler: (resp: any) => {
            finalizeVerifiedPayment({
              razorpay_order_id: resp.razorpay_order_id,
              razorpay_payment_id: resp.razorpay_payment_id,
              razorpay_signature: resp.razorpay_signature,
            });
          },
          modal: {
            ondismiss: () => setIsProcessing(false),
          },
        };
        const rzp = new (window as any).Razorpay(rzpOptions);
        rzp.on('payment.failed', (failEvent: any) => {
          setIsProcessing(false);
          const desc = failEvent?.error?.description || failEvent?.error?.reason || 'Payment failed in Razorpay.';
          setErrorMsg(`${desc} (Order: ${orderRes.order_id})`);
        });
        rzp.open();
        return;
      }

      setIsProcessing(false);
      if (paymentMethod === 'upi') {
        setCheckoutStep('upi_waiting');
        setUpiTimer(300);
      } else if (paymentMethod === 'card' || paymentMethod === 'razorpay') {
        setCheckoutStep('otp');
      } else {
        await finalizeVerifiedPayment();
      }
    } catch (err: any) {
      setIsProcessing(false);
      setErrorMsg(err?.message || 'Could not initialize payment order.');
    }
  };

  const formatTimer = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const s = secs % 60;
    return `0${mins}:${s < 10 ? '0' : ''}${s}`;
  };

  const methodCatalog: Record<
    PaymentMethod,
    { title: string; subtitle: string; icon: React.ReactNode; tag?: string }
  > = {
    razorpay: {
      title: 'Razorpay Checkout',
      subtitle: activeCountry.code === 'IN' ? 'UPI, Cards, NetBanking & Wallets' : 'International Cards & Wallets',
      icon: <Zap className="w-4 h-4 text-blue-500" />,
      tag: activeCountry.code === 'IN' ? 'Recommended in India' : 'Global Cards',
    },
    upi: {
      title: 'UPI QR / VPA',
      subtitle: 'GPay, PhonePe, Paytm, BHIM',
      icon: <QrCode className="w-4 h-4 text-emerald-500" />,
      tag: 'Instant • 0% Fee',
    },
    card: {
      title: 'Credit / Debit Card',
      subtitle: activeCountry.code === 'IN' ? 'Visa, Mastercard, RuPay, Amex' : 'Visa, Mastercard, Amex',
      icon: <CreditCard className="w-4 h-4 text-sky-500" />,
    },
    netbanking: {
      title: 'Net Banking',
      subtitle: 'HDFC, ICICI, SBI, Axis, Kotak',
      icon: <Building2 className="w-4 h-4 text-amber-500" />,
    },
    paypal: {
      title: 'PayPal Express',
      subtitle: 'International Wallet',
      icon: <Globe className="w-4 h-4 text-sky-500" />,
    },
    applepay: {
      title: 'Apple / Google Pay',
      subtitle: '1-Click Wallet Pay',
      icon: <Sparkles className="w-4 h-4 text-amber-400" />,
    },
    phonepe: {
      title: 'PhonePe',
      subtitle: 'UPI App',
      icon: <QrCode className="w-4 h-4 text-purple-500" />,
    },
    stripe: {
      title: 'International Card',
      subtitle: 'Global Cards',
      icon: <CreditCard className="w-4 h-4 text-indigo-500" />,
    },
  };

  const upiPayUri =
    pendingOrder?.upi_uri ||
    `upi://pay?pa=${encodeURIComponent(envUpiVpa)}&pn=${encodeURIComponent(
      ENV.UPI_MERCHANT_NAME
    )}&am=${totalAmount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(`${planPricing.name} Subscription`)}`;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-4xl max-h-[92vh] overflow-y-auto bg-white dark:bg-[#090e1a] text-slate-900 dark:text-white rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl my-auto relative animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-5 sm:p-6 bg-slate-50 dark:bg-[#0d1424] border-b border-slate-200 dark:border-slate-800/80 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold flex flex-wrap items-center gap-2">
                <span>PropOS Subscription Checkout</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-500/30">
                  {activeCountry.flag} {activeCountry.name} ({activeCountry.currency})
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Country-aware payment rails: Razorpay, Credit/Debit Cards &amp; UPI
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {errorMsg && (
          <div className="mx-6 mt-4 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {checkoutStep === 'details' && (
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left Column */}
            <div className="lg:col-span-5 p-6 bg-slate-50/50 dark:bg-[#070b14] border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 space-y-5">
              {/* Country Selector */}
              <div>
                <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-2">
                  1. Select Billing Country
                </label>
                <select
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value as CountryCode)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a0f1d] text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                >
                  {COUNTRY_OPTIONS.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.flag} {c.name} — {c.currency} ({c.taxLabel})
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1.5">
                  {activeCountry.code === 'IN'
                    ? 'India billing enables Razorpay, Instant UPI (QR/VPA), Cards & NetBanking.'
                    : `${activeCountry.name} billing uses International Credit/Debit Cards & Razorpay Global.`}
                </p>
              </div>

              {/* Billing Cycle */}
              <div className="flex items-center justify-between p-3 rounded-2xl bg-white dark:bg-[#0a0f1d] border border-slate-200 dark:border-slate-800">
                <div className="space-y-0.5">
                  <span className="text-xs font-extrabold">Annual Billing</span>
                  <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">Save 20% annually</p>
                </div>
                <button
                  type="button"
                  onClick={() => setBillingCycle((b) => (b === 'monthly' ? 'annually' : 'monthly'))}
                  className={`w-12 h-6 rounded-full p-1 transition-colors cursor-pointer ${
                    isAnnual ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <div className={`w-4 h-4 rounded-full bg-white transition-transform ${isAnnual ? 'translate-x-6' : 'translate-x-0'}`} />
                </button>
              </div>

              {/* Subscription Tier */}
              <div className="space-y-2">
                <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
                  2. Subscription Tier
                </label>
                <div className="space-y-2">
                  {(['starter', 'growth', 'enterprise'] as SubscriptionPlanId[]).map((pId) => {
                    const pBase =
                      pId === 'starter'
                        ? activeCountry.currency === 'INR'
                          ? 24999
                          : Math.round(299 * activeCountry.fxFromUsd)
                        : pId === 'growth'
                        ? activeCountry.currency === 'INR'
                          ? 49999
                          : Math.round(599 * activeCountry.fxFromUsd)
                        : activeCountry.currency === 'INR'
                        ? 124999
                        : Math.round(1499 * activeCountry.fxFromUsd);
                    const pLabel = pId === 'starter' ? 'Starter Plan' : pId === 'growth' ? 'Growth Plan' : 'Enterprise Tier';

                    return (
                      <div
                        key={pId}
                        onClick={() => setSelectedPlan(pId)}
                        className={`p-3 rounded-2xl border cursor-pointer transition flex items-center justify-between ${
                          selectedPlan === pId
                            ? 'border-blue-500 bg-blue-50 dark:bg-blue-500/10 text-slate-900 dark:text-white'
                            : 'border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0a0f1d] hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                              selectedPlan === pId ? 'border-blue-500 bg-blue-500' : 'border-slate-400'
                            }`}
                          >
                            {selectedPlan === pId && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                          </div>
                          <div>
                            <h4 className="text-xs font-bold">{pLabel}</h4>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400">
                              {pId === 'starter' ? '1 Project' : pId === 'growth' ? '5 Projects' : 'Unlimited Projects'}
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-extrabold text-blue-600 dark:text-blue-400">
                          {activeCountry.symbol}
                          {pBase.toLocaleString()}/mo
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Order Summary */}
              <div className="p-4 rounded-2xl bg-white dark:bg-[#0a0f1d] border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
                <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                  <span>Base ({isAnnual ? 'Annual' : 'Monthly'})</span>
                  <span>
                    {activeCountry.symbol}
                    {rawBase.toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                  <span>{activeCountry.taxLabel}</span>
                  <span>
                    {activeCountry.symbol}
                    {taxAmount.toLocaleString()}
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-sm font-extrabold">
                  <span>Total Due</span>
                  <span className="text-blue-600 dark:text-blue-400">
                    {activeCountry.symbol}
                    {totalAmount.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            {/* Right Column */}
            <div className="lg:col-span-7 p-6 space-y-5">
              <div>
                <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-3">
                  3. Available Payment Methods for {activeCountry.flag} {activeCountry.name}
                </label>

                <div className="grid grid-cols-2 gap-2.5">
                  {activeCountry.methods.map((methodKey) => {
                    const meta = methodCatalog[methodKey];
                    const active = paymentMethod === methodKey;
                    return (
                      <button
                        key={methodKey}
                        type="button"
                        onClick={() => {
                          setErrorMsg(null);
                          setPaymentMethod(methodKey);
                        }}
                        className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                          active
                            ? 'border-blue-500 bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 shadow-sm'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0c1220] hover:bg-slate-100 dark:hover:bg-[#11192c]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 font-extrabold text-xs">
                          <span className="flex items-center gap-1.5">
                            {meta.icon} {meta.title}
                          </span>
                          {meta.tag && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 text-[9px]">
                              {meta.tag}
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">{meta.subtitle}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <form onSubmit={handleInitiatePayment} className="space-y-4 pt-1">
                {paymentMethod === 'razorpay' && (
                  <div className="p-5 rounded-2xl bg-blue-50/70 dark:bg-[#0a1224] border border-blue-200 dark:border-blue-500/30 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-blue-700 dark:text-blue-300 flex items-center gap-1.5">
                        <Zap className="w-4 h-4" /> Razorpay Secure Gateway ({activeCountry.currency})
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          isLiveGateway
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                            : isRazorpayConfigured
                            ? 'bg-blue-500/15 text-blue-600 dark:text-blue-300'
                            : 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                        }`}
                      >
                        {isLiveGateway ? 'Live Razorpay' : isRazorpayConfigured ? 'Razorpay Test Key' : 'Sandbox Mode'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300">
                      {activeCountry.code === 'IN'
                        ? 'Supports UPI (GPay/PhonePe/Paytm), Visa/Mastercard/RuPay Credit & Debit Cards, and NetBanking inside Razorpay encrypted checkout.'
                        : `Supports International Visa, Mastercard & Amex billing in ${activeCountry.currency} via Razorpay Standard Checkout.`}
                    </p>
                  </div>
                )}

                {isRazorpayConfigured && ['upi', 'card', 'netbanking'].includes(paymentMethod) && (
                  <div className="p-5 rounded-2xl bg-emerald-50/60 dark:bg-[#071512] border border-emerald-200 dark:border-emerald-500/30 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4" /> PCI-DSS Hosted Checkout via Razorpay ({paymentMethod.toUpperCase()})
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
                        {isLiveGateway ? 'Live Encrypted' : 'Razorpay SDK'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300">
                      Click Pay below to enter your {paymentMethod === 'upi' ? 'UPI QR / VPA' : paymentMethod === 'card' ? 'card details' : 'bank credentials'} securely inside Razorpay&apos;s official encrypted checkout window. No card details are stored by PropOS.
                    </p>
                  </div>
                )}

                {!isRazorpayConfigured && paymentMethod === 'upi' && activeCountry.code === 'IN' && (
                  <div className="p-5 rounded-2xl bg-slate-50 dark:bg-[#0a0f1d] border border-slate-200 dark:border-slate-800 space-y-4">
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                      <div className="space-y-1">
                        <span className="text-xs font-bold flex items-center gap-1.5">
                          <QrCode className="w-4 h-4 text-emerald-500" /> Instant UPI Payment ({envUpiVpa})
                        </span>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Enter your VPA / UPI ID or tap below to launch GPay, PhonePe, Paytm, or BHIM directly.
                        </p>
                      </div>
                      <a
                        href={upiPayUri}
                        className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 hover:bg-emerald-500 shrink-0"
                      >
                        <ExternalLink className="w-3.5 h-3.5" /> Open UPI App
                      </a>
                    </div>

                    <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                      <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider block">
                        Your UPI ID / VPA (Optional if using UPI App link)
                      </label>
                      <input
                        type="text"
                        value={vpaHandle}
                        onChange={(e) => setVpaHandle(e.target.value)}
                        placeholder="e.g. yourname@okicici / 9876543210@ybl"
                        className="w-full px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>
                )}

                {!isRazorpayConfigured && paymentMethod === 'card' && (
                  <div className="p-5 rounded-2xl bg-slate-50 dark:bg-[#0a0f1d] border border-slate-200 dark:border-slate-800 space-y-3">
                    <div>
                      <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider block">
                        Cardholder Name
                      </label>
                      <input
                        type="text"
                        required
                        value={cardDetails.name}
                        onChange={(e) => setCardDetails({ ...cardDetails, name: e.target.value })}
                        placeholder="Name on Card"
                        className="mt-1 w-full px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold focus:outline-none focus:border-blue-500"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider block">
                        Credit / Debit Card Number
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={19}
                        value={cardDetails.number}
                        onChange={(e) => setCardDetails({ ...cardDetails, number: e.target.value })}
                        placeholder="4532 1100 2200 8892"
                        className="mt-1 w-full px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold font-mono focus:outline-none focus:border-blue-500"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider block">
                          Expiry (MM/YY)
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={7}
                          value={cardDetails.expiry}
                          onChange={(e) => setCardDetails({ ...cardDetails, expiry: e.target.value })}
                          placeholder="08/29"
                          className="mt-1 w-full px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold font-mono focus:outline-none focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider block">
                          CVV / CVC
                        </label>
                        <input
                          type="password"
                          required
                          maxLength={4}
                          value={cardDetails.cvv}
                          onChange={(e) => setCardDetails({ ...cardDetails, cvv: e.target.value.replace(/\D/g, '') })}
                          placeholder="•••"
                          className="mt-1 w-full px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold font-mono focus:outline-none focus:border-blue-500"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {!isRazorpayConfigured && paymentMethod === 'netbanking' && activeCountry.code === 'IN' && (
                  <div className="p-5 rounded-2xl bg-slate-50 dark:bg-[#0a0f1d] border border-slate-200 dark:border-slate-800 space-y-3">
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider block">
                      Select Indian Bank
                    </label>
                    <select
                      value={selectedBank}
                      onChange={(e) => setSelectedBank(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold"
                    >
                      <option value="HDFC Bank">HDFC Bank NetBanking</option>
                      <option value="State Bank of India">State Bank of India (SBI)</option>
                      <option value="ICICI Bank">ICICI Bank Internet Banking</option>
                      <option value="Axis Bank">Axis Bank Corporate / Retail</option>
                      <option value="Kotak Mahindra Bank">Kotak Mahindra Bank</option>
                    </select>
                  </div>
                )}

                {paymentMethod === 'paypal' && (
                  <div className="p-5 rounded-2xl bg-sky-50/50 dark:bg-sky-950/20 border border-sky-200 dark:border-sky-900/40 text-center space-y-2">
                    <Globe className="w-7 h-7 text-sky-500 mx-auto" />
                    <h4 className="text-xs font-extrabold">PayPal Express Checkout ({activeCountry.currency})</h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Authorize international payment via your PayPal account.
                    </p>
                  </div>
                )}

                {paymentMethod === 'applepay' && (
                  <div className="p-5 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 text-center space-y-2">
                    <Sparkles className="w-7 h-7 text-amber-500 mx-auto" />
                    <h4 className="text-xs font-extrabold">Apple / Google Pay Express ({activeCountry.currency})</h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Complete express wallet authorization for {activeCountry.name}.
                    </p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isProcessing}
                  className="w-full py-4 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-500 hover:from-blue-500 hover:to-indigo-500 text-white font-extrabold text-xs transition shadow-xl shadow-blue-500/30 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isProcessing ? (
                    <span>Creating Secure Order...</span>
                  ) : (
                    <>
                      <Lock className="w-4 h-4" /> Pay {activeCountry.symbol}
                      {totalAmount.toLocaleString()} &amp; Activate Workspace <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        )}

        {checkoutStep === 'otp' && (
          <div className="p-10 max-w-md mx-auto text-center space-y-6">
            <div className="w-14 h-14 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-xl font-extrabold">Gateway &amp; 3D Secure Verification</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Order <strong>{pendingOrder?.order_id}</strong> ({activeCountry.symbol}
                {totalAmount.toLocaleString()}). Confirm authorization code to complete payment.
              </p>
            </div>
            <input
              type="text"
              maxLength={6}
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value)}
              className="w-full text-center tracking-[0.75em] font-mono text-2xl py-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 font-extrabold text-blue-600 dark:text-blue-400"
            />
            <button
              type="button"
              onClick={() => finalizeVerifiedPayment()}
              disabled={isProcessing}
              className="w-full py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xs cursor-pointer"
            >
              {isProcessing ? 'Verifying & Activating...' : 'Confirm Payment & Activate Workspace'}
            </button>
            <button
              type="button"
              onClick={() => setCheckoutStep('details')}
              className="text-xs font-bold text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              Back to Payment Options
            </button>
          </div>
        )}

        {checkoutStep === 'upi_waiting' && (
          <div className="p-10 max-w-md mx-auto text-center space-y-5">
            <div className="w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto animate-pulse">
              <Clock className="w-8 h-8" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-xl font-extrabold">Awaiting UPI Confirmation</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                UPI Order <strong>{pendingOrder?.order_id}</strong> for{' '}
                <strong>
                  {activeCountry.symbol}
                  {totalAmount.toLocaleString()}
                </strong>
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#0a0f1d] border border-slate-200 dark:border-slate-800 font-mono text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
              Time Remaining: {formatTimer(upiTimer)}
            </div>
            <a
              href={upiPayUri}
              className="w-full py-3 rounded-xl border border-emerald-500/40 text-emerald-600 dark:text-emerald-400 font-bold text-xs flex items-center justify-center gap-2"
            >
              <ExternalLink className="w-4 h-4" /> Launch UPI App ({pendingOrder?.upi_merchant_vpa || envUpiVpa})
            </a>
            <button
              type="button"
              onClick={() => finalizeVerifiedPayment()}
              disabled={isProcessing}
              className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs cursor-pointer flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              {isProcessing ? 'Verifying Payment...' : 'Confirm UPI Payment & Activate'}
            </button>
            <button
              type="button"
              onClick={() => setCheckoutStep('details')}
              className="text-xs font-bold text-slate-400 hover:text-slate-600 block mx-auto cursor-pointer"
            >
              Change Payment Method
            </button>
          </div>
        )}

        {checkoutStep === 'success' && completedTx && (
          <div className="p-8 space-y-6">
            <div className="p-6 rounded-3xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-2">
              <div className="w-12 h-12 rounded-full bg-emerald-500 text-white flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
                Payment Successful &amp; Workspace Activated!
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Plan: <strong>{completedTx.planName}</strong> • Invoice: <strong>{completedTx.invoiceNo}</strong> • Method:{' '}
                <strong>{completedTx.paymentMethodLabel}</strong>
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="w-full sm:w-auto px-5 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4 text-blue-500" /> Print / Save Tax Receipt
              </button>
              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                Return to Workspace <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
