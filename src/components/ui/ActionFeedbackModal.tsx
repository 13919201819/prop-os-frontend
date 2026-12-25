import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, Edit3, Trash2, X } from 'lucide-react';

export interface ActionFeedbackDetail {
  label: string;
  value: string;
}

export interface ActionFeedbackData {
  actionType: 'created' | 'updated' | 'deleted';
  title: string;
  subtitle?: string;
  details?: ActionFeedbackDetail[];
  primaryLabel?: string;
}

const CRUD_TOAST_EVENT = 'propos:crud-toast';

export function dispatchCrudToast(payload: {
  actionType: 'created' | 'updated' | 'deleted';
  title: string;
  subtitle?: string;
}): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(CRUD_TOAST_EVENT, { detail: payload }));
  }
}

export const GlobalCrudToast: React.FC = () => {
  const [toast, setToast] = useState<{
    id: number;
    actionType: 'created' | 'updated' | 'deleted';
    title: string;
    subtitle?: string;
  } | null>(null);

  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent)?.detail;
      if (!detail?.title) return;
      setToast({
        id: Date.now(),
        actionType: detail.actionType || 'updated',
        title: detail.title,
        subtitle: detail.subtitle,
      });
    };
    window.addEventListener(CRUD_TOAST_EVENT, handler);
    return () => window.removeEventListener(CRUD_TOAST_EVENT, handler);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  if (!toast || typeof document === 'undefined') return null;

  const isDeleted = toast.actionType === 'deleted';
  const isCreated = toast.actionType === 'created';

  const statusLabel = isDeleted ? 'Deleted' : isCreated ? 'Created' : 'Updated';

  const statusPillClass = isDeleted
    ? 'bg-rose-50 text-rose-600 border border-rose-200 dark:bg-[#2A0E10] dark:text-[#FF453A] dark:border-[#FF453A]/30'
    : isCreated
      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-[#052E16] dark:text-[#32D74B] dark:border-[#32D74B]/30'
      : 'bg-sky-50 text-sky-700 border border-sky-200 dark:bg-[#082F49] dark:text-[#00E5FF] dark:border-[#00E5FF]/30';

  const iconBoxClass = isDeleted
    ? 'bg-rose-50 text-rose-600 dark:bg-[#2A0E10] dark:text-[#FF453A]'
    : isCreated
      ? 'bg-emerald-50 text-emerald-600 dark:bg-[#052E16] dark:text-[#32D74B]'
      : 'bg-sky-50 text-sky-600 dark:bg-[#082F49] dark:text-[#00E5FF]';

  const accentBorderClass = isDeleted
    ? 'border-l-rose-500 dark:border-l-[#FF453A]'
    : isCreated
      ? 'border-l-emerald-500 dark:border-l-[#32D74B]'
      : 'border-l-sky-500 dark:border-l-[#00E5FF]';

  const progressBarClass = isDeleted
    ? 'bg-rose-500 dark:bg-[#FF453A]'
    : isCreated
      ? 'bg-emerald-500 dark:bg-[#32D74B]'
      : 'bg-sky-500 dark:bg-[#00E5FF]';

  return createPortal(
    <div
      key={toast.id}
      role="status"
      aria-live="polite"
      className="fixed top-5 right-5 z-[100000] max-w-[380px] w-[calc(100vw-2.5rem)] crud-toast-enter pointer-events-auto"
    >
      <div
        className={`relative rounded-xl bg-white dark:bg-[#111113] border border-slate-200 dark:border-[#27272A] border-l-4 ${accentBorderClass} shadow-[0_14px_34px_-10px_rgba(15,23,42,0.22)] dark:shadow-[0_18px_40px_-10px_rgba(0,0,0,0.85)] overflow-hidden`}
      >
        <div className="p-3.5 pr-4 flex items-start gap-3">
          <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${iconBoxClass}`}>
            {isDeleted ? (
              <Trash2 className="w-4 h-4" />
            ) : isCreated ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <Edit3 className="w-4 h-4" />
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider leading-none ${statusPillClass}`}>
                {statusLabel}
              </span>
            </div>
            <p className="text-[13px] font-semibold text-slate-900 dark:text-white leading-snug truncate">
              {toast.title}
            </p>
            {toast.subtitle && (
              <p className="text-[11px] text-slate-500 dark:text-neutral-400 mt-0.5 leading-relaxed line-clamp-2">
                {toast.subtitle}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:text-neutral-500 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#1E1E22] transition shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="h-[3px] w-full bg-slate-100 dark:bg-[#1C1C20]">
          <div className={`h-full w-full crud-toast-progress ${progressBarClass}`} />
        </div>
      </div>
    </div>,
    document.body
  );
};

interface ActionFeedbackModalProps {
  feedback: ActionFeedbackData | null;
  onClose: () => void;
  secondaryAction?: {
    label: string;
    onClick: () => void;
  };
}

export const ActionFeedbackModal: React.FC<ActionFeedbackModalProps> = ({
  feedback,
  onClose,
  secondaryAction,
}) => {
  if (!feedback || typeof document === 'undefined') return null;

  const isDeleted = feedback.actionType === 'deleted';
  const isCreated = feedback.actionType === 'created';

  const operationBadgeLabel = isDeleted ? 'DELETED' : isCreated ? 'CREATED' : 'UPDATED';
  const operationBadgeClass = isDeleted
    ? 'bg-rose-50 dark:bg-[#1A0808] text-rose-600 dark:text-[#FF453A] border border-rose-200 dark:border-[#FF453A]/30'
    : isCreated
      ? 'bg-emerald-50 dark:bg-[#052E16] text-emerald-700 dark:text-[#32D74B] border border-emerald-200 dark:border-[#32D74B]/30'
      : 'bg-sky-50 dark:bg-[#082F49] text-sky-700 dark:text-[#00E5FF] border border-sky-200 dark:border-[#00E5FF]/30';

  const iconWrapperClass = isDeleted
    ? 'bg-rose-600 dark:bg-[#FF453A] text-white'
    : isCreated
      ? 'bg-emerald-600 dark:bg-[#32D74B] text-white dark:text-black'
      : 'bg-sky-600 dark:bg-[#00E5FF] text-white dark:text-black';

  const borderAccentClass = isDeleted
    ? 'border-rose-200 dark:border-[#FF453A]/40'
    : isCreated
      ? 'border-emerald-200 dark:border-[#32D74B]/40'
      : 'border-sky-200 dark:border-[#00E5FF]/40';

  const primaryBtnClass = isDeleted
    ? 'bg-rose-600 dark:bg-[#FF453A] text-white'
    : isCreated
      ? 'bg-emerald-600 dark:bg-[#32D74B] text-white dark:text-black'
      : 'bg-sky-600 dark:bg-[#00E5FF] text-white dark:text-black';

  const handleCloseWithToast = () => {
    dispatchCrudToast({
      actionType: feedback.actionType,
      title: feedback.title,
      subtitle: feedback.subtitle,
    });
    onClose();
  };

  return createPortal(
    <div className="fixed inset-0 z-[99999] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-150">
      <div
        className={`w-full max-w-md rounded-2xl bg-white dark:bg-[#0A0A0A] border ${borderAccentClass} shadow-2xl p-6 space-y-5 text-slate-900 dark:text-white`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${iconWrapperClass}`}>
              {isDeleted ? (
                <Trash2 className="w-5 h-5" />
              ) : isCreated ? (
                <CheckCircle2 className="w-6 h-6" />
              ) : (
                <Edit3 className="w-5 h-5" />
              )}
            </div>
            <div>
              <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wider mb-1 ${operationBadgeClass}`}>
                {operationBadgeLabel}
              </span>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">{feedback.title}</h3>
              {feedback.subtitle && (
                <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">{feedback.subtitle}</p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleCloseWithToast}
            aria-label="Close popup"
            title="Close"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#141414] transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {feedback.details && feedback.details.length > 0 && (
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22] space-y-2 text-xs">
            {feedback.details.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between gap-3">
                <span className="text-slate-500 dark:text-neutral-400 shrink-0">{item.label}</span>
                <span className="font-semibold text-slate-900 dark:text-white truncate text-right">{item.value}</span>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-[#1F1F22]">
          {secondaryAction && (
            <button
              type="button"
              onClick={secondaryAction.onClick}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] text-xs font-semibold text-slate-700 dark:text-neutral-200 hover:bg-slate-100 dark:hover:bg-[#141414] cursor-pointer"
            >
              {secondaryAction.label}
            </button>
          )}
          <button
            type="button"
            onClick={handleCloseWithToast}
            className={`px-5 py-2 rounded-xl text-xs font-bold cursor-pointer ${primaryBtnClass}`}
          >
            {feedback.primaryLabel || 'Okay'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
