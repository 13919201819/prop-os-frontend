import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Building2, Sparkles, CheckCircle2, ShieldCheck, Database, Layers } from 'lucide-react';

export interface WorkspaceTransitionOverlayProps {
  isOpen: boolean;
  tenantName?: string;
  onComplete: () => void;
}

export const WorkspaceTransitionOverlay: React.FC<WorkspaceTransitionOverlayProps> = ({
  isOpen,
  tenantName = 'Builder Workspace',
  onComplete
}) => {
  const [progress, setProgress] = useState(15);
  const [stepIndex, setStepIndex] = useState(0);

  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const steps = [
    { label: 'Authenticating developer credentials...', icon: ShieldCheck, pct: 25 },
    { label: 'Connecting to dynamic tenant database...', icon: Database, pct: 55 },
    { label: 'Hydrating projects, leads & AI inventory...', icon: Layers, pct: 85 },
    { label: 'Getting things ready for you...', icon: Sparkles, pct: 100 }
  ];

  useEffect(() => {
    if (!isOpen) {
      setProgress(15);
      setStepIndex(0);
      return;
    }

    // Single-pass monotonic fill (15% -> 40% -> 75% -> 100%) exactly ONCE
    const timer1 = setTimeout(() => {
      setStepIndex(1);
      setProgress(40);
    }, 350);

    const timer2 = setTimeout(() => {
      setStepIndex(2);
      setProgress(75);
    }, 750);

    const timer3 = setTimeout(() => {
      setStepIndex(3);
      setProgress(100);
    }, 1150);

    const timer4 = setTimeout(() => {
      onCompleteRef.current();
    }, 1550);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      clearTimeout(timer4);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const CurrentIcon = steps[stepIndex]?.icon || Sparkles;

  return createPortal(
    <div className="fixed inset-0 z-[10000] flex flex-col items-center justify-center p-6 bg-[#030712]/95 backdrop-blur-2xl text-white animate-in fade-in duration-300">
      {/* Background Ambient Glow Circles */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-blue-600/15 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] bg-indigo-500/20 rounded-full blur-[90px] pointer-events-none" />

      {/* Main Container Card */}
      <div className="relative z-10 max-w-md w-full flex flex-col items-center text-center space-y-7 p-8 rounded-3xl bg-slate-900/60 border border-slate-800/80 shadow-2xl shadow-blue-950/40 backdrop-blur-xl">
        
        {/* High-Tech Animated Glowing Badge */}
        <div className="relative flex items-center justify-center py-3">
          <div className="absolute w-24 h-24 rounded-full bg-blue-500/25 animate-ping opacity-75 blur-md" />
          <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-cyan-500 border border-blue-400/50 flex items-center justify-center text-white shadow-2xl shadow-blue-500/40 relative z-10">
            <Building2 className="w-10 h-10 animate-pulse" />
          </div>
        </div>

        {/* Workspace Title & Greeting */}
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 text-xs font-bold shadow-sm">
            <Building2 className="w-3.5 h-3.5" />
            <span className="truncate max-w-[240px]">{tenantName}</span>
          </div>

          <h2 className="text-xl font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
            Getting Things Ready for You
          </h2>
          <p className="text-xs text-slate-400 font-medium">
            Initializing your real-time developer dashboard & AI assistant
          </p>
        </div>

        {/* Step Indicator with Icon */}
        <div className="w-full space-y-4 pt-1">
          <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800/80 flex items-center justify-between gap-3 text-left">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 shrink-0">
                <CurrentIcon className="w-4 h-4 animate-pulse" />
              </div>
              <span className="text-xs font-semibold text-slate-200 truncate">
                {steps[stepIndex]?.label}
              </span>
            </div>
            <div className="text-[11px] font-extrabold text-blue-400 font-mono shrink-0">
              {progress}%
            </div>
          </div>

          {/* Glowing Animated Progress Bar */}
          <div className="w-full h-2 rounded-full bg-slate-950 border border-slate-800/80 overflow-hidden p-0.5 relative">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-600 via-indigo-500 to-cyan-400 transition-all duration-500 ease-out shadow-lg shadow-blue-500/50"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Bottom Trust Badge */}
        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium pt-1">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          <span>PropOS Enterprise Engine • Live Database Scoped</span>
        </div>

      </div>
    </div>,
    document.body
  );
};

export default WorkspaceTransitionOverlay;
