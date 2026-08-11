import React, { useState } from 'react';
import {
  Sparkles,
  Building2,
  CalendarCheck,
  ArrowRight,
  CheckCircle2,
  Bot,
  Sun,
  Moon,
  Flame,
  FileText,
  Mail,
  Phone,
  Clock,
  Send,
  MessageSquare,
  Menu
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Footer } from '../layout/Footer';
import { LegalModalType } from '../legal/LegalModals';
import { AuthModal } from '../auth/AuthModal';

export const SaaSMarketingLanding: React.FC<{
  onEnterApp: (role: 'builder_admin' | 'super_admin' | 'sales_exec' | 'buyer') => void;
  onOpenLegalModal: (type: LegalModalType) => void;
  cookieConsent: 'accepted' | 'declined' | null;
}> = ({ onEnterApp, onOpenLegalModal, cookieConsent }) => {
  const { darkMode, toggleDarkMode, openPaymentModal } = useApp();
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

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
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

  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthModal(false);
    onEnterApp(selectedRole);
  };

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans selection:bg-blue-600 selection:text-white transition-colors duration-300">
      
      {/* Top Header Navigation */}
      <header className="sticky top-0 z-40 bg-white/90 dark:bg-slate-950/90 backdrop-blur-xl border-b border-slate-200 dark:border-slate-800/80 px-4 sm:px-6 py-4 transition-colors">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          
          {/* Logo */}
          <div className="flex items-center gap-3 cursor-pointer">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-sky-400 flex items-center justify-center shadow-lg shadow-blue-500/20 text-white">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-lg text-slate-900 dark:text-white tracking-tight">PropSales</span>
                <span className="px-1.5 py-0.5 rounded text-[10px] font-extrabold bg-blue-500/10 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-500/30">AI OS</span>
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">For Real Estate Developers</p>
            </div>
          </div>

          {/* Header Navigation Items */}
          <nav className="hidden md:flex items-center gap-8 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <a href="#features" className="hover:text-slate-900 dark:hover:text-white transition">Features</a>
            <a href="#capabilities" className="hover:text-slate-900 dark:hover:text-white transition">Capabilities</a>
            <a href="#roi" className="hover:text-slate-900 dark:hover:text-white transition">AI OS Command</a>
            <a href="#solutions" className="hover:text-slate-900 dark:hover:text-white transition">Solutions</a>
            <a href="#pricing" className="hover:text-slate-900 dark:hover:text-white transition">Pricing</a>
            <a href="#contact" className="hover:text-slate-900 dark:hover:text-white transition">Contact</a>
          </nav>

          {/* Right Header Controls */}
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={toggleDarkMode}
              title={`Switch to ${darkMode ? 'Light' : 'Dark'} Mode`}
              className="p-2 sm:p-2.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-200 dark:hover:bg-slate-800 text-amber-500 dark:text-amber-400 transition flex items-center justify-center shadow-xs"
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
            </button>

            <button
              onClick={() => { setAuthMode('login'); setAuthModal(true); }}
              className="hidden sm:inline-block px-4 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition"
            >
              Builder Login
            </button>
            
            <button
              onClick={() => { setAuthMode('signup'); setAuthModal(true); }}
              className="px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-500 hover:from-blue-500 hover:to-indigo-500 text-white font-extrabold text-xs transition shadow-xl shadow-blue-600/25 flex items-center gap-1.5"
            >
              Sign Up <ArrowRight className="w-3.5 h-3.5" />
            </button>

            {/* Mobile Hamburger Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>

        </div>

        {/* Mobile Header Nav Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden pt-4 pb-2 space-y-3 border-t border-slate-200 dark:border-slate-800 mt-3 animate-in slide-in-from-top-2">
            <nav className="flex flex-col space-y-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
              <a href="#features" onClick={() => setMobileMenuOpen(false)} className="px-3 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-900">Features</a>
              <a href="#capabilities" onClick={() => setMobileMenuOpen(false)} className="px-3 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-900">Capabilities</a>
              <a href="#roi" onClick={() => setMobileMenuOpen(false)} className="px-3 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-900">AI OS Command</a>
              <a href="#pricing" onClick={() => setMobileMenuOpen(false)} className="px-3 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-900">Pricing</a>
              <a href="#contact" onClick={() => setMobileMenuOpen(false)} className="px-3 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-900">Contact</a>
            </nav>
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex gap-2">
              <button
                onClick={() => { setMobileMenuOpen(false); setAuthMode('login'); setAuthModal(true); }}
                className="flex-1 py-2 rounded-xl bg-slate-200 dark:bg-slate-850 text-xs font-bold text-slate-800 dark:text-slate-200"
              >
                Builder Login
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-16 pb-20 px-6">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-gradient-to-tr from-blue-600/20 via-indigo-600/10 to-transparent blur-3xl pointer-events-none rounded-full"></div>

        <div className="max-w-7xl mx-auto space-y-10 relative z-10 text-center">
          
          {/* Top Pill Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 text-xs font-bold text-blue-600 dark:text-blue-400 shadow-sm mx-auto">
            <Sparkles className="w-3.5 h-3.5 text-blue-500 dark:text-blue-400" />
            <span>24×7 Digital Sales Executive Operating System</span>
          </div>

          {/* Headline (Strictly 2 lines maximum) */}
          <h1 className="text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.15] max-w-5xl mx-auto">
            <span>An AI Sales Operating System for</span>
            <br />
            <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-sky-500 dark:from-blue-400 dark:via-sky-300 dark:to-indigo-400 bg-clip-text text-transparent">Real Estate Developers.</span>
          </h1>

          {/* Subtitle */}
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl mx-auto font-normal leading-relaxed">
            Answer buyer queries instantly from project PDF brochures, score hot buyer leads automatically, engage with 24×7 AI voice calls, and schedule site visits around the clock.
          </p>

          {/* Hero Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <button
              onClick={() => { setAuthMode('signup'); setAuthModal(true); }}
              className="px-7 py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-extrabold text-xs transition shadow-2xl shadow-blue-500/30 flex items-center gap-2"
            >
              Start 14-Day Builder Trial <ArrowRight className="w-4 h-4" />
            </button>
            
            <button
              onClick={() => onEnterApp('buyer')}
              className="px-7 py-3.5 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-850 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-800 font-bold text-xs transition flex items-center gap-2 shadow-sm"
            >
              <Bot className="w-4 h-4 text-amber-500" /> Experience Buyer AI Widget
            </button>
          </div>

          {/* Interactive AI OS Command Section (Matching Screenshot Exactly) */}
          <div id="roi" className="relative pt-8 max-w-5xl mx-auto text-left">
            {/* Main Showcase Container */}
            <div className="rounded-3xl bg-white dark:bg-[#0a0f1d] border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-6">
              
              {/* Showcase Header Controls */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800/80">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-rose-500/80"></span>
                    <span className="w-3 h-3 rounded-full bg-amber-500/80"></span>
                    <span className="w-3 h-3 rounded-full bg-emerald-500/80"></span>
                  </div>
                  <span className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5 pl-2">
                    <Building2 className="w-4 h-4 text-blue-600 dark:text-blue-400" /> Prestige Grand Pinnacle's AI OS Command
                  </span>
                </div>

                {/* Pill Navigation Tabs */}
                <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-[#060a14] border border-slate-200 dark:border-slate-800 text-xs">
                  <button
                    onClick={() => setActiveTab('leads')}
                    className={`px-3 py-1.5 rounded-lg font-bold transition ${
                      activeTab === 'leads' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    AI Lead Stream
                  </button>
                  <button
                    onClick={() => setActiveTab('brochure')}
                    className={`px-3 py-1.5 rounded-lg font-bold transition ${
                      activeTab === 'brochure' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    Brochure RAG Index
                  </button>
                  <button
                    onClick={() => setActiveTab('voice')}
                    className={`px-3 py-1.5 rounded-lg font-bold transition ${
                      activeTab === 'voice' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    24×7 Voice AI
                  </button>
                  <button
                    onClick={() => setActiveTab('booking')}
                    className={`px-3 py-1.5 rounded-lg font-bold transition ${
                      activeTab === 'booking' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    Site Visit Engine
                  </button>
                </div>
              </div>

              {/* Dynamic OS Content Stream */}
              {activeTab === 'leads' && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0e1628] border border-slate-200 dark:border-slate-800/80 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-extrabold text-slate-900 dark:text-white">Ananya Gupta</span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/20">🔥 HOT</span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">Looking for 3 BHK in Tower A with pool view. Budget: ₹1.20Cr - ₹1.50Cr.</p>
                    <div className="pt-2 text-[11px] font-semibold text-blue-600 dark:text-blue-400 flex items-center justify-between">
                      <span>Score: 94/100</span>
                      <span>Assigned: Rohan Sharma</span>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0e1628] border border-slate-200 dark:border-slate-800/80 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-extrabold text-slate-900 dark:text-white">Rajesh Kumar Mehta</span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-500/20">🟠 WARM</span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">Interested in 2 BHK rental yield investment. Budget: ₹80L - ₹95L.</p>
                    <div className="pt-2 text-[11px] font-semibold text-blue-600 dark:text-blue-400 flex items-center justify-between">
                      <span>Score: 78/100</span>
                      <span>Assigned: Rohan Sharma</span>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0e1628] border border-slate-200 dark:border-slate-800/80 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-extrabold text-slate-900 dark:text-white">Priya Sundaram</span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/20">🔥 HOT</span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">4 BHK Sky Duplex enquiry. Wants HDFC bank loan assistance.</p>
                    <div className="pt-2 text-[11px] font-semibold text-blue-600 dark:text-blue-400 flex items-center justify-between">
                      <span>Score: 96/100</span>
                      <span>Assigned: Vikram Singh</span>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'brochure' && (
                <div className="p-6 rounded-2xl bg-slate-50 dark:bg-[#0e1628] border border-slate-200 dark:border-slate-800 space-y-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                      <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400" /> Active RAG Document Embeddings (4 PDF Brochures Indexed)
                    </span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold">100% Vectorized</span>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-white dark:bg-[#070b14] border border-slate-200 dark:border-slate-800 font-bold text-slate-800 dark:text-slate-200">Prestige_Masterplan.pdf</div>
                    <div className="p-3 rounded-xl bg-white dark:bg-[#070b14] border border-slate-200 dark:border-slate-800 font-bold text-slate-800 dark:text-slate-200">Tower_A_Floorplans.pdf</div>
                    <div className="p-3 rounded-xl bg-white dark:bg-[#070b14] border border-slate-200 dark:border-slate-800 font-bold text-slate-800 dark:text-slate-200">Price_Slabs_2026.pdf</div>
                    <div className="p-3 rounded-xl bg-white dark:bg-[#070b14] border border-slate-200 dark:border-slate-800 font-bold text-slate-800 dark:text-slate-200">RERA_Approval_Cert.pdf</div>
                  </div>
                </div>
              )}

              {activeTab === 'voice' && (
                <div className="p-6 rounded-2xl bg-slate-50 dark:bg-[#0e1628] border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <div className="space-y-1">
                    <span className="text-xs font-bold text-amber-500 dark:text-amber-400">24×7 Voice Sales Executive Active</span>
                    <p className="text-sm font-extrabold text-slate-900 dark:text-white">Active Call with Buyer: "Is bank loan approval available from SBI?"</p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">AI Response: "Yes, Prestige Grand Pinnacle is pre-approved by SBI, HDFC, and ICICI Bank with 80% LTV."</p>
                  </div>
                  <div className="flex items-center gap-1 h-8 px-4">
                    <span className="w-1.5 bg-blue-500 rounded-full animate-wave-1"></span>
                    <span className="w-1.5 bg-blue-500 rounded-full animate-wave-2"></span>
                    <span className="w-1.5 bg-blue-500 rounded-full animate-wave-3"></span>
                    <span className="w-1.5 bg-blue-500 rounded-full animate-wave-4"></span>
                    <span className="w-1.5 bg-blue-500 rounded-full animate-wave-5"></span>
                  </div>
                </div>
              )}

              {activeTab === 'booking' && (
                <div className="p-6 rounded-2xl bg-slate-50 dark:bg-[#0e1628] border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-extrabold text-slate-900 dark:text-white">Automated Site Visit Escort Calendar</span>
                    <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">2 Confirmed Visits Today</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-700 dark:text-slate-300">
                    <div className="p-3 rounded-xl bg-white dark:bg-[#070b14] border border-slate-200 dark:border-slate-800">
                      <strong className="text-slate-900 dark:text-white">Ananya Gupta</strong> • Aug 3rd @ 3:00 PM • Escort: Rohan Sharma
                    </div>
                    <div className="p-3 rounded-xl bg-white dark:bg-[#070b14] border border-slate-200 dark:border-slate-800">
                      <strong className="text-slate-900 dark:text-white">Priya Sundaram</strong> • Aug 4th @ 11:30 AM • Escort: Vikram Singh
                    </div>
                  </div>
                </div>
              )}

            </div>
          </div>

        </div>
      </section>

      {/* Key Developer Impact & ROI Metrics Section (Clean 4 Cards Only, NO divider lines) */}
      <section className="py-8 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-left">
            <div className="p-5 rounded-2xl bg-white dark:bg-[#0a0f1d] border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
              <div className="text-3xl font-extrabold text-blue-600 dark:text-blue-400">3.4×</div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">Faster Lead Response</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Instant PDF brochure RAG vector search answers buyer queries in seconds.</p>
            </div>

            <div className="p-5 rounded-2xl bg-white dark:bg-[#0a0f1d] border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
              <div className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">92%</div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">Hot Lead Qualification</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Automatic buyer intent scoring (1-100) routes high-value prospects instantly.</p>
            </div>

            <div className="p-5 rounded-2xl bg-white dark:bg-[#0a0f1d] border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
              <div className="text-3xl font-extrabold text-indigo-600 dark:text-indigo-400">24×7</div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">Voice AI Availability</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Simultaneous Voice AI agents handle late-night buyer calls & FAQs.</p>
            </div>

            <div className="p-5 rounded-2xl bg-white dark:bg-[#0a0f1d] border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
              <div className="text-3xl font-extrabold text-amber-500 dark:text-amber-400">100%</div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">Site Visit Automation</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Direct integration into sales exec calendars for site visit escorts.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Trusted Builders Banner (NO divider lines) */}
      <section className="py-8 text-center space-y-4">
        <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">
          Powering Sales for Leading Residential Developers
        </p>
        <div className="flex flex-wrap items-center justify-center gap-10 opacity-75 text-slate-700 dark:text-slate-400 font-bold text-sm">
          <span>DLF Urban Developers</span>
          <span>Prestige Group</span>
          <span>Sobha Developers</span>
          <span>Brigade Group</span>
          <span>Godrej Properties</span>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-24 px-6 bg-slate-100/50 dark:bg-[#070b14] border-t border-slate-200 dark:border-slate-800/80">
        <div className="max-w-6xl mx-auto space-y-12 text-center">
          <div className="space-y-3">
            <span className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">Predictable Developer SaaS Tiers</span>
            <h2 className="text-3xl sm:text-5xl font-extrabold text-slate-900 dark:text-white">Choose Your Builder Growth Plan</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
            {/* Starter */}
            <div className="p-8 rounded-3xl bg-white dark:bg-[#0a0f1d] border border-slate-200 dark:border-slate-800 space-y-6 flex flex-col justify-between shadow-sm">
              <div className="space-y-4">
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">Starter Plan</span>
                <h3 className="text-3xl font-extrabold text-slate-900 dark:text-white">₹24,999 <span className="text-xs font-normal text-slate-500 dark:text-slate-400">/ month</span></h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Ideal for single luxury residential towers.</p>
                <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300 pt-2">
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400" /> 1 Active Project</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400" /> Up to 1,000 AI Conversations/mo</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400" /> RAG Brochure PDF Indexer</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400" /> Site Visit Booking Workflow</li>
                </ul>
              </div>
              <button
                onClick={() => openPaymentModal('starter')}
                className="w-full py-3 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white font-bold text-xs shadow-md transition"
              >
                Choose Starter Plan & Pay
              </button>
            </div>

            {/* Growth */}
            <div className="p-8 rounded-3xl bg-white dark:bg-[#0b1328] border-2 border-blue-500 shadow-2xl shadow-blue-500/20 space-y-6 flex flex-col justify-between relative">
              <span className="absolute -top-3 right-6 px-3 py-1 rounded-full bg-blue-600 text-white text-[10px] font-bold uppercase tracking-wider">Most Popular</span>
              <div className="space-y-4">
                <span className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase">Growth Plan</span>
                <h3 className="text-3xl font-extrabold text-slate-900 dark:text-white">₹49,999 <span className="text-xs font-normal text-slate-500 dark:text-slate-400">/ month</span></h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">Perfect for multi-phase townships & developers.</p>
                <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-200 pt-2">
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400" /> 5 Active Projects</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400" /> Up to 5,000 AI Conversations/mo</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400" /> 24×7 Voice AI Agent</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400" /> AI Lead Scoring (Hot/Warm/Cold)</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400" /> Sales Exec Lead Assignment</li>
                </ul>
              </div>
              <button
                onClick={() => openPaymentModal('growth')}
                className="w-full py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xs shadow-lg shadow-blue-500/30 transition"
              >
                Start Growth Plan & Pay
              </button>
            </div>

            {/* Enterprise */}
            <div className="p-8 rounded-3xl bg-white dark:bg-[#0a0f1d] border border-slate-200 dark:border-slate-800 space-y-6 flex flex-col justify-between shadow-sm">
              <div className="space-y-4">
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">Enterprise</span>
                <h3 className="text-3xl font-extrabold text-slate-900 dark:text-white">Custom Tier</h3>
                <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300 pt-2">
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400" /> Unlimited Projects & Leads</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400" /> Custom CRM Integration (Salesforce)</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400" /> Dedicated Account Manager</li>
                </ul>
              </div>
              <button
                onClick={() => openPaymentModal('enterprise')}
                className="w-full py-3 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white font-bold text-xs text-center block transition"
              >
                Checkout Enterprise Tier
              </button>
            </div>

          </div>
        </div>
      </section>

      {/* Dedicated Contact Us Section */}
      <section id="contact" className="py-20 px-6 bg-slate-100/50 dark:bg-[#070b16] border-t border-slate-200 dark:border-slate-800/80 transition-colors">
        <div className="max-w-7xl mx-auto space-y-12">
          
          {/* Header */}
          <div className="text-center space-y-4 max-w-3xl mx-auto">
            <span className="px-3.5 py-1 rounded-full text-xs font-bold bg-blue-500/10 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-500/30 uppercase tracking-wider">
              Get In Touch
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Talk to Our Enterprise Real Estate AI Team
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Have questions about multi-tenant deployments, custom CRM integrations, or AI voice executive training? Our team is available 24×7.
            </p>
          </div>

          {/* Grid Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            
            {/* Left Card: Office & Support Info */}
            <div className="lg:col-span-5 flex flex-col">
              <div className="p-8 rounded-3xl bg-white dark:bg-[#0a0f1d] border border-slate-200 dark:border-slate-800 shadow-xl flex flex-col justify-between h-full space-y-6">
                
                <div className="space-y-6">
                  <div className="space-y-2">
                    <h3 className="text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                      <Building2 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      PropSales AI Headquarters
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      Powering real estate developer sales teams across India, UAE, and Southeast Asia.
                    </p>
                  </div>

                  <div className="space-y-5 text-xs">
                    
                    <div className="flex items-start gap-3.5">
                      <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/40">
                        <Mail className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900 dark:text-white">Direct Email Inquiries</h4>
                        <a href="mailto:sales@propsales.ai" className="text-blue-600 dark:text-blue-400 hover:underline font-semibold mt-0.5 block">
                          sales@propsales.ai
                        </a>
                        <p className="text-[10px] text-slate-400">Guaranteed response within 2 hours</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3.5">
                      <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900/40">
                        <Phone className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900 dark:text-white">Developer Hotline</h4>
                        <a href="tel:+918007767253" className="text-slate-700 dark:text-slate-200 font-semibold mt-0.5 block">
                          +91 (800) 776-7253 / +91 (040) 4892-1000
                        </a>
                      </div>
                    </div>

                    <div className="flex items-start gap-3.5">
                      <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-900/40">
                        <Clock className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900 dark:text-white">Support Operating Hours</h4>
                        <p className="text-slate-500 dark:text-slate-400 mt-0.5">24×7 AI Virtual Agent Online • Mon-Sat 9:00 AM - 8:00 PM IST Enterprise Staff</p>
                      </div>
                    </div>

                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between text-xs mt-auto">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Need immediate AI demo?</span>
                  <button
                    onClick={() => onEnterApp('buyer')}
                    className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-[11px] shadow-sm"
                  >
                    Test Live AI Buyer Assistant
                  </button>
                </div>

              </div>
            </div>

            {/* Right Card: Interactive Contact Form */}
            <div className="lg:col-span-7 flex flex-col">
              <div className="p-8 rounded-3xl bg-white dark:bg-[#0a0f1d] border border-slate-200 dark:border-slate-800 shadow-xl flex flex-col justify-between h-full space-y-6">
                
                <div className="space-y-1">
                  <h3 className="text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                    <MessageSquare className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    Send Us a Message
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Fill out your details and our team will get back to you immediately.</p>
                </div>

                {contactSubmitted ? (
                  <div className="p-8 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-3">
                    <div className="w-12 h-12 rounded-full bg-emerald-500 text-white flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/30">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <h4 className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400">Message Received!</h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300 max-w-md mx-auto">
                      Thank you for contacting PropSales AI. An Enterprise Solutions Architect will reach out to <strong>{contactForm.email || 'your email'}</strong> shortly.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleContactSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Full Name *</label>
                        <input
                          type="text"
                          required
                          value={contactForm.name}
                          onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                          placeholder="e.g. Rajesh Sharma"
                          className="mt-1 w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Work Email *</label>
                        <input
                          type="email"
                          required
                          value={contactForm.email}
                          onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                          placeholder="rajesh@developergroup.com"
                          className="mt-1 w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Phone Number *</label>
                        <input
                          type="tel"
                          required
                          value={contactForm.phone}
                          onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                          placeholder="+91 98765 43210"
                          className="mt-1 w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Developer / Company Name</label>
                        <input
                          type="text"
                          value={contactForm.company}
                          onChange={(e) => setContactForm({ ...contactForm, company: e.target.value })}
                          placeholder="e.g. Apex Realty Developers"
                          className="mt-1 w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Active Real Estate Project Scale</label>
                      <select
                        value={contactForm.projectScale}
                        onChange={(e) => setContactForm({ ...contactForm, projectScale: e.target.value })}
                        className="mt-1 w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                      >
                        <option value="1-2 Projects">1-2 Active Projects</option>
                        <option value="3-5 Projects">3-5 Multi-Phase Projects</option>
                        <option value="Pan-National Enterprise">Pan-National Enterprise Group (5+ Projects)</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">How can we help? *</label>
                      <textarea
                        required
                        rows={4}
                        value={contactForm.message}
                        onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                        placeholder="Tell us about your project sales volume, CRM integration needs, or custom AI requirements..."
                        className="mt-1 w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500 resize-none"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-extrabold text-xs transition shadow-lg shadow-blue-500/25 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Send className="w-4 h-4" /> Send Inquiry to Sales Team
                    </button>
                  </form>
                )}

              </div>
            </div>

          </div>

        </div>
      </section>

      {/* Footer */}
      <Footer onOpenLegalModal={onOpenLegalModal} cookieConsent={cookieConsent} />

      {/* Builder Login / Signup Modal */}
      <AuthModal
        isOpen={authModal}
        onClose={() => setAuthModal(false)}
        onEnterApp={onEnterApp}
        initialMode={authMode}
      />

    </div>
  );
};
