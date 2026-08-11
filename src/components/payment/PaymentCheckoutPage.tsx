import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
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
  ChevronRight,
  FileText,
  Printer
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useApp } from '../../context/AppContext';
import { PaymentRegion, PaymentMethod, SubscriptionPlanId, PaymentTransaction } from '../../types/payment';

interface PaymentCheckoutPageProps {
  onBack: () => void;
  onSuccessNavigate: () => void;
}

export const PaymentCheckoutPage: React.FC<PaymentCheckoutPageProps> = ({ onBack, onSuccessNavigate }) => {
  const { selectedPlanForPayment, addTransaction, activeTenant, darkMode, toggleDarkMode } = useApp();

  const [region, setRegion] = useState<PaymentRegion>('india');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annually'>('monthly');
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlanId>(selectedPlanForPayment || 'starter');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');

  // Step: 'details' | 'otp' | 'upi_waiting' | 'success'
  const [checkoutStep, setCheckoutStep] = useState<'details' | 'otp' | 'upi_waiting' | 'success'>('details');

  // Form State
  const [vpaHandle, setVpaHandle] = useState('builder@ybl');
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
  const [upiTimer, setUpiTimer] = useState(300);
  const [completedTx, setCompletedTx] = useState<PaymentTransaction | null>(null);

  useEffect(() => {
    if (selectedPlanForPayment) {
      setSelectedPlan(selectedPlanForPayment);
    }
  }, [selectedPlanForPayment]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (checkoutStep === 'upi_waiting' && upiTimer > 0) {
      interval = setInterval(() => setUpiTimer(t => t - 1), 1000);
    }
    return () => clearInterval(interval);
  }, [checkoutStep, upiTimer]);

  const isAnnual = billingCycle === 'annually';
  const planInfo = {
    starter: {
      name: 'Starter Growth Plan',
      inrMonthly: 24999,
      usdMonthly: 299,
      projects: '1 Active Luxury Project',
      conversations: '1,000 AI Conversations/mo'
    },
    growth: {
      name: 'Growth Enterprise Plan',
      inrMonthly: 49999,
      usdMonthly: 599,
      projects: '5 Active Projects',
      conversations: '5,000 AI Conversations/mo + Voice AI'
    },
    enterprise: {
      name: 'Custom Enterprise Tier',
      inrMonthly: 124999,
      usdMonthly: 1499,
      projects: 'Unlimited Projects & CRM Integration',
      conversations: '50,000 AI Conversations/mo'
    }
  }[selectedPlan];

  const rawBase = region === 'india'
    ? (isAnnual ? planInfo.inrMonthly * 12 * 0.8 : planInfo.inrMonthly)
    : (isAnnual ? planInfo.usdMonthly * 12 * 0.8 : planInfo.usdMonthly);

  const taxRate = region === 'india' ? 0.18 : 0.05;
  const taxAmount = Math.round(rawBase * taxRate);
  const totalAmount = Math.round(rawBase + taxAmount);
  const currencySymbol = region === 'india' ? '₹' : '$';
  const currencyCode = region === 'india' ? 'INR' : 'USD';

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
        id: `TXN-${Date.now().toString().slice(-6)}`,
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

      try {
        confetti({
          particleCount: 120,
          spread: 80,
          origin: { y: 0.5 }
        });
      } catch (err) {
        console.log('Confetti triggered');
      }
    }, 1200);
  };

  function getPaymentMethodLabel(method: PaymentMethod): string {
    switch (method) {
      case 'razorpay': return 'Razorpay Secure Gateway';
      case 'upi': return 'UPI (GPay / PhonePe / Paytm / BHIM)';
      case 'phonepe': return 'PhonePe Direct Payment';
      case 'card': return 'Debit / Credit Card (Visa / MC / RuPay)';
      case 'netbanking': return `Net Banking (${selectedBank})`;
      case 'paypal': return 'PayPal Express Global Checkout';
      case 'applepay': return 'Apple Pay / Google Pay';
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
    <div className="min-h-screen bg-slate-50 dark:bg-[#060913] text-slate-900 dark:text-white flex flex-col font-sans selection:bg-blue-500 selection:text-white">
      
      {/* Top Checkout Header */}
      <header className="sticky top-0 z-30 h-16 bg-white/90 dark:bg-[#080d1a]/90 backdrop-blur-xl border-b border-slate-200 dark:border-slate-800/80 px-4 lg:px-12 flex items-center justify-between shadow-xs">
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-200 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 transition"
          >
            <ArrowLeft className="w-4 h-4 text-blue-500" />
            <span>Back to SaaS Pricing</span>
          </button>

          <div className="h-5 w-px bg-slate-200 dark:bg-slate-800 hidden sm:block" />

          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md">
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <span className="font-extrabold text-sm tracking-tight text-slate-900 dark:text-white">PropSales AI</span>
              <span className="ml-1.5 px-1.5 py-0.5 rounded text-[9px] font-extrabold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 uppercase tracking-wider">
                Enterprise Checkout Page
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden md:flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-3 py-1 rounded-full border border-emerald-500/20">
            <ShieldCheck className="w-4 h-4" /> 256-Bit Bank Level Security
          </span>
        </div>
      </header>

      {/* Main Page Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-10 space-y-8">
        
        {checkoutStep === 'details' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* Left Column: Plan Selector & Cost Summary */}
            <div className="lg:col-span-5 space-y-6">
              
              {/* Region Selection */}
              <div className="p-6 rounded-3xl bg-white dark:bg-[#090e1a] border border-slate-200 dark:border-slate-800/80 shadow-md space-y-4">
                <label className="text-xs font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
                  1. Choose Billing Country / Region
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setRegion('india');
                      if (['paypal', 'applepay', 'stripe'].includes(paymentMethod)) {
                        setPaymentMethod('upi');
                      }
                    }}
                    className={`p-4 rounded-2xl border text-xs font-bold transition flex items-center justify-center gap-2 ${
                      region === 'india'
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 shadow-md'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0c1220] text-slate-600 dark:text-slate-400 hover:border-slate-300'
                    }`}
                  >
                    <span className="text-xl">🇮🇳</span>
                    <span>India (INR ₹)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setRegion('international');
                      setPaymentMethod('card');
                    }}
                    className={`p-4 rounded-2xl border text-xs font-bold transition flex items-center justify-center gap-2 ${
                      region === 'international'
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 shadow-md'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0c1220] text-slate-600 dark:text-slate-400 hover:border-slate-300'
                    }`}
                  >
                    <Globe className="w-4 h-4 text-indigo-500" />
                    <span>International (USD $)</span>
                  </button>
                </div>
              </div>

              {/* Billing Cycle Switch */}
              <div className="p-4 rounded-2xl bg-white dark:bg-[#090e1a] border border-slate-200 dark:border-slate-800 flex items-center justify-between shadow-sm">
                <div>
                  <h4 className="text-xs font-extrabold text-slate-900 dark:text-white">Annual Subscription</h4>
                  <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold">Save 20% + Free Custom Domain Setup</p>
                </div>
                <button
                  type="button"
                  onClick={() => setBillingCycle(b => b === 'monthly' ? 'annually' : 'monthly')}
                  className={`w-12 h-6 rounded-full p-1 transition-colors ${isAnnual ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'}`}
                >
                  <div className={`w-4 h-4 rounded-full bg-white transition-transform ${isAnnual ? 'translate-x-6' : 'translate-x-0'}`} />
                </button>
              </div>

              {/* Subscription Plan Options */}
              <div className="p-6 rounded-3xl bg-white dark:bg-[#090e1a] border border-slate-200 dark:border-slate-800/80 shadow-md space-y-4">
                <label className="text-xs font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
                  2. Select Subscription Tier
                </label>

                <div className="space-y-3">
                  {(['starter', 'growth', 'enterprise'] as SubscriptionPlanId[]).map(pId => {
                    const info = {
                      starter: { name: 'Starter Growth Plan', inr: '₹24,999', usd: '$299', desc: '1 Luxury Project' },
                      growth: { name: 'Growth Enterprise Plan', inr: '₹49,999', usd: '$599', desc: '5 Multi-Phase Projects + Voice AI' },
                      enterprise: { name: 'Custom Enterprise Tier', inr: '₹1,24,999', usd: '$1,499', desc: 'Unlimited Projects & CRM Sync' }
                    }[pId];

                    return (
                      <div
                        key={pId}
                        onClick={() => setSelectedPlan(pId)}
                        className={`p-4 rounded-2xl border cursor-pointer transition flex items-center justify-between ${
                          selectedPlan === pId
                            ? 'border-blue-500 bg-blue-50/80 dark:bg-blue-500/15 text-slate-900 dark:text-white shadow-md'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0c1220] hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${selectedPlan === pId ? 'border-blue-500 bg-blue-500' : 'border-slate-400'}`}>
                            {selectedPlan === pId && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                          </div>
                          <div>
                            <h4 className="text-xs font-extrabold">{info.name}</h4>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400">{info.desc}</p>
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

              {/* Order Cost Breakdown */}
              <div className="p-6 rounded-3xl bg-white dark:bg-[#090e1a] border border-slate-200 dark:border-slate-800/80 shadow-md space-y-3">
                <h4 className="text-xs font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Order Summary</h4>
                
                <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
                  <span>Base Price ({isAnnual ? 'Annual Subscription' : 'Monthly Subscription'})</span>
                  <span className="font-bold">{currencySymbol}{rawBase.toLocaleString()}</span>
                </div>

                <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
                  <span>{region === 'india' ? 'GST Tax (18%)' : 'Tax & Service Charge (5%)'}</span>
                  <span className="font-bold">{currencySymbol}{taxAmount.toLocaleString()}</span>
                </div>

                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-between text-sm font-extrabold text-slate-900 dark:text-white">
                  <span>Total Amount Due</span>
                  <span className="text-blue-600 dark:text-blue-400">{currencySymbol}{totalAmount.toLocaleString()}</span>
                </div>
              </div>

            </div>

            {/* Right Column: Payment Gateway Selection & Form */}
            <div className="lg:col-span-7 space-y-6">
              
              <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-[#090e1a] border border-slate-200 dark:border-slate-800/80 shadow-md space-y-6">
                
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                    3. Select Payment Gateway ({region === 'india' ? 'India' : 'International'})
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Choose your preferred payment method below to complete payment securely.
                  </p>
                </div>

                {region === 'india' ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    
                    {/* Razorpay */}
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('razorpay')}
                      className={`p-4 rounded-2xl border text-left transition ${
                        paymentMethod === 'razorpay'
                          ? 'border-blue-500 bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 shadow-md'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0c1220] hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-extrabold text-xs">
                        <Zap className="w-4 h-4 text-blue-500" /> Razorpay
                      </div>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-1">Instant Gateway</span>
                    </button>

                    {/* UPI */}
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('upi')}
                      className={`p-4 rounded-2xl border text-left transition ${
                        paymentMethod === 'upi'
                          ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shadow-md'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0c1220] hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-extrabold text-xs">
                        <QrCode className="w-4 h-4 text-emerald-500" /> UPI / QR
                      </div>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-1">GPay, PhonePe, Paytm</span>
                    </button>

                    {/* PhonePe */}
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('phonepe')}
                      className={`p-4 rounded-2xl border text-left transition ${
                        paymentMethod === 'phonepe'
                          ? 'border-purple-500 bg-purple-50 dark:bg-purple-500/15 text-purple-600 dark:text-purple-400 shadow-md'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0c1220] hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-extrabold text-xs">
                        <Smartphone className="w-4 h-4 text-purple-500" /> PhonePe Direct
                      </div>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-1">Mobile Push Request</span>
                    </button>

                    {/* Cards */}
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('card')}
                      className={`p-4 rounded-2xl border text-left transition ${
                        paymentMethod === 'card'
                          ? 'border-blue-500 bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 shadow-md'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0c1220] hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-extrabold text-xs">
                        <CreditCard className="w-4 h-4 text-blue-500" /> Cards
                      </div>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-1">Visa, Mastercard, RuPay</span>
                    </button>

                    {/* NetBanking */}
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('netbanking')}
                      className={`p-4 rounded-2xl border text-left transition ${
                        paymentMethod === 'netbanking'
                          ? 'border-amber-500 bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 shadow-md'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0c1220] hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-extrabold text-xs">
                        <Building2 className="w-4 h-4 text-amber-500" /> Net Banking
                      </div>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-1">HDFC, ICICI, SBI, Axis</span>
                    </button>

                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-3">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('card')}
                      className={`p-4 rounded-2xl border text-left transition ${
                        paymentMethod === 'card'
                          ? 'border-blue-500 bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 shadow-md'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0c1220]'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-extrabold text-xs">
                        <CreditCard className="w-4 h-4 text-blue-500" /> Credit Card
                      </div>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-1">Stripe Global</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPaymentMethod('paypal')}
                      className={`p-4 rounded-2xl border text-left transition ${
                        paymentMethod === 'paypal'
                          ? 'border-sky-500 bg-sky-50 dark:bg-sky-500/15 text-sky-600 dark:text-sky-400 shadow-md'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0c1220]'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-extrabold text-xs">
                        <Globe className="w-4 h-4 text-sky-500" /> PayPal
                      </div>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-1">Express Checkout</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPaymentMethod('applepay')}
                      className={`p-4 rounded-2xl border text-left transition ${
                        paymentMethod === 'applepay'
                          ? 'border-slate-900 dark:border-slate-100 bg-slate-900 text-white shadow-md'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0c1220]'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-extrabold text-xs">
                        <Sparkles className="w-4 h-4 text-amber-400" /> Apple Pay
                      </div>
                      <span className="text-[10px] text-slate-400 block mt-1">1-Click Wallet</span>
                    </button>
                  </div>
                )}

                {/* Form Input Fields */}
                <form onSubmit={handleInitiatePayment} className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
                  
                  {/* UPI Inputs */}
                  {paymentMethod === 'upi' && (
                    <div className="p-6 rounded-2xl bg-slate-50 dark:bg-[#0c1220] border border-slate-200 dark:border-slate-800 space-y-5">
                      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                        <div className="space-y-1">
                          <h4 className="text-xs font-extrabold flex items-center gap-1.5">
                            <QrCode className="w-4 h-4 text-emerald-500" /> Dynamic UPI QR Code
                          </h4>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">Scan using GPay, PhonePe, Paytm, or BHIM app</p>
                        </div>
                        <div className="w-28 h-28 p-2 bg-white rounded-2xl border border-slate-200 shadow-md flex items-center justify-center shrink-0">
                          <div className="w-full h-full bg-slate-900 rounded-xl flex flex-col items-center justify-center p-1 text-white text-[9px] font-extrabold text-center">
                            <QrCode className="w-12 h-12 text-emerald-400" />
                            <span>PROPSALES UPI</span>
                          </div>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                        <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider block">
                          Enter VPA / UPI ID Handle
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            required
                            value={vpaHandle}
                            onChange={(e) => setVpaHandle(e.target.value)}
                            placeholder="e.g. builder@ybl / 9876543210@upi"
                            className="flex-1 px-4 py-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold focus:outline-none focus:border-blue-500"
                          />
                          <span className="px-4 py-3 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-extrabold text-xs flex items-center gap-1 border border-emerald-500/30">
                            <CheckCircle2 className="w-4 h-4" /> VERIFIED
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Card Form */}
                  {(paymentMethod === 'card' || paymentMethod === 'stripe' || paymentMethod === 'razorpay') && (
                    <div className="p-6 rounded-2xl bg-slate-50 dark:bg-[#0c1220] border border-slate-200 dark:border-slate-800 space-y-4">
                      <div>
                        <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider block">Cardholder Name</label>
                        <input
                          type="text"
                          required
                          value={cardDetails.name}
                          onChange={(e) => setCardDetails({ ...cardDetails, name: e.target.value })}
                          placeholder="Rajesh Sharma"
                          className="mt-1 w-full px-4 py-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white font-bold focus:outline-none focus:border-blue-500"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider block">Card Number</label>
                        <input
                          type="text"
                          required
                          value={cardDetails.number}
                          onChange={(e) => setCardDetails({ ...cardDetails, number: e.target.value })}
                          placeholder="4532 •••• •••• 8892"
                          className="mt-1 w-full px-4 py-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white font-bold focus:outline-none focus:border-blue-500"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider block">Expiry</label>
                          <input
                            type="text"
                            required
                            value={cardDetails.expiry}
                            onChange={(e) => setCardDetails({ ...cardDetails, expiry: e.target.value })}
                            placeholder="08/29"
                            className="mt-1 w-full px-4 py-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white font-bold focus:outline-none focus:border-blue-500"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider block">CVV</label>
                          <input
                            type="password"
                            required
                            maxLength={4}
                            value={cardDetails.cvv}
                            onChange={(e) => setCardDetails({ ...cardDetails, cvv: e.target.value })}
                            placeholder="•••"
                            className="mt-1 w-full px-4 py-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white font-bold focus:outline-none focus:border-blue-500"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Netbanking */}
                  {paymentMethod === 'netbanking' && (
                    <div className="p-6 rounded-2xl bg-slate-50 dark:bg-[#0c1220] border border-slate-200 dark:border-slate-800 space-y-3">
                      <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider block">Select Bank Gateway</label>
                      <select
                        value={selectedBank}
                        onChange={(e) => setSelectedBank(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white font-bold focus:outline-none focus:border-blue-500"
                      >
                        <option value="HDFC Bank">HDFC Bank Internet Banking</option>
                        <option value="State Bank of India">State Bank of India (SBI)</option>
                        <option value="ICICI Bank">ICICI Bank Corporate & Retail</option>
                        <option value="Axis Bank">Axis Bank Internet Banking</option>
                        <option value="Kotak Mahindra Bank">Kotak Mahindra Bank</option>
                      </select>
                    </div>
                  )}

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={isProcessing}
                    className="w-full py-4 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-500 hover:from-blue-500 hover:to-indigo-500 text-white font-extrabold text-sm transition shadow-xl shadow-blue-500/30 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {isProcessing ? (
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>Connecting Payment Gateway...</span>
                      </div>
                    ) : (
                      <>
                        <Lock className="w-4 h-4" /> Pay {currencySymbol}{totalAmount.toLocaleString()} & Activate Workspace <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>

                  <p className="text-[11px] text-center text-slate-400 dark:text-slate-500 flex items-center justify-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-500" /> Cancel anytime • Tax Invoice & GST Receipt issued automatically
                  </p>

                </form>

              </div>

            </div>

          </div>
        )}

        {/* Step: OTP Screen */}
        {checkoutStep === 'otp' && (
          <div className="max-w-md mx-auto p-10 rounded-3xl bg-white dark:bg-[#090e1a] border border-slate-200 dark:border-slate-800 shadow-2xl text-center space-y-6">
            <div className="w-16 h-16 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto shadow-lg">
              <ShieldCheck className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <h3 className="text-2xl font-extrabold">3D Secure OTP Verification</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Enter the 6-digit OTP code sent to your registered phone for card ending in <strong>8892</strong>.
              </p>
            </div>

            <div className="space-y-4">
              <input
                type="text"
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                className="w-full text-center tracking-[1em] font-mono text-2xl py-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 font-extrabold text-blue-600 dark:text-blue-400 focus:outline-none focus:border-blue-500"
              />

              <button
                type="button"
                onClick={finalizePaymentSuccess}
                disabled={isProcessing}
                className="w-full py-4 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xs shadow-lg shadow-blue-500/30 flex items-center justify-center gap-2"
              >
                {isProcessing ? 'Verifying...' : 'Verify OTP & Authorize Payment'}
              </button>

              <button
                type="button"
                onClick={() => setCheckoutStep('details')}
                className="text-xs font-bold text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
              >
                Back to Payment Methods
              </button>
            </div>
          </div>
        )}

        {/* Step: UPI Waiting Screen */}
        {checkoutStep === 'upi_waiting' && (
          <div className="max-w-md mx-auto p-10 rounded-3xl bg-white dark:bg-[#090e1a] border border-slate-200 dark:border-slate-800 shadow-2xl text-center space-y-6">
            <div className="w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto shadow-lg animate-pulse">
              <Clock className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white">Awaiting UPI Mobile Approval</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Notification sent to <strong>{vpaHandle || phonePeNumber}</strong> for <strong>{currencySymbol}{totalAmount.toLocaleString()}</strong>.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0c1220] border border-slate-200 dark:border-slate-800 font-mono text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
              Time Remaining: {formatTimer(upiTimer)}
            </div>

            <div className="space-y-3 pt-2">
              <button
                type="button"
                onClick={finalizePaymentSuccess}
                className="w-full py-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs shadow-lg shadow-emerald-500/30 flex items-center justify-center gap-2 cursor-pointer"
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

        {/* Step: Success & Full Page Printable Tax Invoice */}
        {checkoutStep === 'success' && completedTx && (
          <div className="space-y-8 max-w-4xl mx-auto">
            
            {/* Success Banner */}
            <div className="p-8 rounded-3xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-3 shadow-lg">
              <div className="w-16 h-16 rounded-full bg-emerald-500 text-white flex items-center justify-center mx-auto shadow-xl shadow-emerald-500/30">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <h2 className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                Payment Successful & Workspace Activated!
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 max-w-xl mx-auto">
                Thank you! Your subscription for <strong>{completedTx.planName}</strong> is now live. Tax invoice <strong>{completedTx.invoiceNo}</strong> has been generated.
              </p>
            </div>

            {/* Printable Tax Invoice Document */}
            <div className="p-8 sm:p-10 rounded-3xl bg-white dark:bg-[#080d1a] border border-slate-200 dark:border-slate-800 shadow-2xl space-y-8 text-xs">
              
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-xl text-slate-900 dark:text-white">OFFICIAL TAX INVOICE</span>
                    <span className="px-2.5 py-0.5 rounded text-[10px] font-extrabold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">PAID</span>
                  </div>
                  <p className="text-slate-500 dark:text-slate-400">Invoice Number: <strong>{completedTx.invoiceNo}</strong></p>
                </div>
                <div className="text-left sm:text-right text-slate-500 dark:text-slate-400 space-y-0.5">
                  <p>Issue Date: <strong>{completedTx.date}</strong></p>
                  <p>Transaction Ref: <strong>{completedTx.id}</strong></p>
                </div>
              </div>

              {/* Billed To / From */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="p-5 rounded-2xl bg-slate-50 dark:bg-[#0c1220] border border-slate-200 dark:border-slate-800 space-y-1">
                  <h4 className="font-extrabold text-slate-400 uppercase tracking-wider text-[10px]">ISSUED BY</h4>
                  <p className="font-extrabold text-slate-900 dark:text-white text-sm">PropSales AI Technologies Inc.</p>
                  <p className="text-slate-500 dark:text-slate-400">Financial District, Nanakramguda, Hyderabad, TG 500032</p>
                  <p className="text-slate-500 dark:text-slate-400">GSTIN: 36AAACP0912K1Z8 • Tax ID: 998319</p>
                </div>

                <div className="p-5 rounded-2xl bg-slate-50 dark:bg-[#0c1220] border border-slate-200 dark:border-slate-800 space-y-1">
                  <h4 className="font-extrabold text-slate-400 uppercase tracking-wider text-[10px]">BILLED TO CLIENT</h4>
                  <p className="font-extrabold text-slate-900 dark:text-white text-sm">{completedTx.companyName}</p>
                  <p className="text-slate-500 dark:text-slate-400">{completedTx.customerName} ({completedTx.customerEmail})</p>
                  {completedTx.gstin && <p className="text-slate-500 dark:text-slate-400">GSTIN: {completedTx.gstin}</p>}
                </div>
              </div>

              {/* Invoice Breakdown Table */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 font-extrabold border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="p-4">Service Description</th>
                      <th className="p-4 text-right">Base Amount</th>
                      <th className="p-4 text-right">Tax (GST/VAT)</th>
                      <th className="p-4 text-right">Total Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                    <tr>
                      <td className="p-4">
                        <strong className="text-slate-900 dark:text-white text-sm block">{completedTx.planName}</strong>
                        <span className="text-slate-500">24×7 AI Voice & Chat Assistant, Unlimited Leads, RAG Brochure Indexer</span>
                      </td>
                      <td className="p-4 text-right font-bold">{completedTx.currency === 'INR' ? '₹' : '$'}{completedTx.baseAmount.toLocaleString()}</td>
                      <td className="p-4 text-right font-bold">{completedTx.currency === 'INR' ? '₹' : '$'}{completedTx.taxAmount.toLocaleString()}</td>
                      <td className="p-4 text-right font-extrabold text-blue-600 dark:text-blue-400 text-sm">
                        {completedTx.currency === 'INR' ? '₹' : '$'}{completedTx.amount.toLocaleString()}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Payment Summary */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-[#0c1220] border border-slate-200 dark:border-slate-800">
                <span className="text-slate-500 font-semibold">Payment Gateway & Status:</span>
                <span className="font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" /> {completedTx.paymentMethodLabel} (SUCCESSFUL)
                </span>
              </div>

            </div>

            {/* Action Bar */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="w-full sm:w-auto px-6 py-4 rounded-2xl bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow-md cursor-pointer transition"
              >
                <Printer className="w-4 h-4 text-blue-500" /> Download PDF / Print Tax Receipt
              </button>

              <button
                type="button"
                onClick={onSuccessNavigate}
                className="w-full sm:w-auto px-10 py-4 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xs shadow-xl shadow-blue-500/30 flex items-center justify-center gap-2 cursor-pointer transition"
              >
                Enter Builder Workspace <ChevronRight className="w-4 h-4" />
              </button>
            </div>

          </div>
        )}

      </main>

    </div>
  );
};
