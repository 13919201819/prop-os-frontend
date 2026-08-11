import React from 'react';
import { X, ShieldCheck, FileText, Lock, AlertTriangle, Cookie, Check, ArrowRight } from 'lucide-react';

export type LegalModalType = 'terms' | 'privacy' | 'disclaimer' | 'cookies' | null;

interface LegalModalsProps {
  activeModal: LegalModalType;
  onClose: () => void;
  cookieConsent: 'accepted' | 'declined' | null;
  onAcceptCookies: () => void;
  onDeclineCookies: () => void;
}

export const LegalModals: React.FC<LegalModalsProps> = ({
  activeModal,
  onClose,
  cookieConsent,
  onAcceptCookies,
  onDeclineCookies
}) => {
  if (!activeModal) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 overflow-y-auto animate-fade-in">
      <div className="relative w-full max-w-3xl bg-white dark:bg-[#0a0f1d] text-slate-900 dark:text-slate-100 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        
        {/* Modal Header */}
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-[#070b14]/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 flex items-center justify-center border border-blue-200 dark:border-blue-500/30">
              {activeModal === 'terms' && <FileText className="w-5 h-5" />}
              {activeModal === 'privacy' && <Lock className="w-5 h-5" />}
              {activeModal === 'disclaimer' && <AlertTriangle className="w-5 h-5" />}
              {activeModal === 'cookies' && <Cookie className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="text-xl font-extrabold tracking-tight">
                {activeModal === 'terms' && 'Terms and Conditions'}
                {activeModal === 'privacy' && 'Privacy Policy'}
                {activeModal === 'disclaimer' && 'Legal & AI Disclaimer'}
                {activeModal === 'cookies' && 'Cookie Preferences & Consent'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                Effective Date: August 1, 2026 • PropSales AI Platform
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body Scrollable Content */}
        <div className="p-6 sm:p-8 overflow-y-auto space-y-6 text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-sans">
          
          {/* TERMS AND CONDITIONS */}
          {activeModal === 'terms' && (
            <>
              <div className="p-4 rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/50 text-blue-900 dark:text-blue-200 text-xs">
                <strong>Important Notice:</strong> By accessing or using the PropSales AI OS platform, real estate developer dashboards, and AI sales widgets, you agree to be bound by these Terms and Conditions.
              </div>

              <section className="space-y-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">1. Platform Services & Scope</h3>
                <p>
                  PropSales AI operates a multi-tenant real estate sales automation platform providing AI-driven brochure Retrieval-Augmented Generation (RAG), 24x7 voice sales assistant services, lead scoring, and automated site-visit scheduling.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">2. Developer & User Responsibilities</h3>
                <p>
                  Real estate developers ("Builders") are responsible for maintaining the accuracy of uploaded RERA documents, PDF master plans, inventory pricing, and flat availability lists. PropSales AI processes data strictly in accordance with client instructions.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">3. Intellectual Property Rights</h3>
                <p>
                  All proprietary software algorithms, AI vector database indexing methods, UI/UX designs, and trademarks contained within PropSales AI are the intellectual property of PropSales AI Technologies Inc.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">4. Limitation of Liability</h3>
                <p>
                  In no event shall PropSales AI Technologies Inc. be liable for indirect, incidental, or consequential damages arising out of AI-generated property estimates or third-party bank loan pre-approvals.
                </p>
              </section>
            </>
          )}

          {/* PRIVACY POLICY */}
          {activeModal === 'privacy' && (
            <>
              <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/50 text-emerald-900 dark:text-emerald-200 text-xs flex items-center gap-3">
                <ShieldCheck className="w-5 h-5 text-emerald-500 shrink-0" />
                <span>Your privacy is paramount. We store lead queries securely and process vector embeddings in encrypted data centers.</span>
              </div>

              <section className="space-y-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">1. Information We Collect</h3>
                <p>
                  We collect information provided directly by buyers and builder admins, including contact details (email, phone number), property preferences (BHK type, budget range, floor views), and AI conversation chat logs for intent scoring.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">2. Use of AI Voice & Text Processing</h3>
                <p>
                  Voice call audio and text messages submitted through our 24x7 AI widget are processed solely to assist buyers with project information, calculate lead scores, and schedule site visits with assigned sales executives.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">3. Data Security & Storage</h3>
                <p>
                  All PDF brochure RAG embeddings and user data are encrypted in transit via TLS 1.3 and at rest using AES-256 standards. We do not sell or rent personal buyer information to unauthorized third-party advertisers.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">4. Your Rights</h3>
                <p>
                  Users may request access to, correction of, or deletion of their lead profiles by contacting privacy@propsales.ai.
                </p>
              </section>
            </>
          )}

          {/* DISCLAIMER */}
          {activeModal === 'disclaimer' && (
            <>
              <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/50 text-amber-900 dark:text-amber-200 text-xs">
                <strong>Real Estate & AI Information Disclaimer:</strong> Information provided by the AI OS is for general reference purposes only.
              </div>

              <section className="space-y-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">1. AI Content & Price Estimates</h3>
                <p>
                  Property prices, floorplan dimensions, maintenance fees, and bank loan eligibility output by the PropSales AI assistant are derived from uploaded developer documents. Actual final figures are subject to official builder contracts, RERA approvals, and bank verification.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">2. No Financial or Legal Advice</h3>
                <p>
                  Content on this website and within the AI chat does not constitute legal, tax, or financial advice. Buyers are strongly encouraged to verify RERA registration numbers and consult legal counsel prior to signing real estate agreements.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">3. Compliance & RERA Transparency</h3>
                <p>
                  PropSales AI OS operates in compliance with real estate regulatory standards. All project media and documentation are rendered directly from verified developer sources.
                </p>
              </section>
            </>
          )}

          {/* COOKIES CONSENT */}
          {activeModal === 'cookies' && (
            <>
              <div className="p-4 rounded-2xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800/50 text-purple-900 dark:text-purple-200 text-xs">
                <strong>Cookie Management:</strong> We use cookies to enhance your navigation experience, remember dark/light mode preferences, and secure active developer sessions.
              </div>

              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0e1628] border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <div>
                    <h4 className="font-extrabold text-slate-900 dark:text-white">Essential Cookies</h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Required for workspace authentication and basic application functions.</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-bold">Always Active</span>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0e1628] border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <div>
                    <h4 className="font-extrabold text-slate-900 dark:text-white">AI Session & Preference Cookies</h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Remembers active project filters, widget state, and theme choices.</p>
                  </div>
                  <span className="text-xs font-bold text-slate-500">
                    {cookieConsent === 'accepted' ? 'Enabled' : 'Disabled'}
                  </span>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-slate-500">
                  Current Status: <strong className="text-slate-900 dark:text-white uppercase">{cookieConsent || 'Not Set'}</strong>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={onDeclineCookies}
                    className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs transition"
                  >
                    Decline Optional Cookies
                  </button>
                  <button
                    onClick={onAcceptCookies}
                    className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xs transition shadow-lg shadow-blue-500/20 flex items-center gap-1.5"
                  >
                    <Check className="w-4 h-4" /> Accept All Cookies
                  </button>
                </div>
              </div>
            </>
          )}

        </div>

        {/* Modal Footer */}
        <div className="p-4 sm:p-6 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#070b14]/50 flex items-center justify-between">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            PropSales AI OS • Encrypted RAG Vector Storage & RERA Compliant
          </p>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 text-white font-bold text-xs hover:bg-slate-800 dark:hover:bg-slate-700 transition"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
};
