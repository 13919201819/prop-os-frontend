import React, { useState, useEffect } from 'react';
import {
  X,
  CreditCard,
  Building2,
  Smartphone,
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
  ExternalLink,
  ChevronRight
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useApp } from '../../context/AppContext';
import { PaymentRegion, PaymentMethod, SubscriptionPlanId, PaymentTransaction } from '../../types/payment';

interface PaymentCheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PaymentCheckoutModal: React.FC<PaymentCheckoutModalProps> = ({ isOpen, onClose }) => {
  const { selectedPlanForPayment, addTransaction, activeTenant } = useApp();

  const [region, setRegion] = useState<PaymentRegion>('india');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annually'>('monthly');
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlanId>(selectedPlanForPayment || 'starter');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');

  // Step in checkout flow: 'details' | 'otp' | 'upi_waiting' | 'success'
  const [checkoutStep, setCheckoutStep] = useState<'details' | 'otp' | 'upi_waiting' | 'success'>('details');

  // Form State
  const [vpaHandle, setVpaHandle] = useState('rajesh@ybl');
  const [phonePeNumber, setPhonePeNumber] = useState('+91 98765 43210');
  const [cardDetails, setCardDetails] = useState({
    number: '4532 •••• •••• 8892',
    name: 'Rajesh Sharma',
    expiry: '08/29',
    cvv: '882'
  });
  const [selectedBank, setSelectedBank] = useState('HDFC Bank');
  const [otpCode, setOtpCode] = useState('789456');
  const [isProcessing, setIsProcessing] = useState(false);
  const [upiTimer, setUpiTimer] = useState(300); // 5 mins
  const [completedTx, setCompletedTx] = useState<PaymentTransaction | null>(null);

  // Sync initial plan from context
  useEffect(() => {
    if (selectedPlanForPayment) {
      setSelectedPlan(selectedPlanForPayment);
    }
  }, [selectedPlanForPayment]);

  // Handle UPI Countdown
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (checkoutStep === 'upi_waiting' && upiTimer > 0) {
      interval = setInterval(() => setUpiTimer(t => t - 1), 1000);
    }
    return () => clearInterval(interval);
  }, [checkoutStep, upiTimer]);

  if (!isOpen) return null;

  // Plan Pricing
  const isAnnual = billingCycle === 'annually';
  const planInfo = {
    starter: {
      name: 'Starter Plan',
      inrMonthly: 24999,
      usdMonthly: 299,
      projects: 1,
      conversations: 1000
    },
    growth: {
      name: 'Growth Plan',
      inrMonthly: 49999,
      usdMonthly: 599,
      projects: 5,
      conversations: 5000
    },
    enterprise: {
      name: 'Enterprise Plan',
      inrMonthly: 124999,
      usdMonthly: 1499,
      projects: 99,
      conversations: 50000
    }
  }[selectedPlan];

  // Base Amount calculation
  const rawBase = region === 'india' 
    ? (isAnnual ? planInfo.inrMonthly * 12 * 0.8 : planInfo.inrMonthly)
    : (isAnnual ? planInfo.usdMonthly * 12 * 0.8 : planInfo.usdMonthly);

  const taxRate = region === 'india' ? 0.18 : 0.05; // 18% GST vs 5% Tax
  const taxAmount = Math.round(rawBase * taxRate);
  const totalAmount = Math.round(rawBase + taxAmount);
  const currencySymbol = region === 'india' ? '₹' : '$';
  const currencyCode = region === 'india' ? 'INR' : 'USD';

  // Process Payment Trigger
  const handleInitiatePayment = (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);

    setTimeout(() => {
      setIsProcessing(false);
      if (paymentMethod === 'upi' || paymentMethod === 'phonepe') {
        setCheckoutStep('upi_waiting');
        setUpiTimer(300);
      } else if (paymentMethod === 'card' || paymentMethod === 'stripe' || paymentMethod === 'razorpay') {
        setCheckoutStep('otp');
      } else {
        finalizePaymentSuccess();
      }
    }, 1200);
  };

  const finalizePaymentSuccess = () => {
    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      const tx: PaymentTransaction = {
        id: `tx-${Date.now().toString().slice(-6)}`,
        invoiceNo: `INV-2026-${Math.floor(1000 + Math.random() * 9000)}`,
        planId: selectedPlan,
        planName: planInfo.name,
        region,
        amount: totalAmount,
        currency: currencyCode,
        paymentMethod,
        paymentMethodLabel: getPaymentMethodLabel(paymentMethod),
        status: 'SUCCESS',
        date: new Date().toISOString().split('T')[0],
        customerName: cardDetails.name || 'Valued Developer',
        customerEmail: 'admin@developergroup.com',
        companyName: activeTenant.name || 'PropSales Enterprise Client',
        gstin: region === 'india' ? '36AAAAA9999A1Z5' : undefined,
        vatNo: region === 'international' ? 'VAT-EU-992019' : undefined,
        baseAmount: rawBase,
        taxAmount
      };

      setCompletedTx(tx);
      addTransaction(tx);
      setCheckoutStep('success');

      // Trigger Celebration Confetti
      try {
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 }
        });
      } catch (err) {
        console.log('Confetti triggered');
      }
    }, 1500);
  };

  function getPaymentMethodLabel(method: PaymentMethod): string {
    switch (method) {
      case 'razorpay': return 'Razorpay Gateway';
      case 'upi': return 'UPI (GPay / PhonePe / Paytm)';
      case 'phonepe': return 'PhonePe Direct';
      case 'card': return 'Debit / Credit Card';
      case 'netbanking': return `Net Banking (${selectedBank})`;
      case 'paypal': return 'PayPal Express';
      case 'applepay': return 'Apple Pay';
      case 'stripe': return 'Stripe International Card';
      default: return 'Online Payment';
    }
  }

  const formatTimer = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const s = secs % 60;
    return `0${mins}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-white dark:bg-[#090e1a] text-slate-900 dark:text-white rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden my-auto relative animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="p-6 bg-slate-50 dark:bg-[#0d1424] border-b border-slate-200 dark:border-slate-800/80 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold flex items-center gap-2">
                <span>PropSales AI Enterprise Checkout</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-500/30">
                  SECURE 256-BIT SSL
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Complete payment to instantly activate builder workspace features</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        {checkoutStep === 'details' && (
          <div className="grid grid-cols-1 lg:grid-cols-12">
            
            {/* Left Column: Plan Summary & Region Toggle */}
            <div className="lg:col-span-5 p-6 bg-slate-50/50 dark:bg-[#070b14] border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 space-y-6">
              
              {/* Region Selection */}
              <div>
                <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-2">
                  1. Select Billing Region
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setRegion('india');
                      if (paymentMethod === 'paypal' || paymentMethod === 'applepay' || paymentMethod === 'stripe') {
                        setPaymentMethod('upi');
                      }
                    }}
                    className={`p-3 rounded-2xl border text-xs font-bold transition flex items-center justify-center gap-2 ${
                      region === 'india'
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 shadow-sm'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a0f1d] text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <span className="text-base">🇮🇳</span> India (INR ₹)
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setRegion('international');
                      setPaymentMethod('card');
                    }}
                    className={`p-3 rounded-2xl border text-xs font-bold transition flex items-center justify-center gap-2 ${
                      region === 'international'
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 shadow-sm'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a0f1d] text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <Globe className="w-4 h-4 text-indigo-500" /> International (USD $)
                  </button>
                </div>
              </div>

              {/* Billing Cycle Toggle */}
              <div className="flex items-center justify-between p-3 rounded-2xl bg-white dark:bg-[#0a0f1d] border border-slate-200 dark:border-slate-800">
                <div className="space-y-0.5">
                  <span className="text-xs font-extrabold">Annual Billing</span>
                  <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">Save 20% + Free Custom Domain RAG</p>
                </div>
                <button
                  type="button"
                  onClick={() => setBillingCycle(b => b === 'monthly' ? 'annually' : 'monthly')}
                  className={`w-12 h-6 rounded-full p-1 transition-colors ${isAnnual ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'}`}
                >
                  <div className={`w-4 h-4 rounded-full bg-white transition-transform ${isAnnual ? 'translate-x-6' : 'translate-x-0'}`} />
                </button>
              </div>

              {/* Plan Choice Selector */}
              <div className="space-y-2">
                <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
                  2. Subscription Tier
                </label>
                <div className="space-y-2">
                  {(['starter', 'growth', 'enterprise'] as SubscriptionPlanId[]).map(pId => {
                    const info = {
                      starter: { name: 'Starter Plan', inr: '₹24,999', usd: '$299' },
                      growth: { name: 'Growth Plan', inr: '₹49,999', usd: '$599' },
                      enterprise: { name: 'Enterprise Tier', inr: '₹1,24,999', usd: '$1,499' }
                    }[pId];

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
                          <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${selectedPlan === pId ? 'border-blue-500 bg-blue-500' : 'border-slate-400'}`}>
                            {selectedPlan === pId && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                          </div>
                          <div>
                            <h4 className="text-xs font-bold">{info.name}</h4>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400">
                              {pId === 'starter' ? '1 Active Project' : pId === 'growth' ? '5 Active Projects' : 'Unlimited Projects'}
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-extrabold text-blue-600 dark:text-blue-400">
                          {region === 'india' ? info.inr : info.usd}/mo
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Order Summary Cost Breakdown */}
              <div className="p-4 rounded-2xl bg-white dark:bg-[#0a0f1d] border border-slate-200 dark:border-slate-800 space-y-2.5 text-xs">
                <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                  <span>Base Price ({isAnnual ? '1 Year' : '1 Month'})</span>
                  <span>{currencySymbol}{rawBase.toLocaleString()}</span>
                </div>

                <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                  <span>{region === 'india' ? 'GST (18%)' : 'Tax & Processing (5%)'}</span>
                  <span>{currencySymbol}{taxAmount.toLocaleString()}</span>
                </div>

                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-sm font-extrabold text-slate-900 dark:text-white">
                  <span>Total Due Today</span>
                  <span className="text-blue-600 dark:text-blue-400">{currencySymbol}{totalAmount.toLocaleString()}</span>
                </div>
              </div>

            </div>

            {/* Right Column: Payment Method & Details Form */}
            <div className="lg:col-span-7 p-6 space-y-6">
              
              <div>
                <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-3">
                  3. Select Payment Method ({region === 'india' ? 'India Region' : 'International'})
                </label>

                {region === 'india' ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    
                    {/* Razorpay */}
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('razorpay')}
                      className={`p-3 rounded-2xl border text-left transition ${
                        paymentMethod === 'razorpay'
                          ? 'border-blue-500 bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 shadow-sm'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0c1220] hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-extrabold text-xs">
                        <Zap className="w-3.5 h-3.5 text-blue-500" /> Razorpay
                      </div>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">Cards, Netbanking, Wallet</span>
                    </button>

                    {/* UPI */}
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('upi')}
                      className={`p-3 rounded-2xl border text-left transition ${
                        paymentMethod === 'upi'
                          ? 'border-blue-500 bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 shadow-sm'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0c1220] hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-extrabold text-xs">
                        <QrCode className="w-3.5 h-3.5 text-emerald-500" /> Instant UPI QR / VPA
                      </div>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">GPay, PhonePe, Paytm</span>
                    </button>

                    {/* PhonePe Direct */}
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('phonepe')}
                      className={`p-3 rounded-2xl border text-left transition ${
                        paymentMethod === 'phonepe'
                          ? 'border-purple-500 bg-purple-50 dark:bg-purple-500/15 text-purple-600 dark:text-purple-400 shadow-sm'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0c1220] hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-extrabold text-xs">
                        <Smartphone className="w-3.5 h-3.5 text-purple-500" /> PhonePe Direct
                      </div>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">App / Mobile Number</span>
                    </button>

                    {/* Debit / Credit Card */}
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('card')}
                      className={`p-3 rounded-2xl border text-left transition ${
                        paymentMethod === 'card'
                          ? 'border-blue-500 bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 shadow-sm'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0c1220] hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-extrabold text-xs">
                        <CreditCard className="w-3.5 h-3.5 text-blue-500" /> Debit / Credit Card
                      </div>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">Visa, Mastercard, RuPay</span>
                    </button>

                    {/* Net Banking */}
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('netbanking')}
                      className={`p-3 rounded-2xl border text-left transition ${
                        paymentMethod === 'netbanking'
                          ? 'border-amber-500 bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 shadow-sm'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0c1220] hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-extrabold text-xs">
                        <Building2 className="w-3.5 h-3.5 text-amber-500" /> Net Banking
                      </div>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">All Major Indian Banks</span>
                    </button>

                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-3">
                    {/* Card Stripe */}
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('card')}
                      className={`p-3.5 rounded-2xl border text-left transition ${
                        paymentMethod === 'card'
                          ? 'border-blue-500 bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 shadow-sm'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0c1220]'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-extrabold text-xs">
                        <CreditCard className="w-4 h-4 text-blue-500" /> Credit / Debit
                      </div>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">Stripe Secured</span>
                    </button>

                    {/* PayPal */}
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('paypal')}
                      className={`p-3.5 rounded-2xl border text-left transition ${
                        paymentMethod === 'paypal'
                          ? 'border-sky-500 bg-sky-50 dark:bg-sky-500/15 text-sky-600 dark:text-sky-400 shadow-sm'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0c1220]'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-extrabold text-xs">
                        <Globe className="w-4 h-4 text-sky-500" /> PayPal
                      </div>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">Global Express</span>
                    </button>

                    {/* Apple Pay */}
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('applepay')}
                      className={`p-3.5 rounded-2xl border text-left transition ${
                        paymentMethod === 'applepay'
                          ? 'border-slate-900 dark:border-slate-100 bg-slate-900 text-white shadow-sm'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0c1220]'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-extrabold text-xs">
                        <Sparkles className="w-4 h-4 text-amber-400" /> Apple / Google
                      </div>
                      <span className="text-[10px] text-slate-400 block mt-0.5">1-Click Wallet</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Dynamic Input Details Based on Selected Payment Method */}
              <form onSubmit={handleInitiatePayment} className="space-y-4 pt-2">
                
                {/* UPI Form & Dynamic QR Code */}
                {paymentMethod === 'upi' && (
                  <div className="p-5 rounded-2xl bg-slate-50 dark:bg-[#0a0f1d] border border-slate-200 dark:border-slate-800 space-y-4">
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                      <div className="space-y-1 text-center sm:text-left">
                        <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center justify-center sm:justify-start gap-1.5">
                          <QrCode className="w-4 h-4 text-emerald-500" /> Scan QR with Any UPI App
                        </span>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">Open GPay, PhonePe, Paytm, or BHIM and scan this instant QR code</p>
                      </div>

                      {/* Generated Visual QR Code Box */}
                      <div className="w-24 h-24 p-2 bg-white rounded-xl border border-slate-200 shadow-md flex items-center justify-center flex-shrink-0 relative">
                        <div className="w-full h-full bg-slate-900 rounded flex flex-col items-center justify-center p-1 text-white text-[9px] font-extrabold text-center tracking-tight">
                          <QrCode className="w-10 h-10 text-emerald-400" />
                          <span>PROPSALES UPI</span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
                      <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider block">
                        Or Enter Virtual Payment Address (VPA / UPI ID)
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          required
                          value={vpaHandle}
                          onChange={(e) => setVpaHandle(e.target.value)}
                          placeholder="e.g. name@ybl / mobile@upi"
                          className="flex-1 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold focus:outline-none focus:border-blue-500"
                        />
                        <span className="px-3.5 py-2.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-extrabold text-xs flex items-center gap-1 border border-emerald-500/30">
                          <CheckCircle2 className="w-3.5 h-3.5" /> VERIFIED
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* PhonePe Form */}
                {paymentMethod === 'phonepe' && (
                  <div className="p-5 rounded-2xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-900/40 space-y-3">
                    <label className="text-[11px] font-bold text-purple-700 dark:text-purple-300 uppercase tracking-wider block">
                      Registered PhonePe Mobile Number
                    </label>
                    <input
                      type="tel"
                      required
                      value={phonePeNumber}
                      onChange={(e) => setPhonePeNumber(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-purple-200 dark:border-purple-900 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
                    />
                    <p className="text-[10px] text-purple-600 dark:text-purple-400">
                      A payment request popup will be sent directly to your PhonePe mobile app.
                    </p>
                  </div>
                )}

                {/* Card Form (Debit / Credit / Stripe) */}
                {(paymentMethod === 'card' || paymentMethod === 'stripe' || paymentMethod === 'razorpay') && (
                  <div className="p-5 rounded-2xl bg-slate-50 dark:bg-[#0a0f1d] border border-slate-200 dark:border-slate-800 space-y-3">
                    <div>
                      <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider block">Cardholder Name</label>
                      <input
                        type="text"
                        required
                        value={cardDetails.name}
                        onChange={(e) => setCardDetails({ ...cardDetails, name: e.target.value })}
                        placeholder="Rajesh Sharma"
                        className="mt-1 w-full px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white font-bold focus:outline-none focus:border-blue-500"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider block">Card Number</label>
                      <div className="relative mt-1">
                        <input
                          type="text"
                          required
                          value={cardDetails.number}
                          onChange={(e) => setCardDetails({ ...cardDetails, number: e.target.value })}
                          placeholder="4532 •••• •••• 8892"
                          className="w-full px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white font-bold focus:outline-none focus:border-blue-500"
                        />
                        <div className="absolute right-3 top-2.5 text-xs font-bold text-blue-600 dark:text-blue-400 uppercase">VISA / MC</div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider block">Expiry Date</label>
                        <input
                          type="text"
                          required
                          value={cardDetails.expiry}
                          onChange={(e) => setCardDetails({ ...cardDetails, expiry: e.target.value })}
                          placeholder="08/29"
                          className="mt-1 w-full px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white font-bold focus:outline-none focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider block">CVV / CVC</label>
                        <input
                          type="password"
                          required
                          maxLength={4}
                          value={cardDetails.cvv}
                          onChange={(e) => setCardDetails({ ...cardDetails, cvv: e.target.value })}
                          placeholder="•••"
                          className="mt-1 w-full px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white font-bold focus:outline-none focus:border-blue-500"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Net Banking Form */}
                {paymentMethod === 'netbanking' && (
                  <div className="p-5 rounded-2xl bg-slate-50 dark:bg-[#0a0f1d] border border-slate-200 dark:border-slate-800 space-y-3">
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider block">Select Bank</label>
                    <select
                      value={selectedBank}
                      onChange={(e) => setSelectedBank(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white font-bold focus:outline-none focus:border-blue-500"
                    >
                      <option value="HDFC Bank">HDFC Bank NetBanking</option>
                      <option value="State Bank of India">State Bank of India (SBI)</option>
                      <option value="ICICI Bank">ICICI Bank Internet Banking</option>
                      <option value="Axis Bank">Axis Bank Corporate / Retail</option>
                      <option value="Kotak Mahindra Bank">Kotak Mahindra Bank</option>
                    </select>
                  </div>
                )}

                {/* PayPal */}
                {paymentMethod === 'paypal' && (
                  <div className="p-6 rounded-2xl bg-sky-50/50 dark:bg-sky-950/20 border border-sky-200 dark:border-sky-900/40 text-center space-y-3">
                    <Globe className="w-8 h-8 text-sky-500 mx-auto" />
                    <h4 className="text-xs font-extrabold text-sky-900 dark:text-sky-300">PayPal Express Checkout</h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">You will be redirected securely to PayPal to authorize the subscription.</p>
                  </div>
                )}

                {/* Apple Pay */}
                {paymentMethod === 'applepay' && (
                  <div className="p-6 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 text-center space-y-3">
                    <Sparkles className="w-8 h-8 text-amber-500 mx-auto" />
                    <h4 className="text-xs font-extrabold text-slate-900 dark:text-white">1-Click Apple / Google Pay Wallet</h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Biometric TouchID / FaceID payment prompt will launch upon proceeding.</p>
                  </div>
                )}

                {/* CTA Submit Button */}
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="w-full py-4 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-500 hover:from-blue-500 hover:to-indigo-500 text-white font-extrabold text-xs transition shadow-xl shadow-blue-500/30 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isProcessing ? (
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Contacting Bank Gateway...</span>
                    </div>
                  ) : (
                    <>
                      <Lock className="w-4 h-4" /> Pay {currencySymbol}{totalAmount.toLocaleString()} & Activate Workspace <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>

                <p className="text-[10px] text-center text-slate-400 dark:text-slate-500 flex items-center justify-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> Cancel anytime with 1-click in Builder Settings • Tax Invoice sent via Email
                </p>

              </form>

            </div>

          </div>
        )}

        {/* Step: OTP / 3DS Verification */}
        {checkoutStep === 'otp' && (
          <div className="p-10 max-w-md mx-auto text-center space-y-6">
            <div className="w-14 h-14 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto shadow-lg">
              <ShieldCheck className="w-7 h-7" />
            </div>

            <div className="space-y-2">
              <h3 className="text-xl font-extrabold">3D Secure Card Verification</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Enter the 6-digit OTP code sent to your registered mobile number for card ending in <strong>8892</strong>.
              </p>
            </div>

            <div className="space-y-4">
              <input
                type="text"
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                className="w-full text-center tracking-[1em] font-mono text-2xl py-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 font-extrabold text-blue-600 dark:text-blue-400 focus:outline-none focus:border-blue-500"
              />

              <button
                type="button"
                onClick={finalizePaymentSuccess}
                disabled={isProcessing}
                className="w-full py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xs shadow-lg shadow-blue-500/30 flex items-center justify-center gap-2"
              >
                {isProcessing ? 'Verifying OTP...' : 'Verify OTP & Authorize Payment'}
              </button>

              <button
                type="button"
                onClick={() => setCheckoutStep('details')}
                className="text-xs font-bold text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
              >
                Back to Payment Details
              </button>
            </div>
          </div>
        )}

        {/* Step: UPI Waiting Screen */}
        {checkoutStep === 'upi_waiting' && (
          <div className="p-10 max-w-md mx-auto text-center space-y-6">
            <div className="w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto shadow-lg animate-pulse">
              <Clock className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">Awaiting UPI App Approval</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Payment request sent to <strong>{vpaHandle || phonePeNumber}</strong> for <strong>{currencySymbol}{totalAmount.toLocaleString()}</strong>.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0a0f1d] border border-slate-200 dark:border-slate-800 font-mono text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
              Time Remaining: {formatTimer(upiTimer)}
            </div>

            <div className="space-y-3 pt-2">
              <button
                type="button"
                onClick={finalizePaymentSuccess}
                className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs shadow-lg shadow-emerald-500/30 flex items-center justify-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" /> Simulate Instant UPI Approval
              </button>

              <button
                type="button"
                onClick={() => setCheckoutStep('details')}
                className="text-xs font-bold text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 block mx-auto"
              >
                Change Payment Method
              </button>
            </div>
          </div>
        )}

        {/* Step: Success & Printable PDF Tax Invoice */}
        {checkoutStep === 'success' && completedTx && (
          <div className="p-8 space-y-6 max-h-[85vh] overflow-y-auto">
            
            {/* Top Success Banner */}
            <div className="p-6 rounded-3xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-2">
              <div className="w-12 h-12 rounded-full bg-emerald-500 text-white flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/30">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
                Payment Successful & Workspace Activated!
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Your <strong>{completedTx.planName}</strong> is now live. Tax invoice <strong>{completedTx.invoiceNo}</strong> has been generated.
              </p>
            </div>

            {/* Printable Tax Invoice Card */}
            <div className="p-6 rounded-3xl bg-white dark:bg-[#070b14] border border-slate-200 dark:border-slate-800 space-y-6 text-xs shadow-inner">
              
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-base text-slate-900 dark:text-white">TAX INVOICE</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">PAID</span>
                  </div>
                  <p className="text-slate-500 dark:text-slate-400">Invoice No: {completedTx.invoiceNo}</p>
                </div>
                <div className="text-left sm:text-right text-slate-500 dark:text-slate-400">
                  <p>Date: {completedTx.date}</p>
                  <p>Ref ID: {completedTx.id}</p>
                </div>
              </div>

              {/* Billed To / From */}
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <h4 className="font-bold text-slate-400 uppercase tracking-wider text-[10px]">BILLED FROM</h4>
                  <p className="font-extrabold text-slate-900 dark:text-white mt-1">PropSales AI Technologies Inc.</p>
                  <p className="text-slate-500 dark:text-slate-400">Financial District, Hyderabad, TG 500032</p>
                  <p className="text-slate-500 dark:text-slate-400">GSTIN: 36AAACP0912K1Z8</p>
                </div>
                <div>
                  <h4 className="font-bold text-slate-400 uppercase tracking-wider text-[10px]">BILLED TO</h4>
                  <p className="font-extrabold text-slate-900 dark:text-white mt-1">{completedTx.companyName}</p>
                  <p className="text-slate-500 dark:text-slate-400">{completedTx.customerName} ({completedTx.customerEmail})</p>
                  {completedTx.gstin && <p className="text-slate-500 dark:text-slate-400">GSTIN: {completedTx.gstin}</p>}
                </div>
              </div>

              {/* Line Items Table */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="p-3">Item Description</th>
                      <th className="p-3 text-right">Base Price</th>
                      <th className="p-3 text-right">Tax</th>
                      <th className="p-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                    <tr>
                      <td className="p-3">
                        <strong className="text-slate-900 dark:text-white block">{completedTx.planName} Subscription</strong>
                        <span className="text-[10px] text-slate-500">24×7 AI Voice Executive, RAG PDF Vector Indexer, Unlimited Leads</span>
                      </td>
                      <td className="p-3 text-right">{completedTx.currency === 'INR' ? '₹' : '$'}{completedTx.baseAmount.toLocaleString()}</td>
                      <td className="p-3 text-right">{completedTx.currency === 'INR' ? '₹' : '$'}{completedTx.taxAmount.toLocaleString()}</td>
                      <td className="p-3 text-right font-extrabold text-blue-600 dark:text-blue-400">
                        {completedTx.currency === 'INR' ? '₹' : '$'}{completedTx.amount.toLocaleString()}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Payment Method Used */}
              <div className="flex items-center justify-between text-xs p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <span className="text-slate-500">Payment Gateway</span>
                <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> {completedTx.paymentMethodLabel}
                </span>
              </div>

            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="w-full sm:w-auto px-5 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4 text-blue-500" /> Download PDF Tax Receipt
              </button>

              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xs shadow-lg shadow-blue-500/30 flex items-center justify-center gap-2"
              >
                Go to Builder Workspace <ChevronRight className="w-4 h-4" />
              </button>
            </div>

          </div>
        )}

      </div>
    </div>
  );
};
