import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Building2,
  CalendarCheck,
  ArrowRight,
  CheckCircle2,
  CheckCircle,
  Bot,
  Sun,
  Moon,
  FileText,
  FileSearch,
  Mail,
  Phone,
  Clock,
  Send,
  MessageSquare,
  Menu,
  Globe,
  ChevronDown,
  Zap,
  ShieldCheck,
  X
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useLanguage, SUPPORTED_LANGUAGES } from '../../context/LanguageContext';
import { Footer } from '../layout/Footer';
import { LegalModalType } from '../legal/LegalModals';
import { AuthModal } from '../auth/AuthModal';
import { MoltenMetal } from '../ui/MoltenMetal';
import { BorderGlow } from '../ui/BorderGlow';
import { Reveal } from '../ui/Reveal';
import { publicAsset } from '../../lib/env';
import { UserRole } from '../../types';
import { CountryCode } from '../../types/payment';
import {
  BILLING_COUNTRY_KEY,
  COUNTRY_PRICING_OPTIONS,
  PLAN_CATALOG,
  computeOrderTotals,
  formatCountryAmount,
  getInitialBillingCountry,
  getInitialBillingCycle,
  persistBillingCountry,
  persistBillingCycle,
} from '../../lib/pricing';
import { validateEmail, validatePhone, sanitizePhoneInput, blockNonPhoneKeyDown } from '../../lib/validators';

export const SaaSMarketingLanding: React.FC<{
  onEnterApp: (role: UserRole) => void;
  onOpenLegalModal: (type: LegalModalType) => void;
  cookieConsent: 'accepted' | 'declined' | null;
}> = ({ onEnterApp, onOpenLegalModal, cookieConsent }) => {
  const { darkMode, toggleDarkMode, openPaymentModal, isAuthenticated } = useApp();
  const {
    currentLanguage,
    setLanguage,
    t,
    activeLanguageObj,
    detectedCountry,
    showAutoDetectToast,
    dismissAutoDetectToast,
    isAutoDetected
  } = useLanguage();

  const [langDropdownOpen, setLangDropdownOpen] = useState(false);
  const [authModal, setAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('signup');

  const [contactSubmitted, setContactSubmitted] = useState(false);
  const [contactForm, setContactForm] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    projectScale: '1-2 Projects',
    message: ''
  });

  const [contactValidationError, setContactValidationError] = useState<string | null>(null);

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setContactValidationError(null);
    const emailRes = validateEmail(contactForm.email, { required: true, label: 'Work email' });
    if (!emailRes.valid) {
      setContactValidationError(emailRes.error || 'Please enter a valid work email address.');
      return;
    }
    const phoneRes = validatePhone(contactForm.phone, { required: true, label: 'Phone number' });
    if (!phoneRes.valid) {
      setContactValidationError(phoneRes.error || 'Please enter a valid 10-digit phone number.');
      return;
    }
    setContactSubmitted(true);
    setTimeout(() => {
      setContactSubmitted(false);
      setContactForm({
        name: '',
        email: '',
        phone: '',
        company: '',
        projectScale: '1-2 Projects',
        message: ''
      });
    }, 5000);
  };

  const [selectedRole, setSelectedRole] = useState<'builder_admin' | 'sales_exec' | 'super_admin'>('builder_admin');
  const [activeTab, setActiveTab] = useState<'leads' | 'brochure' | 'voice' | 'booking'>('leads');
  const [billingCountry, setBillingCountry] = useState<CountryCode>(() => getInitialBillingCountry());
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annually'>(() => getInitialBillingCycle());

  useEffect(() => {
    if (typeof window === 'undefined' || !detectedCountry?.code) return;
    if (!localStorage.getItem(BILLING_COUNTRY_KEY)) {
      const code = detectedCountry.code.toUpperCase();
      if (COUNTRY_PRICING_OPTIONS.some((c) => c.code === code)) {
        setBillingCountry(code as CountryCode);
      }
    }
  }, [detectedCountry]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onCountryChanged = (ev: Event) => {
      const next = (ev as CustomEvent<CountryCode>)?.detail;
      if (next && COUNTRY_PRICING_OPTIONS.some((c) => c.code === next)) {
        setBillingCountry(next);
      }
    };
    window.addEventListener('propsales:billing-country-changed', onCountryChanged);
    return () => window.removeEventListener('propsales:billing-country-changed', onCountryChanged);
  }, []);

  const handlePlanSelect = (planId: 'starter' | 'growth' | 'enterprise') => {
    persistBillingCountry(billingCountry);
    persistBillingCycle(billingCycle);
    if (!isAuthenticated) {
      setAuthMode('signup');
      setAuthModal(true);
      return;
    }
    openPaymentModal(planId);
  };

  const handleOpenBuyerWidget = () => {
    if (typeof window !== 'undefined') {
      const url = `${window.location.origin}${window.location.pathname}?role=buyer`;
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const timelineSteps: Array<{
    id: 'brochure' | 'voice' | 'leads' | 'booking';
    number: string;
    title: string;
    description: string;
    badge: string;
  }> = [
    {
      id: 'brochure',
      number: '01',
      title: 'Instant PDF Document Reader',
      description: 'Ingests masterplans, floorplans & price slabs; answers buyer queries with exact PDF brochure citations.',
      badge: 'Step 1 • Document RAG'
    },
    {
      id: 'voice',
      number: '02',
      title: '24×7 Voice & Web AI Executive',
      description: 'Engages buyers off-hours via phone calls & web chat with instant bank loan & project answers (<1.2s response).',
      badge: 'Step 2 • Voice AI'
    },
    {
      id: 'leads',
      number: '03',
      title: 'AI Lead Priority Engine',
      description: 'Scores buyer intent automatically, classifying budget & unit requirements into 🔥 Hot / 🟠 Warm priority tiers.',
      badge: 'Step 3 • Lead Scoring'
    },
    {
      id: 'booking',
      number: '04',
      title: 'Automated Site Visit Escort',
      description: 'Coordinates model flat walkthrough appointments directly into sales executive calendars with automated WhatsApp confirmations.',
      badge: 'Step 4 • Visit Escort'
    }
  ];

  const stepOrder: Array<'brochure' | 'voice' | 'leads' | 'booking'> = ['brochure', 'voice', 'leads', 'booking'];

  const renderLanguageSelector = (outsideHeader: boolean) => (
    <div className="relative">
      <button
        onClick={() => setLangDropdownOpen(!langDropdownOpen)}
        aria-label="Select language"
        className={
          outsideHeader
            ? 'flex items-center gap-1 sm:gap-1.5 h-14 sm:h-[66px] px-2.5 sm:px-3.5 rounded-2xl bg-white/85 dark:bg-slate-900/85 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800/80 shadow-2xl shadow-blue-500/10 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer'
            : 'flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 sm:py-2 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-750 transition cursor-pointer'
        }
      >
        <Globe className="w-3.5 h-3.5 text-blue-500 shrink-0" />
        <img
          src={SUPPORTED_LANGUAGES.find(l => l.code === currentLanguage)?.flagUrl || publicAsset('/flags/gb.png')}
          alt={currentLanguage}
          className="w-4 h-3 object-cover rounded-2xs border border-slate-300 dark:border-slate-700 shrink-0"
        />
        <span className="hidden sm:inline-block uppercase font-bold">{currentLanguage}</span>
        <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
      </button>

      {langDropdownOpen && (
        <div className="absolute right-0 mt-2 w-44 sm:w-48 max-w-[calc(100vw-2rem)] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl py-2 z-50 animate-in fade-in">
          <div className="px-3 py-1 text-[10px] font-extrabold text-slate-400 uppercase tracking-wider border-b border-slate-100 dark:border-slate-800 mb-1">
            Select Language ({SUPPORTED_LANGUAGES.length})
          </div>
          <div
            className="max-h-64 overflow-y-auto overscroll-contain custom-scrollbar"
            data-lenis-prevent={true}
            data-lenis-prevent-touch={true}
          >
            {SUPPORTED_LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                onClick={() => {
                  setLanguage(lang.code);
                  setLangDropdownOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2 text-xs font-semibold hover:bg-blue-50 dark:hover:bg-blue-950/40 transition ${
                  currentLanguage === lang.code
                    ? 'text-blue-600 dark:text-blue-400 bg-blue-50/60 dark:bg-blue-950/20 font-bold'
                    : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <img
                    src={lang.flagUrl}
                    alt={lang.name}
                    className="w-4.5 h-3 object-cover rounded-2xs border border-slate-200 dark:border-slate-700 shadow-2xs shrink-0"
                  />
                  <span>{lang.nativeName}</span>
                </div>
                <span className="text-[10px] text-slate-400 uppercase">{lang.code}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans selection:bg-blue-600 selection:text-white transition-colors duration-300 relative">

      {/* Floating Top Header Navigation */}
      <div className="fixed top-2 left-0 right-0 z-50 px-2.5 sm:px-6 pt-1 pointer-events-none">
        <div className="max-w-6xl mx-auto flex items-start gap-2">
          <header className="flex-1 min-w-0 bg-white/85 dark:bg-slate-900/85 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800/80 rounded-2xl shadow-2xl shadow-blue-500/10 px-3 sm:px-6 py-2.5 sm:py-3 transition-all duration-300 pointer-events-auto">
          <div className="flex items-center justify-between gap-2 sm:gap-4">

            {/* Logo */}
            <a href="#hero" className="flex items-center gap-2 sm:gap-3 cursor-pointer notranslate shrink-0" translate="no">
              <img
                src={publicAsset(darkMode ? '/logo-dark.png' : '/logo-light.png')}
                alt="PropOS Logo"
                className="h-7 sm:h-10 w-auto object-contain transition-all duration-300"
              />
            </a>

            {/* Header Navigation Items */}
            <nav className="hidden lg:flex items-center lg:gap-5 xl:gap-7 text-xs font-bold text-slate-600 dark:text-slate-300">
              <a href="#features" className="hover:text-blue-600 dark:hover:text-white transition whitespace-nowrap">
                {t('nav_features', 'Features')}
              </a>
              <a href="#capabilities" className="hover:text-blue-600 dark:hover:text-white transition whitespace-nowrap">
                {t('nav_capabilities', 'Capabilities')}
              </a>
              <a href="#roi" className="hover:text-blue-600 dark:hover:text-white transition whitespace-nowrap">
                {t('nav_command', 'AI OS Command')}
              </a>
              <a href="#pricing" className="hover:text-blue-600 dark:hover:text-white transition whitespace-nowrap">
                {t('nav_pricing', 'Pricing')}
              </a>
              <a href="#contact" className="hover:text-blue-600 dark:hover:text-white transition whitespace-nowrap">
                {t('nav_contact', 'Contact')}
              </a>
            </nav>

            {/* Right Header Controls */}
            <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
              {/* Language Selector inside header on desktop only */}
              <div className="hidden lg:block">
                {renderLanguageSelector(false)}
              </div>

              <button
                onClick={toggleDarkMode}
                aria-label={`Switch to ${darkMode ? 'Light' : 'Dark'} Mode`}
                title={`Switch to ${darkMode ? 'Light' : 'Dark'} Mode`}
                className="p-2 sm:p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 hover:bg-slate-200 dark:hover:bg-slate-750 text-amber-500 dark:text-amber-400 transition flex items-center justify-center shadow-xs shrink-0"
              >
                {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
              </button>

              <button
                onClick={() => { setAuthMode('login'); setAuthModal(true); }}
                className="hidden lg:inline-block px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition cursor-pointer whitespace-nowrap"
              >
                {t('btn_builder_login', 'Builder Login')}
              </button>

              <button
                onClick={() => { setAuthMode('signup'); setAuthModal(true); }}
                className="hidden lg:flex px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs transition border border-blue-400/20 shadow-xs items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                {t('btn_signup', 'Sign Up')} <ArrowRight className="w-3.5 h-3.5" />
              </button>

              {/* Mobile & Tablet Hamburger Toggle */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-label="Toggle navigation menu"
                aria-expanded={mobileMenuOpen}
                className="lg:hidden p-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 shrink-0"
              >
                {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
            </div>

          </div>

          {/* Mobile & Tablet Header Nav Drawer */}
          {mobileMenuOpen && (
            <div className="lg:hidden pt-3 pb-2 space-y-3 border-t border-slate-200 dark:border-slate-800/80 mt-2.5 max-h-[calc(100vh-5rem)] overflow-y-auto animate-in slide-in-from-top-2">
              <nav className="flex flex-col space-y-1 text-sm font-semibold text-slate-700 dark:text-slate-200">
                <a href="#features" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800">
                  {t('nav_features', 'Features')}
                </a>
                <a href="#capabilities" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800">
                  {t('nav_capabilities', 'Capabilities')}
                </a>
                <a href="#roi" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800">
                  {t('nav_command', 'AI OS Command')}
                </a>
                <a href="#pricing" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800">
                  {t('nav_pricing', 'Pricing')}
                </a>
                <a href="#contact" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800">
                  {t('nav_contact', 'Contact')}
                </a>
              </nav>
              <div className="pt-2.5 border-t border-slate-200 dark:border-slate-800">
                <button
                  onClick={() => { setMobileMenuOpen(false); setAuthMode('login'); setAuthModal(true); }}
                  className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white shadow-sm flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  {t('btn_signin', 'Sign In')} <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
          </header>

          {/* Language Selector outside the header box on shorter devices */}
          <div className="lg:hidden shrink-0 pointer-events-auto">
            {renderLanguageSelector(true)}
          </div>
        </div>
      </div>

      {/* Hero Section with MoltenMetal WebGL Shader */}
      <section id="hero" className="relative overflow-hidden min-h-[100svh] flex items-center justify-center pt-24 sm:pt-28 pb-16 sm:pb-20 px-4 sm:px-6">
        <div className="absolute inset-0 z-0 pointer-events-none opacity-30 dark:opacity-60 overflow-hidden mix-blend-screen dark:mix-blend-normal">
          <MoltenMetal
            color1="#5227FF"
            color2="#0032ee"
            color3="#FFFFFF"
            speed={0.35}
            scale={4}
            detail={3}
            glow={1.6}
            coreSize={0.1}
            swirl={1}
            fold={-0.2}
            blackPoint={0.05}
            brightness={1.3}
            colorMode="molten"
            grain={true}
            grainIntensity={0.05}
            opacity={1}
          />
        </div>

        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-full max-w-[800px] h-[260px] sm:h-[400px] bg-gradient-to-tr from-blue-600/20 via-indigo-600/10 to-transparent blur-3xl pointer-events-none rounded-full"></div>

        <div className="max-w-4xl mx-auto relative z-10 w-full my-auto">
          <div className="flex flex-col items-center justify-center text-center space-y-6 sm:space-y-8 my-auto">

            {/* Top Pill Badge */}
            <Reveal variant="down" delay={0}>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 text-[11px] sm:text-xs font-bold text-blue-600 dark:text-blue-400 shadow-sm max-w-full">
                <Sparkles className="w-3.5 h-3.5 text-blue-500 dark:text-blue-400 shrink-0" />
                <span className="truncate sm:whitespace-normal">{t('tagline_sub', '24×7 Digital Sales Executive Operating System')}</span>
              </div>
            </Reveal>

            {/* Headline */}
            <Reveal variant="up" delay={80}>
              <h1 className="text-[1.85rem] sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.18] sm:leading-[1.15] max-w-4xl mx-auto px-2">
                <span>{t('landing_tagline', 'An AI Sales Operating System for Real Estate Developers')}</span>
              </h1>
            </Reveal>

            {/* Subtitle */}
            <Reveal variant="up" delay={160}>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl mx-auto font-medium leading-relaxed px-2">
                {t(
                  'landing_sub',
                  'Answer buyer queries instantly from project PDF brochures, score hot buyer leads automatically, engage with 24×7 AI voice calls, and schedule site visits around the clock.'
                )}
              </p>
            </Reveal>

            {/* Hero Action Buttons */}
            <Reveal variant="up" delay={240} className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2 sm:pt-4 w-full sm:w-auto max-w-sm sm:max-w-none mx-auto">
              <button
                onClick={() => { setAuthMode('signup'); setAuthModal(true); }}
                className="w-full sm:w-auto min-h-[48px] px-6 sm:px-8 py-4 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs sm:text-sm tracking-wide shadow-md shadow-blue-900/20 border border-blue-400/20 transition cursor-pointer flex items-center justify-center gap-2"
              >
                {t('btn_trial', 'Start 14-Day Builder Trial')} <ArrowRight className="w-4 h-4 shrink-0" />
              </button>

              <button
                onClick={handleOpenBuyerWidget}
                className="w-full sm:w-auto min-h-[48px] px-6 sm:px-8 py-4 rounded-2xl bg-slate-900/90 hover:bg-slate-800 text-slate-200 border border-slate-700/80 hover:border-slate-600 font-semibold text-xs sm:text-sm transition cursor-pointer shadow-xs flex items-center justify-center gap-2"
              >
                <Bot className="w-4 h-4 text-amber-500 shrink-0" /> {t('btn_experience_buyer', 'Experience Buyer AI Widget')}
              </button>
            </Reveal>

          </div>
        </div>

        <div className="absolute inset-x-0 bottom-0 h-32 sm:h-48 bg-gradient-to-b from-transparent via-slate-100/50 to-slate-100 dark:via-[#070c18]/60 dark:to-[#070c18] pointer-events-none z-10"></div>
      </section>

      {/* Interactive Platform Showcase */}
      <section id="roi" className="py-16 sm:py-24 px-4 sm:px-6 bg-slate-100 dark:bg-[#070c18] relative z-20 overflow-hidden">
        <div className="max-w-6xl mx-auto space-y-8 sm:space-y-12">

          <Reveal variant="up" className="text-center space-y-4 max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 text-[11px] sm:text-xs font-bold text-blue-600 dark:text-blue-400 shadow-sm">
              <Sparkles className="w-3.5 h-3.5 text-blue-500 dark:text-blue-400 shrink-0" />
              <span>Interactive Platform Showcase</span>
            </div>
            <h2 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
              How PropOS Powers Your Real Estate Sales Engine
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl mx-auto font-medium leading-relaxed">
              Step through the 4-stage AI sales timeline to see how PropOS ingests brochures, engages buyers 24×7, scores lead priority, and schedules site visits.
            </p>
          </Reveal>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">

            {/* Left 4-Step Timeline Selector */}
            <div className="lg:col-span-5 flex flex-col justify-between space-y-4 min-w-0">
              {timelineSteps.map((step, idx) => {
                const isActive = activeTab === step.id;
                return (
                  <Reveal key={step.id} variant="right" delay={idx * 80}>
                  <BorderGlow
                    borderRadius={16}
                    colors={isActive ? ['#3b82f6', '#60a5fa', '#38bdf8'] : ['#818cf8', '#c084fc', '#38bdf8']}
                    backgroundColor={darkMode ? (isActive ? '#0d1424' : '#080d1a') : (isActive ? '#eff6ff' : '#ffffff')}
                    glowIntensity={isActive ? 1.2 : 0.8}
                  >
                    <div
                      onClick={() => setActiveTab(step.id)}
                      className={`group cursor-pointer p-4 sm:p-6 transition-all duration-300 relative text-left h-full ${
                        isActive ? 'opacity-100' : 'opacity-80 hover:opacity-100'
                      }`}
                    >
                      <div
                        className={`absolute top-0 left-0 bottom-0 w-1.5 transition-colors duration-300 ${
                          isActive ? 'bg-blue-600 dark:bg-blue-500' : 'bg-transparent'
                        }`}
                      />
                      <div className="flex items-start gap-3 sm:gap-4">
                        <div
                          className={`w-9 h-9 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center font-extrabold text-xs sm:text-sm shrink-0 transition-all duration-300 ${
                            isActive
                              ? 'bg-blue-600 text-white shadow-md shadow-blue-500/30 scale-105'
                              : 'bg-slate-100 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white'
                          }`}
                        >
                          {step.number}
                        </div>
                        <div className="space-y-1 flex-1 min-w-0">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3
                              className={`text-sm sm:text-base font-extrabold transition-colors ${
                                isActive ? 'text-slate-900 dark:text-white' : 'text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {step.title}
                            </h3>
                            {isActive && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 shrink-0">
                                Active
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-medium">
                            {step.description}
                          </p>
                        </div>
                      </div>
                    </div>
                  </BorderGlow>
                  </Reveal>
                );
              })}
            </div>

            {/* Right Interactive Live Simulation Panel */}
            <Reveal variant="left" delay={160} className="lg:col-span-7 flex flex-col min-w-0">
              <BorderGlow
                borderRadius={24}
                colors={['#38bdf8', '#818cf8', '#c084fc']}
                backgroundColor={darkMode ? '#0a0f1d' : '#ffffff'}
                className="h-full"
              >
                <div className="overflow-hidden text-left flex flex-col justify-between h-full min-h-[340px] sm:min-h-[420px] lg:min-h-[460px]">

                  {/* Simulation Top Chrome */}
                  <div className="flex flex-wrap items-center justify-between gap-2 p-3.5 sm:p-5 bg-slate-50 dark:bg-[#080d1a] border-b border-slate-200 dark:border-slate-800 rounded-t-[22px]">
                    <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-rose-500"></span>
                        <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-amber-500"></span>
                        <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-emerald-500"></span>
                      </div>
                      <span className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5 sm:gap-2 pl-1 sm:pl-2 min-w-0">
                        <Building2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                        <span className="truncate">Prestige Grand Pinnacle • Live AI Demo</span>
                      </span>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center gap-1 shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span> LIVE SIMULATION
                    </span>
                  </div>

                  {/* Simulation Body */}
                  <div className="p-4 sm:p-6 lg:p-8 flex-1 flex flex-col justify-center">
                    {activeTab === 'brochure' && (
                      <div className="space-y-4 sm:space-y-5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                            <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" /> Vector Indexed PDF Knowledge Base (4 Files Active)
                          </span>
                          <span className="text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20 text-[11px]">
                            100% Vector Indexed
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 text-xs">
                          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#070b14] border border-slate-200 dark:border-slate-800 font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                            <FileText className="w-4 h-4 text-red-500 shrink-0" />
                            <span className="truncate">Prestige_Masterplan.pdf</span>
                          </div>
                          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#070b14] border border-slate-200 dark:border-slate-800 font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                            <FileText className="w-4 h-4 text-blue-500 shrink-0" />
                            <span className="truncate">Tower_A_Floorplans.pdf</span>
                          </div>
                          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#070b14] border border-slate-200 dark:border-slate-800 font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                            <FileText className="w-4 h-4 text-emerald-500 shrink-0" />
                            <span className="truncate">Price_Slabs_2026.pdf</span>
                          </div>
                          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#070b14] border border-slate-200 dark:border-slate-800 font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                            <FileText className="w-4 h-4 text-amber-500 shrink-0" />
                            <span className="truncate">RERA_Approval_Cert.pdf</span>
                          </div>
                        </div>
                        <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#070b14] border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
                          <div className="flex items-center gap-2 text-slate-500 font-bold">
                            <FileSearch className="w-4 h-4 text-blue-500" /> Live AI RAG Retrieval Preview:
                          </div>
                          <p className="font-semibold text-slate-900 dark:text-white">
                            Q: "What are the exact dimensions for the 3 BHK layout in Tower A?"
                          </p>
                          <p className="text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900/80 p-3 rounded-lg border border-slate-200/60 dark:border-slate-800 leading-relaxed font-medium">
                            <strong>AI Response:</strong> "According to <code>Tower_A_Floorplans.pdf</code> (page 4), the 3 BHK unit spans 1,840 sq.ft. carpet area, featuring a 14×11 ft master bedroom and a 12 ft private balcony overlooking the pool."
                          </p>
                        </div>
                      </div>
                    )}

                    {activeTab === 'voice' && (
                      <div className="space-y-4 sm:space-y-5">
                        <div className="p-4 sm:p-6 rounded-2xl bg-slate-50 dark:bg-[#070b14] border border-slate-200 dark:border-slate-800 space-y-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 inline-flex items-center gap-1.5">
                              <Phone className="w-3.5 h-3.5 animate-pulse" /> 24×7 Virtual Phone Executive Active
                            </span>
                            <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold">Response: 1.1s</span>
                          </div>
                          <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                            Active Call with Buyer:{' '}
                            <span className="text-blue-600 dark:text-blue-400">
                              "Is bank loan approval available from SBI?"
                            </span>
                          </p>
                          <p className="text-xs text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 font-medium leading-relaxed">
                            <strong>AI Executive Response:</strong> "Yes! Prestige Grand Pinnacle is pre-approved by SBI, HDFC, and ICICI Bank with up to 80% home loan financing."
                          </p>
                          <div className="flex items-center justify-center gap-1.5 h-8 px-4 bg-blue-500/10 rounded-xl border border-blue-500/20">
                            <span className="w-1.5 h-6 bg-blue-500 rounded-full animate-wave-1"></span>
                            <span className="w-1.5 h-4 bg-blue-500 rounded-full animate-wave-2"></span>
                            <span className="w-1.5 h-7 bg-blue-500 rounded-full animate-wave-3"></span>
                            <span className="w-1.5 h-5 bg-blue-500 rounded-full animate-wave-4"></span>
                            <span className="w-1.5 h-6 bg-blue-500 rounded-full animate-wave-5"></span>
                          </div>
                        </div>
                      </div>
                    )}

                    {activeTab === 'leads' && (
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-blue-50/50 dark:bg-blue-950/30 border border-blue-200/60 dark:border-blue-800/40 text-xs">
                          <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                            <Zap className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                            3 High-Intent Inquiries Captured Today
                          </span>
                          <span className="text-slate-600 dark:text-slate-400 text-[11px] font-semibold">
                            Priority Engine: <strong className="text-blue-600 dark:text-blue-400">Active</strong>
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#070b14] border border-slate-200 dark:border-slate-800 space-y-3 shadow-xs">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <div className="w-8 h-8 rounded-full bg-blue-600/10 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 font-extrabold flex items-center justify-center text-xs">
                                  AG
                                </div>
                                <div>
                                  <span className="font-extrabold text-slate-900 dark:text-white text-xs block">Ananya Gupta</span>
                                  <span className="text-[10px] text-slate-400">Bangalore • High Intent</span>
                                </div>
                              </div>
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/20">
                                🔥 HOT
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                              Looking for 3 BHK in Tower A with pool view. Budget: ₹1.20Cr - ₹1.50Cr.
                            </p>
                            <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-400 flex items-center justify-between">
                              <span>Priority: <strong className="text-rose-500">High</strong></span>
                              <span>Assigned: <strong className="text-blue-600 dark:text-blue-400">Rohan Sharma</strong></span>
                            </div>
                          </div>

                          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#070b14] border border-slate-200 dark:border-slate-800 space-y-3 shadow-xs">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <div className="w-8 h-8 rounded-full bg-amber-600/10 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 font-extrabold flex items-center justify-center text-xs">
                                  RM
                                </div>
                                <div>
                                  <span className="font-extrabold text-slate-900 dark:text-white text-xs block">Rajesh Kumar Mehta</span>
                                  <span className="text-[10px] text-slate-400">Mumbai • Investor</span>
                                </div>
                              </div>
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-500/20">
                                🟠 WARM
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                              Interested in 2 BHK rental yield investment. Budget: ₹80L - ₹95L.
                            </p>
                            <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-400 flex items-center justify-between">
                              <span>Priority: <strong className="text-amber-500">Medium</strong></span>
                              <span>Assigned: <strong className="text-blue-600 dark:text-blue-400">Rohan Sharma</strong></span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {activeTab === 'booking' && (
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                            <CalendarCheck className="w-4 h-4 text-emerald-500 shrink-0" /> Automated Site Visit Escort Calendar
                          </span>
                          <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
                            2 Confirmed Visits Today
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-700 dark:text-slate-300">
                          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#070b14] border border-slate-200 dark:border-slate-800 space-y-1">
                            <div className="flex items-center justify-between">
                              <strong className="text-slate-900 dark:text-white text-sm">Ananya Gupta</strong>
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                                Confirmed
                              </span>
                            </div>
                            <p className="text-xs text-slate-500">Aug 3rd @ 3:00 PM • Tower A Site Office</p>
                            <p className="text-xs text-blue-600 dark:text-blue-400 font-semibold pt-1">
                              Assigned Sales Escort: Rohan Sharma
                            </p>
                          </div>
                          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#070b14] border border-slate-200 dark:border-slate-800 space-y-1">
                            <div className="flex items-center justify-between">
                              <strong className="text-slate-900 dark:text-white text-sm">Priya Sundaram</strong>
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                                Confirmed
                              </span>
                            </div>
                            <p className="text-xs text-slate-500">Aug 4th @ 11:30 AM • Sky Duplex Model Flat</p>
                            <p className="text-xs text-blue-600 dark:text-blue-400 font-semibold pt-1">
                              Assigned Sales Escort: Vikram Singh
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Simulation Bottom Step Footer */}
                  <div className="p-3.5 sm:p-4 bg-slate-50 dark:bg-[#080d1a] border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5 text-xs text-slate-500 dark:text-slate-400 font-semibold rounded-b-[22px]">
                    <span>
                      Step {activeTab === 'brochure' ? 1 : activeTab === 'voice' ? 2 : activeTab === 'leads' ? 3 : 4} of 4
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          const prevIdx = (stepOrder.indexOf(activeTab) - 1 + stepOrder.length) % stepOrder.length;
                          setActiveTab(stepOrder[prevIdx]);
                        }}
                        className="px-3 sm:px-3.5 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-300 border border-slate-300 dark:border-slate-700/60 font-semibold transition cursor-pointer text-xs"
                      >
                        ← Previous
                      </button>
                      <button
                        onClick={() => {
                          const nextIdx = (stepOrder.indexOf(activeTab) + 1) % stepOrder.length;
                          setActiveTab(stepOrder[nextIdx]);
                        }}
                        className="px-3.5 sm:px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold transition border border-blue-400/20 shadow-xs cursor-pointer text-xs"
                      >
                        Next Step →
                      </button>
                    </div>
                  </div>

                </div>
              </BorderGlow>
            </Reveal>

          </div>
        </div>
      </section>

      {/* Capabilities & Features Section */}
      <section id="features" className="py-12 sm:py-16 lg:py-24 px-4 sm:px-6 bg-white/50 dark:bg-[#070c18] border-y border-slate-200 dark:border-slate-800/80 overflow-x-hidden">
        <div className="max-w-6xl mx-auto space-y-10 sm:space-y-12">

          <Reveal variant="up" className="text-center space-y-4 max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 text-xs font-bold text-blue-600 dark:text-blue-400 shadow-sm">
              <Sparkles className="w-3.5 h-3.5 text-blue-500 dark:text-blue-400" />
              <span>Developer-First Sales Operations</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Why Leading Developers Rely on PropOS
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Built specifically to eliminate sales bottlenecks, stop inquiry loss, and streamline site visits across multi-tower residential projects.
            </p>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 text-left">
            <Reveal variant="scale" delay={0}>
            <BorderGlow borderRadius={24} colors={['#3b82f6', '#60a5fa', '#38bdf8']} backgroundColor={darkMode ? '#0a0f1d' : '#ffffff'}>
              <div className="p-4 sm:p-6 space-y-4 relative group transition h-full">
                <div className="w-10 h-10 rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold">
                  <Clock className="w-5 h-5" />
                </div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Zero Lost Inquiries (24×7 Coverage)</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Buyers search for homes late at night and on weekends when sales offices are closed. PropOS responds immediately 24×7 via phone and web chat, taking down buyer details so no inquiry slips away.
                </p>
              </div>
            </BorderGlow>
            </Reveal>

            <Reveal variant="scale" delay={80}>
            <BorderGlow borderRadius={24} colors={['#818cf8', '#c084fc', '#a78bfa']} backgroundColor={darkMode ? '#0a0f1d' : '#ffffff'}>
              <div className="p-4 sm:p-6 space-y-4 relative group transition h-full">
                <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
                  <FileSearch className="w-5 h-5" />
                </div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Instant Project Document Reader</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Stop wasting hours looking through floor plans, price slabs, and bank lists. PropOS reads your official project brochures and answers buyer questions about unit sizes, bank loan tie-ups, and possession dates instantly.
                </p>
              </div>
            </BorderGlow>
            </Reveal>

            <Reveal variant="scale" delay={160}>
            <BorderGlow borderRadius={24} colors={['#34d399', '#10b981', '#06b6d4']} backgroundColor={darkMode ? '#0a0f1d' : '#ffffff'}>
              <div className="p-4 sm:p-6 space-y-4 relative group transition h-full">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                  <Zap className="w-5 h-5" />
                </div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Seamless Buyer-to-Site Visit Flow</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  From initial buyer inquiry to automatic lead priority scoring and confirmed site visit calendar appointments—the entire buyer journey is digitalized and managed seamlessly.
                </p>
              </div>
            </BorderGlow>
            </Reveal>

            <Reveal variant="scale" delay={240}>
            <BorderGlow borderRadius={24} colors={['#fbbf24', '#f59e0b', '#fb923c']} backgroundColor={darkMode ? '#0a0f1d' : '#ffffff'}>
              <div className="p-4 sm:p-6 space-y-4 relative group transition h-full">
                <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Secured Document Category Controls</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Strict 5-category document management (RERA certificate, floor plans, masterplan, price list, bank approvals) ensures complete project data accuracy, role-based security, and data privacy.
                </p>
              </div>
            </BorderGlow>
            </Reveal>

            <Reveal variant="scale" delay={320} className="md:col-span-2">
            <BorderGlow
              borderRadius={24}
              colors={['#f472b6', '#e11d48', '#fb7185']}
              backgroundColor={darkMode ? '#0a0f1d' : '#ffffff'}
              className="h-full"
            >
              <div className="p-4 sm:p-6 space-y-4 relative group transition h-full">
                <div className="w-10 h-10 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center font-bold">
                  <Building2 className="w-5 h-5" />
                </div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Scalable Multi-Tower & Project Management</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Whether launching a single luxury residential tower or managing 10+ multi-phase townships, PropOS centralizes your entire developer sales operation in one unified command workspace without increasing administrative overhead.
                </p>
              </div>
            </BorderGlow>
            </Reveal>
          </div>

          {/* Comparison Table & Mobile Cards */}
          <Reveal variant="up" delay={80} className="pt-8 space-y-6 scroll-mt-24">
            <div id="capabilities" className="text-center space-y-2 max-w-2xl mx-auto scroll-mt-24">
              <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                PropOS vs. Traditional Real Estate Sales Operations
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                A straightforward look at how automated digital workflows compare to traditional manual follow-ups.
              </p>
            </div>

            {/* Mobile Stacked Comparison Cards */}
            <div className="md:hidden space-y-3">
              {[
                {
                  feature: 'Off-Hours Inquiries',
                  manual: 'Calls/messages after 8 PM wait until next day (many leads go cold)',
                  propos: '24×7 Virtual Executive responds instantly via phone & chat',
                },
                {
                  feature: 'Brochure & Floorplan Queries',
                  manual: 'Sales reps manually search through files for unit dimensions & pricing',
                  propos: 'Instant answers retrieved directly from official project PDFs',
                },
                {
                  feature: 'Buyer Qualification',
                  manual: 'Sales team spends time calling unvetted buyers with unknown budgets',
                  propos: 'Automatic Hot/Warm priority scoring based on buyer budget & readiness',
                },
                {
                  feature: 'Site Visit Scheduling',
                  manual: 'Multiple phone calls back & forth to coordinate sales escort times',
                  propos: "Buyer books directly into assigned sales executive's calendar",
                },
                {
                  feature: 'Multi-Project Management',
                  manual: 'Disjointed spreadsheets and lost buyer conversation histories',
                  propos: 'Single developer dashboard with complete visibility across all towers',
                },
              ].map((row) => (
                <div
                  key={row.feature}
                  className="rounded-2xl bg-white dark:bg-[#0a0f1d] border border-slate-200 dark:border-slate-800 p-4 space-y-2.5 shadow-sm text-left"
                >
                  <div className="font-extrabold text-sm text-slate-900 dark:text-white">{row.feature}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-bold text-rose-600 dark:text-rose-400 block text-[10px] uppercase tracking-wider mb-0.5">
                      Traditional Manual Process
                    </span>
                    {row.manual}
                  </div>
                  <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <span className="font-bold block text-[10px] uppercase tracking-wider mb-1">
                      PropOS Automated System
                    </span>
                    <div className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{row.propos}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Tablet & Desktop Comparison Table */}
            <div className="hidden md:block rounded-3xl bg-white dark:bg-[#0a0f1d] border border-slate-200 dark:border-slate-800 shadow-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-100/80 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white font-extrabold">
                      <th className="p-4">Operational Feature</th>
                      <th className="p-4 text-rose-600 dark:text-rose-400">Traditional Manual Process</th>
                      <th className="p-4 text-emerald-600 dark:text-emerald-400">PropOS Automated System</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60 text-slate-700 dark:text-slate-300">
                    <tr>
                      <td className="p-4 font-bold text-slate-900 dark:text-white">Off-Hours Inquiries</td>
                      <td className="p-4 text-slate-500 dark:text-slate-400">Calls/messages after 8 PM wait until next day (many leads go cold)</td>
                      <td className="p-4 font-semibold text-emerald-600 dark:text-emerald-400">
                        <div className="flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>24×7 Virtual Executive responds instantly via phone & chat</span>
                        </div>
                      </td>
                    </tr>
                    <tr>
                      <td className="p-4 font-bold text-slate-900 dark:text-white">Brochure & Floorplan Queries</td>
                      <td className="p-4 text-slate-500 dark:text-slate-400">Sales reps manually search through files for unit dimensions & pricing</td>
                      <td className="p-4 font-semibold text-emerald-600 dark:text-emerald-400">
                        <div className="flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>Instant answers retrieved directly from official project PDFs</span>
                        </div>
                      </td>
                    </tr>
                    <tr>
                      <td className="p-4 font-bold text-slate-900 dark:text-white">Buyer Qualification</td>
                      <td className="p-4 text-slate-500 dark:text-slate-400">Sales team spends time calling unvetted buyers with unknown budgets</td>
                      <td className="p-4 font-semibold text-emerald-600 dark:text-emerald-400">
                        <div className="flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>Automatic Hot/Warm priority scoring based on buyer budget & readiness</span>
                        </div>
                      </td>
                    </tr>
                    <tr>
                      <td className="p-4 font-bold text-slate-900 dark:text-white">Site Visit Scheduling</td>
                      <td className="p-4 text-slate-500 dark:text-slate-400">Multiple phone calls back & forth to coordinate sales escort times</td>
                      <td className="p-4 font-semibold text-emerald-600 dark:text-emerald-400">
                        <div className="flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>Buyer books directly into assigned sales executive&apos;s calendar</span>
                        </div>
                      </td>
                    </tr>
                    <tr>
                      <td className="p-4 font-bold text-slate-900 dark:text-white">Multi-Project Management</td>
                      <td className="p-4 text-slate-500 dark:text-slate-400">Disjointed spreadsheets and lost buyer conversation histories</td>
                      <td className="p-4 font-semibold text-emerald-600 dark:text-emerald-400">
                        <div className="flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>Single developer dashboard with complete visibility across all towers</span>
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </Reveal>

        </div>
      </section>

      {/* Builder Pricing Section */}
      <section id="pricing" className="py-16 sm:py-24 px-4 sm:px-6 bg-slate-100/50 dark:bg-[#070b14] border-t border-slate-200 dark:border-slate-800/80 overflow-x-hidden">
        <div className="max-w-6xl mx-auto space-y-10 sm:space-y-12 text-center">
          <Reveal variant="up" className="space-y-4">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 text-xs font-bold text-blue-600 dark:text-blue-400 shadow-sm">
              <Sparkles className="w-3.5 h-3.5 text-blue-500 dark:text-blue-400" />
              <span>{t('subheading_pricing', 'Predictable Developer SaaS Tiers')}</span>
            </div>
            <h2 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 dark:text-white">
              {t('heading_pricing', 'Choose Your Builder Growth Plan')}
            </h2>

            {/* Location & Billing Cycle Bar (100% synced with Checkout & Workspace) */}
            <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
                <Globe className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                <select
                  aria-label="Select billing country"
                  value={billingCountry}
                  onChange={(e) => {
                    const next = e.target.value as CountryCode;
                    setBillingCountry(next);
                    persistBillingCountry(next);
                  }}
                  className="bg-transparent text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none cursor-pointer"
                >
                  {COUNTRY_PRICING_OPTIONS.map((c) => (
                    <option key={c.code} value={c.code} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                      {c.flag} {c.name} ({c.currency})
                    </option>
                  ))}
                </select>
              </div>

              <div className="inline-flex items-center p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs text-xs font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setBillingCycle('monthly');
                    persistBillingCycle('monthly');
                  }}
                  className={`px-4 py-2 rounded-lg transition cursor-pointer ${
                    billingCycle === 'monthly'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBillingCycle('annually');
                    persistBillingCycle('annually');
                  }}
                  className={`px-4 py-2 rounded-lg transition cursor-pointer flex items-center gap-2 ${
                    billingCycle === 'annually'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <span>Annual</span>
                  <span className={`px-2 py-0.5 rounded text-[9px] font-extrabold ${
                    billingCycle === 'annually'
                      ? 'bg-emerald-400/20 text-emerald-100'
                      : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                  }`}>
                    -20%
                  </span>
                </button>
              </div>
            </div>
          </Reveal>

          {(() => {
            const starterQuote = computeOrderTotals(billingCountry, 'starter', billingCycle);
            const growthQuote = computeOrderTotals(billingCountry, 'growth', billingCycle);
            const enterpriseQuote = computeOrderTotals(billingCountry, 'enterprise', billingCycle);

            return (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 text-left items-stretch">

                {/* Starter Plan */}
                <Reveal variant="up" delay={0}>
                <BorderGlow borderRadius={24} colors={['#94a3b8', '#64748b', '#38bdf8']} backgroundColor={darkMode ? '#0a0f1d' : '#ffffff'} className="h-full">
                  <div className="p-6 lg:p-8 space-y-6 flex flex-col justify-between h-full">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                          {t('plan_starter', PLAN_CATALOG.starter.name)}
                        </span>
                      </div>
                      <div className="space-y-1">
                        <h3 className="text-3xl lg:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight notranslate" translate="no">
                          {formatCountryAmount(billingCountry, starterQuote.monthlyEquivalent)}{' '}
                          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">/ month</span>
                        </h3>
                        <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          {billingCycle === 'annually'
                            ? `${formatCountryAmount(billingCountry, starterQuote.baseAmount)} billed yearly`
                            : 'Billed monthly'}{' '}
                          • Total w/ {starterQuote.profile.taxLabel}: {formatCountryAmount(billingCountry, starterQuote.totalAmount)}
                        </p>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        {PLAN_CATALOG.starter.shortDesc}
                      </p>
                      <div className="h-px bg-slate-200 dark:bg-slate-800 my-4" />
                      <ul className="space-y-3 text-xs text-slate-700 dark:text-slate-300">
                        {PLAN_CATALOG.starter.features.map((feat) => (
                          <li key={feat} className="flex items-center gap-2">
                            <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" /> <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <button
                      onClick={() => handlePlanSelect('starter')}
                      className="w-full py-3 rounded-xl bg-slate-100 dark:bg-slate-800/90 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700/60 font-semibold text-xs sm:text-sm transition cursor-pointer"
                    >
                      Choose Starter ({formatCountryAmount(billingCountry, starterQuote.totalAmount)})
                    </button>
                  </div>
                </BorderGlow>
                </Reveal>

                {/* Growth Plan (Highlighted) */}
                <Reveal variant="up" delay={80}>
                <BorderGlow
                  borderRadius={24}
                  colors={['#3b82f6', '#8b5cf6', '#60a5fa']}
                  backgroundColor={darkMode ? '#0b1328' : '#ffffff'}
                  glowRadius={50}
                  glowIntensity={1.2}
                  className="h-full"
                >
                  <div className="p-6 lg:p-8 space-y-6 flex flex-col justify-between h-full">
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                          {t('plan_growth', PLAN_CATALOG.growth.name)}
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-600 dark:text-blue-400 text-[10px] font-extrabold uppercase tracking-wider">
                          <Sparkles className="w-3 h-3 text-blue-500 dark:text-blue-400" /> Most Popular
                        </span>
                      </div>
                      <div className="space-y-1">
                        <h3 className="text-3xl lg:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight notranslate" translate="no">
                          {formatCountryAmount(billingCountry, growthQuote.monthlyEquivalent)}{' '}
                          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">/ month</span>
                        </h3>
                        <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          {billingCycle === 'annually'
                            ? `${formatCountryAmount(billingCountry, growthQuote.baseAmount)} billed yearly`
                            : 'Billed monthly'}{' '}
                          • Total w/ {growthQuote.profile.taxLabel}: {formatCountryAmount(billingCountry, growthQuote.totalAmount)}
                        </p>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {PLAN_CATALOG.growth.shortDesc}
                      </p>
                      <div className="h-px bg-slate-200 dark:bg-slate-800 my-4" />
                      <ul className="space-y-3 text-xs text-slate-800 dark:text-white">
                        {PLAN_CATALOG.growth.features.map((feat, idx) => (
                          <li key={feat} className="flex items-center gap-2">
                            <CheckCircle className="w-4 h-4 text-emerald-500 dark:text-emerald-400 shrink-0" />
                            <span className={idx < 3 ? 'font-semibold' : ''}>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <button
                      onClick={() => handlePlanSelect('growth')}
                      className="w-full py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs sm:text-sm border border-blue-400/20 shadow-md shadow-blue-950/40 transition cursor-pointer"
                    >
                      Start Growth ({formatCountryAmount(billingCountry, growthQuote.totalAmount)})
                    </button>
                  </div>
                </BorderGlow>
                </Reveal>

                {/* Enterprise Tier */}
                <Reveal variant="up" delay={160}>
                <BorderGlow borderRadius={24} colors={['#c084fc', '#f472b6', '#38bdf8']} backgroundColor={darkMode ? '#0a0f1d' : '#ffffff'} className="h-full">
                  <div className="p-6 lg:p-8 space-y-6 flex flex-col justify-between h-full">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                          {t('plan_enterprise', PLAN_CATALOG.enterprise.name)}
                        </span>
                      </div>
                      <div className="space-y-1">
                        <h3 className="text-3xl lg:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight notranslate" translate="no">
                          {formatCountryAmount(billingCountry, enterpriseQuote.monthlyEquivalent)}{' '}
                          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">/ month</span>
                        </h3>
                        <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          {billingCycle === 'annually'
                            ? `${formatCountryAmount(billingCountry, enterpriseQuote.baseAmount)} billed yearly`
                            : 'Billed monthly'}{' '}
                          • Total w/ {enterpriseQuote.profile.taxLabel}: {formatCountryAmount(billingCountry, enterpriseQuote.totalAmount)}
                        </p>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        {PLAN_CATALOG.enterprise.shortDesc}
                      </p>
                      <div className="h-px bg-slate-200 dark:bg-slate-800 my-4" />
                      <ul className="space-y-3 text-xs text-slate-700 dark:text-slate-300">
                        {PLAN_CATALOG.enterprise.features.map((feat) => (
                          <li key={feat} className="flex items-center gap-2">
                            <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" /> <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <button
                      onClick={() => handlePlanSelect('enterprise')}
                      className="w-full py-3 rounded-xl bg-slate-100 dark:bg-slate-800/90 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700/60 font-semibold text-xs sm:text-sm transition cursor-pointer"
                    >
                      Choose Enterprise ({formatCountryAmount(billingCountry, enterpriseQuote.totalAmount)})
                    </button>
                  </div>
                </BorderGlow>
                </Reveal>

              </div>
            );
          })()}
        </div>
      </section>

      {/* Contact Us Section */}
      <section id="contact" className="py-16 sm:py-24 px-4 sm:px-6 bg-slate-100/50 dark:bg-[#070b16] border-t border-slate-200 dark:border-slate-800/80 transition-colors overflow-x-hidden">
        <div className="max-w-7xl mx-auto space-y-8 sm:space-y-12">

          <Reveal variant="up" className="text-center space-y-4 max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 text-xs font-bold text-blue-600 dark:text-blue-400 shadow-sm">
              <Sparkles className="w-3.5 h-3.5 text-blue-500 dark:text-blue-400" />
              <span>{t('nav_contact', 'Get In Touch')}</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {t('contact_title', 'Talk to Our Enterprise Real Estate AI Team')}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {t(
                'contact_sub',
                'Have questions about multi-tenant deployments, custom CRM integrations, or AI voice executive training? Our team is available 24×7.'
              )}
            </p>
          </Reveal>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">

            {/* Left Column: Direct Info */}
            <Reveal variant="right" delay={80} className="lg:col-span-5 flex flex-col min-w-0">
              <BorderGlow
                borderRadius={24}
                colors={['#38bdf8', '#818cf8', '#c084fc']}
                backgroundColor={darkMode ? '#0a0f1d' : '#ffffff'}
                className="h-full"
              >
                <div className="p-6 sm:p-8 flex flex-col justify-between h-full space-y-6">
                  <div className="space-y-6">
                    <div className="space-y-2">
                      <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                        <Building2 className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" /> PropOS Headquarters
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        Powering real estate developer sales teams across India, UAE, and Southeast Asia.
                      </p>
                    </div>

                    <div className="space-y-5 text-xs">
                      <div className="flex items-start gap-3.5">
                        <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/40 shrink-0">
                          <Mail className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-bold text-slate-900 dark:text-white">Direct Email Inquiries</h4>
                          <a href="mailto:sales@propsales.ai" className="text-blue-600 dark:text-blue-400 hover:underline font-semibold mt-0.5 block break-all">
                            sales@propos.ai
                          </a>
                          <p className="text-[10px] text-slate-400">Guaranteed response within 2 hours</p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3.5">
                        <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900/40 shrink-0">
                          <Phone className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-bold text-slate-900 dark:text-white">Developer Hotline</h4>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5 text-slate-700 dark:text-slate-200 font-semibold">
                            <a href="tel:+917622817924" className="hover:text-blue-500 transition">+91 7622817924</a>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-start gap-3.5">
                        <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-900/40 shrink-0">
                          <Clock className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-bold text-slate-900 dark:text-white">Support Operating Hours</h4>
                          <p className="text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                            24×7 AI Virtual Agent Online • Mon-Sat 9:00 AM - 8:00 PM IST Enterprise Staff
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-xs mt-auto">
                    <span className="font-semibold text-slate-700 dark:text-slate-300 text-center sm:text-left">Need immediate AI demo?</span>
                    <button
                      onClick={handleOpenBuyerWidget}
                      className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-[11px] shadow-sm text-center cursor-pointer"
                    >
                      Test Live AI Buyer Assistant
                    </button>
                  </div>
                </div>
              </BorderGlow>
            </Reveal>

            {/* Right Column: Contact Form */}
            <Reveal variant="left" delay={160} className="lg:col-span-7 flex flex-col min-w-0">
              <BorderGlow
                borderRadius={24}
                colors={['#3b82f6', '#8b5cf6', '#38bdf8']}
                backgroundColor={darkMode ? '#0a0f1d' : '#ffffff'}
                className="h-full"
              >
                <div className="p-6 sm:p-8 flex flex-col justify-between h-full space-y-6">
                  <div className="space-y-1">
                    <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                      <MessageSquare className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" /> Send Us a Message
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Fill out your details and our team will get back to you immediately.
                    </p>
                  </div>

                  {contactSubmitted ? (
                    <div className="p-6 sm:p-8 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-3">
                      <div className="w-12 h-12 rounded-full bg-emerald-500 text-white flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/30">
                        <CheckCircle className="w-6 h-6" />
                      </div>
                      <h4 className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400">Message Received!</h4>
                      <p className="text-xs text-slate-600 dark:text-slate-300 max-w-md mx-auto">
                        Thank you for contacting PropOS. An Enterprise Solutions Architect will reach out to{' '}
                        <strong>{contactForm.email || 'your email'}</strong> shortly.
                      </p>
                    </div>
                  ) : (
                    <form onSubmit={handleContactSubmit} className="space-y-4">
                      {contactValidationError && (
                        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-semibold">
                          {contactValidationError}
                        </div>
                      )}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                            Full Name *
                          </label>
                          <input
                            type="text"
                            required
                            value={contactForm.name}
                            onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                            placeholder="e.g. Rajesh Sharma"
                            className="mt-1 w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-base sm:text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                            Work Email *
                          </label>
                          <input
                            type="email"
                            required
                            value={contactForm.email}
                            onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                            placeholder="rajesh@developergroup.com"
                            className="mt-1 w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-base sm:text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                            Phone Number *
                          </label>
                          <input
                            type="tel"
                            inputMode="numeric"
                            maxLength={10}
                            required
                            value={contactForm.phone}
                            onKeyDown={blockNonPhoneKeyDown}
                            onChange={(e) => {
                              setContactValidationError(null);
                              setContactForm({ ...contactForm, phone: sanitizePhoneInput(e.target.value) });
                            }}
                            placeholder="9876543210"
                            className="mt-1 w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-base sm:text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                            Developer / Company Name
                          </label>
                          <input
                            type="text"
                            value={contactForm.company}
                            onChange={(e) => setContactForm({ ...contactForm, company: e.target.value })}
                            placeholder="e.g. Apex Realty Developers"
                            className="mt-1 w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-base sm:text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                          Active Real Estate Project Scale
                        </label>
                        <select
                          value={contactForm.projectScale}
                          onChange={(e) => setContactForm({ ...contactForm, projectScale: e.target.value })}
                          className="mt-1 w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-base sm:text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                        >
                          <option value="1-2 Projects">1-2 Active Projects</option>
                          <option value="3-5 Projects">3-5 Multi-Phase Projects</option>
                          <option value="Pan-National Enterprise">Pan-National Enterprise Group (5+ Projects)</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                          How can we help? *
                        </label>
                        <textarea
                          required
                          rows={4}
                          value={contactForm.message}
                          onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                          placeholder="Tell us about your project sales volume, CRM integration needs, or custom AI requirements..."
                          className="mt-1 w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-base sm:text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500 resize-none"
                        />
                      </div>

                      <button
                        type="submit"
                        className="w-full py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs sm:text-sm transition border border-blue-400/20 shadow-md shadow-blue-950/30 flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Send className="w-4 h-4" /> Send Inquiry to Sales Team
                      </button>
                    </form>
                  )}
                </div>
              </BorderGlow>
            </Reveal>

          </div>
        </div>
      </section>

      {/* Global SaaS Footer */}
      <Footer onOpenLegalModal={onOpenLegalModal} cookieConsent={cookieConsent} />

      {/* Auth Modal */}
      <AuthModal
        isOpen={authModal}
        onClose={() => setAuthModal(false)}
        onEnterApp={onEnterApp}
        initialMode={authMode}
      />

      {/* GeoIP Auto-Detected Language Toast */}
      {showAutoDetectToast && detectedCountry && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 z-50 animate-in slide-in-from-bottom-5 sm:max-w-sm p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl flex items-start gap-3 text-left">
          <div className="text-2xl shrink-0 leading-none pt-0.5">{detectedCountry.flag}</div>
          <div className="space-y-1 text-xs text-slate-700 dark:text-slate-200 flex-1">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-slate-900 dark:text-white flex items-center gap-1">
                <Globe className="w-3.5 h-3.5 text-blue-500" /> Region Auto-Detected
              </span>
              <button
                onClick={dismissAutoDetectToast}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
              Welcome from <strong>{detectedCountry.name}</strong>! UI language has been automatically set to{' '}
              <strong>{activeLanguageObj.nativeName} ({activeLanguageObj.name})</strong>.
            </p>
            <div className="pt-1.5 flex items-center gap-2">
              <button
                onClick={dismissAutoDetectToast}
                className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-[10px] shadow-xs cursor-pointer"
              >
                Accept Region
              </button>
              <button
                onClick={() => {
                  dismissAutoDetectToast();
                  setLangDropdownOpen(true);
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-[10px] cursor-pointer"
              >
                Change Language
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
