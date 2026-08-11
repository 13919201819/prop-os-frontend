import React, { useState, useEffect } from 'react';
import { Cookie, X, Check, ShieldAlert } from 'lucide-react';

interface CookieConsentBannerProps {
  onOpenCookieSettings: () => void;
  cookieConsent: 'accepted' | 'declined' | null;
  onAcceptCookies: () => void;
  onDeclineCookies: () => void;
}

export const CookieConsentBanner: React.FC<CookieConsentBannerProps> = ({
  onOpenCookieSettings,
  cookieConsent,
  onAcceptCookies,
  onDeclineCookies
}) => {
  const [dismissed, setDismissed] = useState<boolean>(false);

  useEffect(() => {
    if (cookieConsent !== null) {
      setDismissed(true);
    }
  }, [cookieConsent]);

  if (dismissed || cookieConsent !== null) {
    return null;
  }

  return (
    <div className="fixed bottom-4 left-4 right-4 md:left-6 md:right-auto md:max-w-md z-40 bg-white/95 dark:bg-[#0a0f1d]/95 backdrop-blur-xl border border-slate-200 dark:border-slate-800/90 text-slate-900 dark:text-slate-100 rounded-3xl p-5 shadow-2xl space-y-4 animate-slide-up transition-all">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs font-extrabold text-blue-600 dark:text-blue-400">
          <Cookie className="w-4 h-4 text-amber-500" />
          <span>Cookie & Privacy Consent</span>
        </div>
        <button
          onClick={() => setDismissed(true)}
          className="text-slate-400 hover:text-slate-700 dark:hover:text-white transition"
          title="Dismiss banner"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
        We use essential cookies to power authentication and optional analytics cookies to optimize your AI real estate sales experience.
      </p>

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <button
          onClick={onAcceptCookies}
          className="flex-1 py-2 px-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xs transition shadow-md shadow-blue-500/20 flex items-center justify-center gap-1.5"
        >
          <Check className="w-3.5 h-3.5" /> Accept All
        </button>

        <button
          onClick={onDeclineCookies}
          className="py-2 px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs transition"
        >
          Decline
        </button>

        <button
          onClick={onOpenCookieSettings}
          className="text-[11px] font-semibold text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 underline px-1 transition"
        >
          Preferences
        </button>
      </div>
    </div>
  );
};
