import React, { useState, useEffect } from 'react';
import {
  MessageSquare,
  CheckCircle2,
  X,
  Send,
  Sparkles,
  ExternalLink,
  PhoneCall,
  FileText,
  Calendar,
  Building2,
  DollarSign
} from 'lucide-react';
import { WhatsAppIcon } from '../common/WhatsAppIcon';
import { useApp } from '../../context/AppContext';
import { API_BASE_URL, apiService } from '../../lib/api';
import { buildWhatsAppUrl, formatWhatsAppDigits } from '../../lib/validators';
import { WhatsAppPrebuiltMessage } from '../../types';

export interface WhatsAppWidgetProps {
  isOpenByDefault?: boolean;
  position?: 'bottom-right' | 'bottom-left' | 'dual-floating';
}

export const WhatsAppWidget: React.FC<WhatsAppWidgetProps> = ({
  isOpenByDefault = false,
  position = 'bottom-right'
}) => {
  const { activeProject, activeTenant } = useApp();
  const [isOpen, setIsOpen] = useState(isOpenByDefault);
  const [customMessage, setCustomMessage] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [configWarning, setConfigWarning] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState(`${activeProject?.name || 'My Project'} Official Sales Concierge`);
  const [welcomeMessage, setWelcomeMessage] = useState(
    `Welcome to ${activeProject?.name || 'this project'}! 🏢 I am your 24/7 Digital Sales Concierge on WhatsApp. How can I help you today?`
  );
  const [prebuiltChips, setPrebuiltChips] = useState<WhatsAppPrebuiltMessage[]>([
    {
      id: 'pm-1',
      label: 'Inquire 3 BHK Floor Plan',
      icon: '🏢',
      category: 'Floor Plan',
      message_text: `Hi! I am interested in ${activeProject?.name || 'this project'}. Please share 3 BHK floor plans and pricing.`
    },
    {
      id: 'pm-2',
      label: 'Request Brochure PDF',
      icon: '📄',
      category: 'Brochure',
      message_text: `Hello! Please send the official project brochure PDF for ${activeProject?.name || 'this project'}.`
    },
    {
      id: 'pm-3',
      label: 'Schedule Site Visit',
      icon: '📅',
      category: 'Site Visit',
      message_text: `Hi! I would like to book a site visit tour for ${activeProject?.name || 'this project'}. Please confirm available slots.`
    },
    {
      id: 'pm-4',
      label: 'Get Payment Plan Slabs',
      icon: '💰',
      category: 'Pricing',
      message_text: `Hi! Could you please share the flexi bank loan payment plan details for ${activeProject?.name || 'this project'}?`
    }
  ]);

  // Sync builder's custom WhatsApp settings from backend & listen for live updates
  useEffect(() => {
    const applyConfig = (config: any) => {
      if (!config) return;
      if (config.phone_number !== undefined) {
        setPhoneNumber((config.phone_number || '').trim());
        if (config.phone_number) setConfigWarning(null);
      }
      if (config.business_display_name) setDisplayName(config.business_display_name);
      if (config.welcome_message) setWelcomeMessage(config.welcome_message);
      if (config.prebuilt_messages && config.prebuilt_messages.length > 0) {
        setPrebuiltChips(config.prebuilt_messages);
      }
    };

    async function loadConfig() {
      const config = await apiService.getWhatsAppConfig(activeTenant?.id);
      applyConfig(config);
    }
    loadConfig();

    const onConfigUpdated = (e: Event) => {
      const detail = (e as CustomEvent)?.detail;
      if (detail?.config) {
        applyConfig(detail.config);
      } else {
        loadConfig();
      }
    };
    window.addEventListener('propos:whatsapp-config-updated', onConfigUpdated);
    return () => window.removeEventListener('propos:whatsapp-config-updated', onConfigUpdated);
  }, [activeProject?.id, activeTenant?.id]);

  const waDigits = formatWhatsAppDigits(phoneNumber);

  const triggerWhatsAppRedirect = (messageText: string) => {
    const waUrl = buildWhatsAppUrl(phoneNumber, messageText);
    if (!waUrl) {
      setConfigWarning('No WhatsApp number configured yet. Please set your WhatsApp Business number in WhatsApp Assistant.');
      return;
    }
    setConfigWarning(null);

    // Log outbound click via Webhook with tenant_id
    const webhookUrl = activeTenant?.id
      ? `${API_BASE_URL}/whatsapp/webhook?tenant_id=${encodeURIComponent(activeTenant.id)}`
      : `${API_BASE_URL}/whatsapp/webhook`;

    fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tenant_id: activeTenant?.id,
        entry: [{
          changes: [{
            value: {
              contacts: [{ profile: { name: 'Web Buyer' } }],
              messages: [{ from: 'buyer_web', text: { body: messageText } }]
            }
          }]
        }]
      })
    }).catch(() => null);

    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const handleSendCustomMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customMessage.trim()) return;
    triggerWhatsAppRedirect(customMessage);
    setCustomMessage('');
  };

  const posClass = position === 'bottom-left'
    ? 'bottom-4 left-4 sm:bottom-6 sm:left-6'
    : position === 'dual-floating'
      ? 'bottom-20 right-4 sm:bottom-24 sm:right-6'
      : 'bottom-4 right-4 sm:bottom-6 sm:right-6';

  const windowPosClass = position === 'bottom-left'
    ? 'bottom-2 left-2 sm:bottom-4 sm:left-4'
    : 'bottom-2 right-2 sm:bottom-4 sm:right-4';

  return (
    <>
      {/* Floating Trigger Icon */}
      {!isOpen && (
        <div className={`fixed ${posClass} z-40`}>
          <button
            onClick={() => setIsOpen(true)}
            title="Chat on WhatsApp Business"
            className="w-14 h-14 rounded-full bg-[#25D366] hover:bg-[#20bd5a] text-white shadow-2xl ring-4 ring-emerald-500/30 flex items-center justify-center transition-all transform hover:scale-110 group relative"
          >
            <WhatsAppIcon className="w-7 h-7 text-white" />
            <span className="absolute top-1 right-1 w-3.5 h-3.5 bg-white rounded-full flex items-center justify-center">
              <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-ping" />
            </span>
          </button>
        </div>
      )}

      {/* Floating WhatsApp Widget Drawer */}
      {isOpen && (
        <div className={`fixed ${windowPosClass} z-[60] w-[calc(100vw-1rem)] sm:w-[380px] max-h-[580px] rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 transition-all`}>

          {/* Header */}
          <div className="bg-[#075E54] text-white p-4 flex items-center justify-between shadow-md">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-white font-bold shrink-0">
                <WhatsAppIcon className="w-6 h-6 text-white" />
              </div>
              <div className="truncate">
                <div className="flex items-center gap-1.5">
                  <h3 className="font-extrabold text-sm tracking-tight truncate max-w-[200px]">{displayName}</h3>
                  <CheckCircle2 className="w-4 h-4 text-emerald-300 fill-emerald-300/30 shrink-0" />
                </div>
                <p className="text-[10px] text-emerald-100/90 block">
                  {waDigits ? `WhatsApp: +${waDigits}` : 'WhatsApp Number Not Configured'}
                </p>
              </div>
            </div>

            <button
              onClick={() => setIsOpen(false)}
              className="p-1.5 rounded-xl text-white/80 hover:bg-white/10 hover:text-white transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Body Stream */}
          <div className="p-4 flex-1 space-y-4 overflow-y-auto bg-[#efeae2] dark:bg-[#0b141a]">

            {configWarning && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200 text-[11px] font-semibold">
                {configWarning}
              </div>
            )}

            {/* Greeting Box */}
            <div className="p-3.5 rounded-2xl bg-white dark:bg-[#202c33] text-slate-900 dark:text-slate-100 text-xs shadow-sm border border-slate-200/60 dark:border-slate-700/60 space-y-1.5">
              <p className="whitespace-pre-line leading-relaxed text-[11px] font-medium">{welcomeMessage}</p>
              <span className="text-[9px] text-slate-400 block text-right font-mono">Instant Reply</span>
            </div>

            {/* Quick Action Prebuilt Message Chips */}
            <div className="space-y-2">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block px-1">
                ⚡ Popular Quick Inquiries (1-Tap Launch)
              </span>

              <div className="grid grid-cols-1 gap-2">
                {prebuiltChips.map((chip) => (
                  <button
                    key={chip.id}
                    onClick={() => triggerWhatsAppRedirect(chip.message_text)}
                    className="p-3 rounded-2xl bg-white dark:bg-[#202c33] hover:bg-emerald-50 dark:hover:bg-slate-800 text-left border border-slate-200/80 dark:border-slate-700/80 shadow-xs hover:border-emerald-500 transition group flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <span className="text-base shrink-0">{chip.icon || '💬'}</span>
                      <div className="truncate">
                        <span className="font-extrabold text-slate-900 dark:text-white text-xs block group-hover:text-emerald-600 dark:group-hover:text-emerald-400 truncate">
                          {chip.label}
                        </span>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate block">
                          {chip.message_text}
                        </span>
                      </div>
                    </div>
                    <ExternalLink className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 opacity-0 group-hover:opacity-100 transition" />
                  </button>
                ))}
              </div>
            </div>

          </div>

          {/* Custom Message Input Footer */}
          <form onSubmit={handleSendCustomMessage} className="p-3 bg-slate-100 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2">
            <input
              type="text"
              placeholder="Type custom message to builder..."
              value={customMessage}
              onChange={(e) => setCustomMessage(e.target.value)}
              className="flex-1 px-3.5 py-2.5 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="submit"
              className="w-9 h-9 rounded-full bg-[#25D366] text-white flex items-center justify-center hover:bg-[#20bd5a] transition shrink-0 shadow"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>

        </div>
      )}
    </>
  );
};
