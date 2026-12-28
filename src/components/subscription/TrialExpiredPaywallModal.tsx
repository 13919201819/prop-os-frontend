import React, { useState } from 'react';
import {
  ShieldAlert,
  Zap,
  ArrowRight,
  LogOut,
  CheckCircle2,
  Lock,
  Sparkles,
  Download,
  Mail,
  Ban,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface TrialExpiredPaywallModalProps {
  onLogout?: () => void;
}

export const TrialExpiredPaywallModal: React.FC<TrialExpiredPaywallModalProps> = ({ onLogout }) => {
  const {
    openPaymentModal,
    activeTenant,
    trialPhase,
    graceDaysRemaining,
    setSimulatedTrialDays,
    addTransaction,
    exportWorkspaceData,
    sendTrialReminderEmail,
  } = useApp();

  const [downloading, setDownloading] = useState(false);
  const [downloadDone, setDownloadDone] = useState(false);
  const [emailStatus, setEmailStatus] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const isRevoked = trialPhase === 'revoked';

  const handleDownloadWorkspaceData = async () => {
    if (isRevoked) return;
    setDownloading(true);
    setActionError(null);
    try {
      const bundle = await exportWorkspaceData();
      const blob = new Blob([JSON.stringify(bundle || {}, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `propos_workspace_export_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setDownloadDone(true);
    } catch (err: any) {
      setActionError(err?.message || 'Unable to export workspace data. Your export window may have expired.');
    } finally {
      setDownloading(false);
    }
  };

  const handleSendExpiryMail = async () => {
    setActionError(null);
    try {
      await sendTrialReminderEmail();
      setEmailStatus('Expiry & activation notice email dispatched to your workspace admin email.');
    } catch (err: any) {
      setActionError(err?.message || 'Could not dispatch reminder email right now.');
    }
  };

  const handleSimulateUpgrade = () => {
    let customerEmail = 'admin@developer.com';
    try {
      const prof = localStorage.getItem('propsales_user_profile');
      if (prof) customerEmail = JSON.parse(prof)?.email || customerEmail;
    } catch { }
    addTransaction({
      id: `tx-upgrade-${Date.now()}`,
      invoiceNo: `INV-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      planId: 'growth',
      planName: 'Growth Plan',
      region: 'india',
      amount: 58998.82,
      currency: 'INR',
      paymentMethod: 'upi',
      paymentMethodLabel: 'UPI Instant Upgrade',
      status: 'SUCCESS',
      date: new Date().toISOString().split('T')[0],
      customerName: activeTenant?.name || 'Builder Admin',
      customerEmail,
      companyName: activeTenant?.name || 'Builder Workspace',
      baseAmount: 49999,
      taxAmount: 8999.82,
    });
  };

  return (
    <div className="fixed inset-0 z-[99990] flex items-center justify-center p-4 sm:p-6 bg-slate-950/90 backdrop-blur-xl animate-in fade-in duration-300 overflow-y-auto">
      <div className="bg-white dark:bg-[#090d16] border border-amber-500/30 rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-5 text-slate-900 dark:text-white relative animate-in zoom-in-95 duration-200 my-auto">
        {/* Icon Badge */}
        <div
          className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto ${isRevoked
            ? 'bg-rose-500/15 border border-rose-500/40 text-rose-500'
            : 'bg-amber-500/10 border border-amber-500/30 text-amber-500'
            }`}
        >
          {isRevoked ? <Ban className="w-8 h-8 stroke-[2.25]" /> : <Lock className="w-8 h-8 stroke-[2.25]" />}
        </div>

        {/* Header */}
        <div className="text-center space-y-2">
          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider ${isRevoked
              ? 'bg-rose-500/10 border border-rose-500/30 text-rose-500'
              : 'bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400'
              }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>
              {isRevoked
                ? 'Account Revoked — Trial & Grace Window Ended'
                : `30-Day Free Trial Ended • ${graceDaysRemaining} Day(s) Left to Export Data`}
            </span>
          </div>

          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {isRevoked ? 'Activate Account to Continue' : 'Operations Paused — Export Window Open'}
          </h2>

          <p className="text-xs text-slate-600 dark:text-slate-300 font-medium leading-relaxed max-w-md mx-auto">
            {isRevoked ? (
              <>
                Your 30-day free trial and 7-day data download window for{' '}
                <span className="font-bold text-rose-500">{activeTenant?.name || 'Builder Workspace'}</span> have expired. All operations and data exports are disabled, and free-trial signups with this email are blocked. Activate a paid plan to restore your account.
              </>
            ) : (
              <>
                Your 30-day free trial for{' '}
                <span className="font-bold text-amber-500">{activeTenant?.name || 'Builder Workspace'}</span> has expired. Workspace editing, CRM, and AI operations are paused. You have{' '}
                <strong>{graceDaysRemaining} day(s)</strong> remaining to download your data before your account is permanently revoked.
              </>
            )}
          </p>
        </div>

        {actionError && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-500/40 text-rose-700 dark:text-rose-300 text-xs font-semibold">
            {actionError}
          </div>
        )}

        {emailStatus && (
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-500/40 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
            {emailStatus}
          </div>
        )}

        {/* Grace Window Data Export Action */}
        {!isRevoked && (
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                7-Day Grace Data Export Only
              </span>
              <span className="font-mono font-bold text-amber-500">{graceDaysRemaining}d left</span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Other workspace operations remain locked until activation. Export a backup of your Projects, Units, Leads &amp; Site Bookings below:
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleDownloadWorkspaceData}
                disabled={downloading}
                className="flex-1 py-2.5 px-3 rounded-xl bg-slate-900 dark:bg-[#00E5FF] text-white dark:text-black font-extrabold text-xs flex items-center justify-center gap-2 hover:opacity-90 transition cursor-pointer disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                <span>{downloading ? 'Preparing Export...' : downloadDone ? 'Downloaded Workspace Backup' : 'Download Workspace Data (JSON)'}</span>
              </button>
              <button
                type="button"
                onClick={handleSendExpiryMail}
                className="py-2.5 px-3 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                title="Send activation warning email"
              >
                <Mail className="w-3.5 h-3.5" /> Email Notice
              </button>
            </div>
          </div>
        )}

        {/* Paid Features Summary */}
        <div className="bg-slate-50 dark:bg-[#0f172a] rounded-2xl p-4 border border-slate-200 dark:border-slate-800 space-y-2.5">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-blue-500" />
            <span>Activate Plan to Unlock Immediately</span>
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>Full CRM, Quotes &amp; Bookings</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>Admin Revenue &amp; Bar Analytics</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>24/7 AI &amp; WhatsApp Agents</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>CDN Assets &amp; RAG Documents</span>
            </div>
          </div>
        </div>

        {/* Primary Action Buttons */}
        <div className="space-y-2.5">
          <button
            onClick={() => openPaymentModal('growth')}
            className="w-full py-3.5 rounded-xl text-xs font-extrabold text-white bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-400 hover:to-orange-400 shadow-xl shadow-amber-500/25 transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <Zap className="w-4 h-4 fill-white" />
            <span>{isRevoked ? 'Activate Paid Plan & Restore Account' : 'Choose Plan & Activate Now'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          {onLogout && (
            <button
              onClick={onLogout}
              className="w-full py-3 rounded-xl text-xs font-extrabold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Log Out of Workspace</span>
            </button>
          )}
        </div>

        {/* Dev Testing Controls (hidden in production builds) */}
        {process.env.NODE_ENV === 'development' && (
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800/80 text-center space-y-2">
            <p className="text-[11px] font-semibold text-slate-400 dark:text-slate-500">
              Dev Testing Controls:
            </p>
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <button
                type="button"
                onClick={handleSimulateUpgrade}
                className="px-2.5 py-1 rounded-lg text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 hover:bg-emerald-500/20 transition cursor-pointer"
              >
                Activate Paid Plan
              </button>
              <button
                type="button"
                onClick={() => setSimulatedTrialDays(15)}
                className="px-2.5 py-1 rounded-lg text-[10px] font-bold text-blue-600 dark:text-blue-400 bg-blue-500/10 border border-blue-500/30 hover:bg-blue-500/20 transition cursor-pointer"
              >
                15d Trial Left
              </button>
              <button
                type="button"
                onClick={() => setSimulatedTrialDays(0)}
                className="px-2.5 py-1 rounded-lg text-[10px] font-bold text-amber-600 dark:text-amber-400 bg-amber-500/10 border border-amber-500/30 hover:bg-amber-500/20 transition cursor-pointer"
              >
                7d Export Grace
              </button>
              <button
                type="button"
                onClick={() => setSimulatedTrialDays(-10)}
                className="px-2.5 py-1 rounded-lg text-[10px] font-bold text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/30 hover:bg-rose-500/20 transition cursor-pointer"
              >
                Revoked (No Access)
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
