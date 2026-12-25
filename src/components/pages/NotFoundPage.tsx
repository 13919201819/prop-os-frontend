'use client';

import React from 'react';
import { Building2, Home, ArrowLeft, Search, HelpCircle } from 'lucide-react';

export interface NotFoundPageProps {
  onNavigateHome?: () => void;
  onNavigateInventory?: () => void;
}

export const NotFoundPage: React.FC<NotFoundPageProps> = ({
  onNavigateHome,
  onNavigateInventory
}) => {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col items-center justify-center p-6 relative overflow-hidden font-sans selection:bg-blue-600 selection:text-white transition-colors duration-300">
      
      {/* Background Glow Orbs */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-gradient-to-tr from-blue-600/15 via-indigo-600/10 to-transparent blur-3xl pointer-events-none rounded-full"></div>
      <div className="absolute bottom-10 right-10 w-[300px] h-[300px] bg-sky-500/10 blur-3xl pointer-events-none rounded-full"></div>

      <div className="max-w-md w-full text-center space-y-8 relative z-10">
        
        {/* Brand Header */}
        <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm mx-auto">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-sky-400 flex items-center justify-center text-white shadow-md">
            <Building2 className="w-4 h-4" />
          </div>
          <span className="font-extrabold text-sm text-slate-900 dark:text-white tracking-tight">PropOS</span>
        </div>

        {/* 404 Large Display Badge */}
        <div className="relative py-4">
          <h1 className="text-8xl sm:text-9xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-500 to-sky-400 tracking-tighter select-none">
            404
          </h1>
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <span className="px-4 py-1.5 rounded-full bg-slate-900/90 text-slate-200 border border-slate-800 text-xs font-bold shadow-2xl backdrop-blur-md">
              Page Not Found
            </span>
          </div>
        </div>

        {/* Messaging */}
        <div className="space-y-2">
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
            Looking for something specific?
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-sm mx-auto">
            The page or property view you requested does not exist or may have been moved to another inventory section.
          </p>
        </div>

        {/* Quick Action Navigation Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            onClick={() => {
              if (onNavigateHome) onNavigateHome();
              else window.location.href = '/';
            }}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-extrabold shadow-lg shadow-blue-500/25 transition flex items-center justify-center gap-2"
          >
            <Home className="w-4 h-4" /> Return to Home
          </button>

          {onNavigateInventory && (
            <button
              onClick={onNavigateInventory}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-850 text-slate-700 dark:text-slate-300 text-xs font-bold transition flex items-center justify-center gap-2 shadow-sm"
            >
              <Search className="w-4 h-4 text-blue-500" /> Go to Inventory
            </button>
          )}
        </div>

        {/* Support Help Footer */}
        <div className="pt-6 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <HelpCircle className="w-3.5 h-3.5" /> Need assistance? Contact builder support.
        </div>
      </div>
    </div>
  );
};

export default NotFoundPage;
