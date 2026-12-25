import React, { useState, useEffect } from 'react';
import {
  MessageSquare,
  CheckCircle2,
  QrCode,
  Sparkles,
  Send,
  Download,
  RefreshCw,
  Copy,
  Bot,
  Edit3,
  FileText,
  UploadCloud,
  Check,
  PhoneCall,
  ShieldCheck
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { apiService } from '../../lib/api';
import {
  validatePhone,
  sanitizePhoneInput,
  blockNonPhoneKeyDown,
  buildWhatsAppUrl,
  formatWhatsAppDigits,
} from '../../lib/validators';
import { ActionFeedbackModal, ActionFeedbackData } from '../ui/ActionFeedbackModal';

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
  actionButtons?: { label: string; action: string }[];
  pdfAttachment?: { name: string; size: string };
}

interface WhatsAppDoc {
  id: string;
  name: string;
  category: 'Brochure' | 'Price Sheet' | 'RERA Certificate' | 'Bank Loan Info' | 'Floor Plan';
  size: string;
  autoShareEnabled: boolean;
}

export const WhatsAppIntegration: React.FC = () => {
  const { activeProject, setActiveProject, projects, activeTenant } = useApp();

  // WhatsApp Profile State
  const [phoneNumber, setPhoneNumber] = useState('');
  const [businessDisplayName, setBusinessDisplayName] = useState(`${activeProject?.name || 'My Project'} Official Sales Concierge`);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [waActionFeedback, setWaActionFeedback] = useState<ActionFeedbackData | null>(null);

  // Edit Profile Form State
  const [tempPhone, setTempPhone] = useState(phoneNumber);
  const [tempName, setTempName] = useState(businessDisplayName);
  const [profilePhoneError, setProfilePhoneError] = useState<string | null>(null);

  // Document Vault State for WhatsApp Auto-Sharing
  const [documents, setDocuments] = useState<WhatsAppDoc[]>([
    { id: 'wdoc-1', name: `${activeProject?.name || 'Project'}_Official_Brochure.pdf`, category: 'Brochure', size: '18.5 MB', autoShareEnabled: true },
    { id: 'wdoc-2', name: `${activeProject?.name || 'Project'}_Master_PriceSheet_Q3.pdf`, category: 'Price Sheet', size: '2.8 MB', autoShareEnabled: true },
    { id: 'wdoc-3', name: 'RERA_Approval_State_Certificate_2026.pdf', category: 'RERA Certificate', size: '1.2 MB', autoShareEnabled: true },
    { id: 'wdoc-4', name: 'Approved_Bank_Loan_Schemes_HDFC_SBI.pdf', category: 'Bank Loan Info', size: '3.4 MB', autoShareEnabled: true }
  ]);

  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [newDocName, setNewDocName] = useState('');
  const [newDocCategory, setNewDocCategory] = useState<WhatsAppDoc['category']>('Floor Plan');

  // Welcome Message State
  const [welcomeMessage, setWelcomeMessage] = useState(
    `Welcome to ${activeProject?.name || 'My Project'}! 🏢 I am your 24/7 Digital Sales Concierge on WhatsApp. How can I help you today?`
  );

  // Quick Action Toggles
  const [enableBrochurePdf, setEnableBrochurePdf] = useState(true);
  const [enablePriceSheet, setEnablePriceSheet] = useState(true);
  const [enableSiteVisits, setEnableSiteVisits] = useState(true);

  // Live WhatsApp Simulator State
  const [inputQuery, setInputQuery] = useState('');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: 'msg-1',
      sender: 'ai',
      text: `Hello! 👋 Welcome to ${activeProject.name}. I am your 24/7 Automated Sales Concierge on WhatsApp.\n\nI can answer questions on flat prices, layout plans, location details, and book site visits instantly.`,
      timestamp: '10:00 AM',
      actionButtons: [
        { label: '💰 Price Sheet', action: 'price' },
        { label: '📄 Download Brochure PDF', action: 'brochure' },
        { label: '📅 Book Site Visit', action: 'visit' }
      ]
    },
    {
      id: 'msg-2',
      sender: 'user',
      text: 'Hi, what is the starting price for a 3 BHK apartment?',
      timestamp: '10:02 AM'
    },
    {
      id: 'msg-3',
      sender: 'ai',
      text: `Unit pricing for 3 BHK Luxury Sky Suites at ${activeProject.name}:\n\n• 3 BHK (1,850 sq.ft) starting at ₹1.28 Crore\n• Includes 2 Dedicated Parking Spots & Clubhouse Access\n• Pre-approved for 80% home loans with HDFC & ICICI Bank.`,
      timestamp: '10:02 AM',
      pdfAttachment: { name: `${activeProject.name}_Master_PriceSheet_Q3.pdf`, size: '2.8 MB' },
      actionButtons: [
        { label: '📅 Schedule Visit for Tomorrow', action: 'visit' },
        { label: '📞 Speak to Sales Team', action: 'call' }
      ]
    }
  ]);

  useEffect(() => {
    async function loadConfig() {
      const cfg = await apiService.getWhatsAppConfig(activeTenant?.id);
      if (cfg) {
        if (cfg.phone_number !== undefined) {
          const clean = sanitizePhoneInput(cfg.phone_number || '');
          setPhoneNumber(clean || (cfg.phone_number || '').trim());
        }
        if (cfg.business_display_name) setBusinessDisplayName(cfg.business_display_name);
        if (cfg.welcome_message) setWelcomeMessage(cfg.welcome_message);
      }
    }
    loadConfig();
  }, [activeTenant?.id]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleSaveProfile = async () => {
    setProfilePhoneError(null);
    const phoneRes = validatePhone(tempPhone, { required: true, label: 'WhatsApp Business Number' });
    if (!phoneRes.valid) {
      setProfilePhoneError(phoneRes.error || 'Enter a valid phone number.');
      return;
    }

    setPhoneNumber(phoneRes.normalized);
    setBusinessDisplayName(tempName);
    setIsEditProfileOpen(false);

    await apiService.saveWhatsAppConfig({
      tenant_id: activeTenant?.id || 'tenant_default',
      phone_number: phoneRes.normalized,
      business_display_name: tempName,
      welcome_message: welcomeMessage
    });

    setWaActionFeedback({
      actionType: 'updated',
      title: 'WhatsApp Business Profile Updated!',
      subtitle: 'All WhatsApp buttons, widgets, and buyer links now route exclusively to your saved number.',
      details: [
        { label: 'Phone Number', value: phoneRes.normalized },
        { label: 'WhatsApp Route', value: `wa.me/${formatWhatsAppDigits(phoneRes.normalized)}` },
        { label: 'Display Name', value: tempName },
      ],
    });
  };

  const handleSaveAutomationSettings = async () => {
    if (!phoneNumber.trim()) {
      setTempPhone('');
      setTempName(businessDisplayName);
      setProfilePhoneError('Please enter your WhatsApp Business phone number first.');
      setIsEditProfileOpen(true);
      return;
    }

    await apiService.saveWhatsAppConfig({
      tenant_id: activeTenant?.id || 'tenant_default',
      phone_number: phoneNumber,
      business_display_name: businessDisplayName,
      welcome_message: welcomeMessage,
    });

    setWaActionFeedback({
      actionType: 'updated',
      title: 'WhatsApp Automation Saved!',
      subtitle: 'Your welcome greeting and WhatsApp routing settings are updated live.',
      details: [
        { label: 'Target Number', value: phoneNumber },
        { label: 'Display Name', value: businessDisplayName },
      ],
    });
  };

  const handleToggleDoc = (docId: string) => {
    setDocuments(prev => prev.map(d => d.id === docId ? { ...d, autoShareEnabled: !d.autoShareEnabled } : d));
  };

  const handleUploadDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDocName.trim()) return;

    const newDoc: WhatsAppDoc = {
      id: `wdoc-${Date.now()}`,
      name: newDocName.endsWith('.pdf') ? newDocName : `${newDocName}.pdf`,
      category: newDocCategory,
      size: `${(Math.random() * 5 + 1).toFixed(1)} MB`,
      autoShareEnabled: true
    };

    setDocuments(prev => [newDoc, ...prev]);
    setNewDocName('');
    setIsUploadModalOpen(false);
    setWaActionFeedback({
      actionType: 'created',
      title: 'WhatsApp Document Added!',
      subtitle: `"${newDoc.name}" added to the WhatsApp Auto-Share Vault.`,
      details: [
        { label: 'Document', value: newDoc.name },
        { label: 'Category', value: newDoc.category },
      ],
    });
  };

  const handleSendMessage = (textToSend?: string) => {
    const query = textToSend || inputQuery;
    if (!query.trim()) return;

    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setChatMessages(prev => [...prev, userMsg]);
    if (!textToSend) setInputQuery('');

    // Generate AI Automated Q&A Response
    setTimeout(() => {
      let aiText = '';
      let pdfAtt;
      let buttons;

      const lower = query.toLowerCase();

      if (lower.includes('price') || lower.includes('cost') || lower.includes('rate') || lower.includes('payment')) {
        aiText = `Here is the current price breakdown for ${activeProject.name}:\n\n• 2 BHK (1,350 sq.ft): ₹88.5 Lakhs\n• 3 BHK (1,850 sq.ft): ₹1.28 Crore\n• 4 BHK Penthouse (2,400 sq.ft): ₹1.85 Crore\n\nFlexi 10:90 payment plans available with leading bank approvals.`;
        pdfAtt = { name: `${activeProject.name}_Master_PriceSheet_Q3.pdf`, size: '2.8 MB' };
        buttons = [
          { label: '📅 Schedule Site Visit', action: 'visit' },
          { label: '📍 View Google Maps Pin', action: 'location' }
        ];
      } else if (lower.includes('visit') || lower.includes('book') || lower.includes('tour') || lower.includes('see')) {
        aiText = `Awesome! 🚀 I have reserved a priority site visit slot for you at ${activeProject.name}.\n\n📅 Date: Tomorrow @ 03:00 PM\n👤 Escort: Assigned Senior Sales Executive\n📍 Site Office: Sector 62, Golf Course Ext. Road, Gurugram.`;
        buttons = [
          { label: '✅ Confirm Booking', action: 'confirm' },
          { label: '🔄 Change Time Slot', action: 'reschedule' }
        ];
      } else if (lower.includes('brochure') || lower.includes('pdf') || lower.includes('details')) {
        aiText = `I've attached the official high-resolution brochure for ${activeProject.name} featuring 3D floor plans, architectural specs, and amenity list!`;
        pdfAtt = { name: `${activeProject.name}_Official_Brochure.pdf`, size: '18.5 MB' };
        buttons = [
          { label: '💰 Check Price Sheet', action: 'price' },
          { label: '📅 Book Site Visit', action: 'visit' }
        ];
      } else if (lower.includes('location') || lower.includes('map') || lower.includes('where') || lower.includes('address')) {
        aiText = `📍 ${activeProject.name} Location Highlights:\n\n• Prime location: Sector 62, Golf Course Ext. Road\n• 5 mins from Rapid Metro Station\n• 15 mins to Cyber City & IGI Airport\n• Top schools & hospitals within 2 km radius.`;
        buttons = [
          { label: '📄 Get Brochure PDF', action: 'brochure' },
          { label: '📅 Book Site Visit', action: 'visit' }
        ];
      } else {
        aiText = `Thank you for contacting ${activeProject.name}! I am synchronized with our digital sales repository.\n\nWould you like me to share flat pricing, send the brochure PDF, or book a site visit tour with our sales manager?`;
        buttons = [
          { label: '💰 Price Sheet', action: 'price' },
          { label: '📄 Brochure PDF', action: 'brochure' },
          { label: '📅 Book Site Visit', action: 'visit' }
        ];
      }

      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: aiText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        pdfAttachment: pdfAtt,
        actionButtons: buttons
      };

      setChatMessages(prev => [...prev, aiMsg]);
    }, 600);
  };

  const handleCopyWebhook = () => {
    navigator.clipboard.writeText(`https://api.propsales.ai/v1/whatsapp/webhook/${activeProject.id}`);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  return (
    <div className="p-3 sm:p-4 md:p-6 w-full space-y-6 animate-in fade-in transition-colors">

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 right-8 z-50 px-4 py-3 rounded-2xl bg-emerald-600 text-white font-bold text-xs flex items-center gap-2 shadow-2xl animate-in slide-in-from-top-4">
          <Check className="w-5 h-5 text-white" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-4 sm:p-6 rounded-2xl bg-gradient-to-r from-emerald-950 via-slate-900 to-teal-950 text-white shadow-xl border border-emerald-900/50">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <MessageSquare className="w-5 h-5 text-emerald-400 shrink-0" />
            <span className="text-xs font-bold text-emerald-300 uppercase tracking-wider">
              WhatsApp Business Digital Sales Assistant
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">24/7 WhatsApp Automated Q&A Concierge</h1>
          <p className="text-xs text-emerald-100/80 mt-1 max-w-2xl">
            Allow buyers to ask questions, download official price sheets & brochures, and schedule site visit bookings directly on WhatsApp.
          </p>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <button
            onClick={() => {
              setTempPhone(phoneNumber);
              setTempName(businessDisplayName);
              setIsEditProfileOpen(true);
            }}
            className="flex-1 md:flex-none justify-center px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs flex items-center gap-2 shadow-md transition"
          >
            <Edit3 className="w-4 h-4 shrink-0" /> Edit Profile
          </button>
        </div>
      </div>

      {/* Main Grid: Builder Controls (Left) & WhatsApp Phone Simulator (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* Left Column: Account Setup & Automation Settings (7 cols) */}
        <div className="lg:col-span-7 space-y-6">

          {/* Card 1: WhatsApp Business Connection */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-emerald-500" /> WhatsApp Business Account Profile
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Official WhatsApp Business number linked to your project.</p>
              </div>
              <button
                onClick={() => setIsQrModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold text-xs border border-emerald-200 dark:border-emerald-500/20 hover:bg-emerald-100 transition"
              >
                <QrCode className="w-3.5 h-3.5" /> Re-scan QR Code
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Connected WhatsApp Number</span>
                {phoneNumber ? (
                  <div className="space-y-1.5">
                    <p className="font-extrabold text-slate-900 dark:text-white flex items-center gap-2 text-sm">
                      <span>+{formatWhatsAppDigits(phoneNumber) || phoneNumber}</span>
                      <span className="px-1.5 py-0.2 rounded text-[10px] bg-emerald-500/20 text-emerald-500 font-bold">Active</span>
                    </p>
                    <a
                      href={buildWhatsAppUrl(phoneNumber, 'Hello! Testing WhatsApp concierge routing.') || '#'}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline"
                    >
                      Test Live WhatsApp Link (wa.me/{formatWhatsAppDigits(phoneNumber)}) →
                    </a>
                  </div>
                ) : (
                  <p className="font-bold text-amber-600 dark:text-amber-400 text-xs">
                    Not configured — Click &quot;Edit Profile&quot; to set your number
                  </p>
                )}
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">WhatsApp Display Name</span>
                <p className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 text-xs truncate">
                  <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span className="truncate">{businessDisplayName}</span>
                </p>
              </div>
            </div>

            {/* Webhook Endpoint Box */}
            <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs flex items-center justify-between gap-2">
              <div className="truncate">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">WhatsApp Webhook Endpoint</span>
                <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300 truncate block">
                  https://api.propsales.ai/v1/whatsapp/webhook/{activeProject.id}
                </span>
              </div>
              <button
                onClick={handleCopyWebhook}
                className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-bold shrink-0 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-1"
              >
                <Copy className="w-3.5 h-3.5" />
                {isCopied ? 'Copied!' : 'Copy'}
              </button>
            </div>
          </div>

          {/* Card 2: WhatsApp Auto-Share Documents Vault */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <FileText className="w-4 h-4 text-brand-500" /> WhatsApp Auto-Sharing Document Vault
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Documents that the WhatsApp Assistant automatically attaches and sends to buyers upon request.
                </p>
              </div>
              <button
                onClick={() => setIsUploadModalOpen(true)}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs shadow-md transition"
              >
                <UploadCloud className="w-4 h-4" /> Upload Document
              </button>
            </div>

            <div className="space-y-2">
              {documents.map(doc => (
                <div
                  key={doc.id}
                  className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-3 truncate">
                    <div className="w-8 h-8 rounded-lg bg-red-500/10 text-red-500 flex items-center justify-center font-bold text-xs shrink-0">
                      PDF
                    </div>
                    <div className="truncate">
                      <span className="font-bold text-slate-900 dark:text-white block truncate">{doc.name}</span>
                      <span className="text-slate-400 text-[10px]">{doc.category} • {doc.size}</span>
                    </div>
                  </div>

                  <label className="flex items-center gap-2 cursor-pointer shrink-0">
                    <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">Auto-share</span>
                    <input
                      type="checkbox"
                      checked={doc.autoShareEnabled}
                      onChange={() => handleToggleDoc(doc.id)}
                      className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500 cursor-pointer"
                    />
                  </label>
                </div>
              ))}
            </div>
          </div>

          {/* Card 3: Automated Q&A & Greeting Settings */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Bot className="w-4 h-4 text-brand-500" /> Automated Greeting & Interactive Buttons
            </h2>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                Automated Welcome Message (First message sent to buyer on WhatsApp)
              </label>
              <textarea
                rows={3}
                value={welcomeMessage}
                onChange={(e) => setWelcomeMessage(e.target.value)}
                className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-850 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div className="space-y-3 pt-2">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                Enabled WhatsApp Quick Action Buttons
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <label className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between cursor-pointer">
                  <span className="font-bold text-slate-800 dark:text-slate-200">📄 PDF Brochure</span>
                  <input
                    type="checkbox"
                    checked={enableBrochurePdf}
                    onChange={(e) => setEnableBrochurePdf(e.target.checked)}
                    className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
                  />
                </label>

                <label className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between cursor-pointer">
                  <span className="font-bold text-slate-800 dark:text-slate-200">💰 Price Sheet</span>
                  <input
                    type="checkbox"
                    checked={enablePriceSheet}
                    onChange={(e) => setEnablePriceSheet(e.target.checked)}
                    className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
                  />
                </label>

                <label className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between cursor-pointer">
                  <span className="font-bold text-slate-800 dark:text-slate-200">📅 Site Visit Booking</span>
                  <input
                    type="checkbox"
                    checked={enableSiteVisits}
                    onChange={(e) => setEnableSiteVisits(e.target.checked)}
                    className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
                  />
                </label>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handleSaveAutomationSettings}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md transition"
              >
                Save Greeting & Settings
              </button>
            </div>
          </div>

        </div>

        {/* Right Column: Live Interactive WhatsApp Q&A Phone Simulator (5 cols) */}
        <div className="lg:col-span-5 space-y-3">

          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-emerald-500" /> Live WhatsApp Simulator
            </h2>
            <span className="text-[10px] text-slate-400 font-medium">Test buyer questions live below</span>
          </div>

          {/* WhatsApp Phone Mockup Container */}
          <div className="rounded-3xl border-4 border-slate-800 bg-slate-950 shadow-2xl overflow-hidden max-w-sm mx-auto">

            {/* WhatsApp Top Header Bar */}
            <div className="bg-[#075E54] text-white p-3.5 flex items-center justify-between shadow-md">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center font-bold text-sm text-white shrink-0">
                  🏢
                </div>
                <div className="truncate">
                  <div className="flex items-center gap-1">
                    <span className="font-bold text-xs tracking-tight truncate max-w-[170px]">{businessDisplayName}</span>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 fill-emerald-300/30 shrink-0" />
                  </div>
                  <span className="text-[10px] text-emerald-100/90 block">Online • Automated Assistant</span>
                </div>
              </div>

              <div className="flex items-center gap-2 text-white/80">
                <button
                  onClick={() => setChatMessages([])}
                  title="Clear Chat"
                  className="p-1 rounded-full hover:bg-white/10 transition"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* WhatsApp Wallpaper Chat Stream */}
            <div
              className="p-3 space-y-3 h-[420px] overflow-y-auto bg-[#efeae2] dark:bg-[#0b141a]"
              style={{
                backgroundImage: 'radial-gradient(rgba(0, 0, 0, 0.04) 1px, transparent 1px)',
                backgroundSize: '16px 16px'
              }}
            >
              {chatMessages.map(msg => (
                <div
                  key={msg.id}
                  className={`flex flex-col max-w-[85%] ${msg.sender === 'user' ? 'ml-auto items-end' : 'mr-auto items-start'
                    }`}
                >
                  <div
                    className={`p-3 rounded-2xl text-xs shadow-sm space-y-2 ${msg.sender === 'user'
                        ? 'bg-[#dcf8c6] dark:bg-[#005c4b] text-slate-900 dark:text-white rounded-tr-none'
                        : 'bg-white dark:bg-[#202c33] text-slate-900 dark:text-slate-100 rounded-tl-none border border-slate-200/50 dark:border-slate-700/50'
                      }`}
                  >
                    <p className="whitespace-pre-line leading-relaxed text-[11px]">{msg.text}</p>

                    {/* PDF Attachment Card inside WhatsApp */}
                    {msg.pdfAttachment && (
                      <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 mt-1">
                        <div className="flex items-center gap-2 truncate">
                          <Download className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          <div className="truncate text-[10px]">
                            <span className="font-bold block truncate">{msg.pdfAttachment.name}</span>
                            <span className="text-slate-400 block">{msg.pdfAttachment.size} • PDF Document</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Interactive Action Buttons */}
                    {msg.actionButtons && (
                      <div className="pt-1 space-y-1.5 border-t border-slate-200/60 dark:border-slate-700/60 mt-2">
                        {msg.actionButtons.map((btn, i) => (
                          <button
                            key={i}
                            onClick={() => handleSendMessage(btn.label)}
                            className="w-full py-1.5 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-emerald-700 dark:text-emerald-400 font-extrabold text-[10px] text-center transition border border-slate-200 dark:border-slate-700 shadow-xs"
                          >
                            {btn.label}
                          </button>
                        ))}
                      </div>
                    )}

                    <span className="text-[9px] text-slate-400 block text-right font-mono mt-0.5">
                      {msg.timestamp} ✓✓
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Quick Test Prompt Chips */}
            <div className="p-2 bg-slate-100 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex gap-1.5 overflow-x-auto text-[10px]">
              <button
                onClick={() => handleSendMessage('What is the price of 3 BHK?')}
                className="px-2.5 py-1 rounded-full bg-white dark:bg-slate-800 border text-slate-700 dark:text-slate-300 whitespace-nowrap hover:bg-emerald-50"
              >
                💰 Price List
              </button>
              <button
                onClick={() => handleSendMessage('Send me the PDF brochure')}
                className="px-2.5 py-1 rounded-full bg-white dark:bg-slate-800 border text-slate-700 dark:text-slate-300 whitespace-nowrap hover:bg-emerald-50"
              >
                📄 PDF Brochure
              </button>
              <button
                onClick={() => handleSendMessage('Book a site visit for Sunday')}
                className="px-2.5 py-1 rounded-full bg-white dark:bg-slate-800 border text-slate-700 dark:text-slate-300 whitespace-nowrap hover:bg-emerald-50"
              >
                📅 Book Visit
              </button>
            </div>

            {/* WhatsApp Message Input Bar */}
            <div className="p-2.5 bg-slate-100 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2">
              <input
                type="text"
                placeholder="Type a test question as a buyer..."
                value={inputQuery}
                onChange={(e) => setInputQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                className="flex-1 px-3 py-2 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none"
              />
              <button
                onClick={() => handleSendMessage()}
                className="w-8 h-8 rounded-full bg-[#075E54] text-white flex items-center justify-center hover:bg-emerald-700 transition shrink-0 shadow"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>

          </div>

        </div>

      </div>

      {/* Modal 1: Edit WhatsApp Profile Modal */}
      {isEditProfileOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Edit3 className="w-5 h-5 text-emerald-500" /> Edit WhatsApp Business Profile
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  WhatsApp Business Phone Number
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={sanitizePhoneInput(tempPhone)}
                  onKeyDown={blockNonPhoneKeyDown}
                  onChange={(e) => {
                    setProfilePhoneError(null);
                    setTempPhone(sanitizePhoneInput(e.target.value));
                  }}
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold text-slate-900 dark:text-white"
                  placeholder="Enter 10-digit WhatsApp number (e.g. 9876543210)"
                />
                {profilePhoneError && (
                  <p className="text-[11px] font-semibold text-rose-600 dark:text-[#FF453A] mt-1">
                    {profilePhoneError}
                  </p>
                )}
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  WhatsApp Display Name
                </label>
                <input
                  type="text"
                  value={tempName}
                  onChange={(e) => setTempName(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold text-slate-900 dark:text-white"
                  placeholder="Prestige Grand Pinnacle Official Concierge"
                />
              </div>
            </div>

            <div className="flex gap-2 justify-end pt-2">
              <button
                onClick={() => setIsEditProfileOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveProfile}
                className="px-6 py-2 rounded-xl bg-emerald-600 text-white font-bold text-xs shadow-md hover:bg-emerald-500"
              >
                Save Profile Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 2: Upload WhatsApp Knowledge Document Modal */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleUploadDoc} className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <UploadCloud className="w-5 h-5 text-brand-500" /> Upload Document to WhatsApp Vault
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Target Project</label>
                <select
                  value={activeProject.id}
                  onChange={(e) => {
                    const sel = projects.find(p => p.id === e.target.value);
                    if (sel) setActiveProject(sel);
                  }}
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold text-slate-900 dark:text-white"
                >
                  {projects.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.city})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Document Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Prestige_Tower_A_Floor_Plan.pdf"
                  value={newDocName}
                  onChange={(e) => setNewDocName(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Document Category</label>
                <select
                  value={newDocCategory}
                  onChange={(e) => setNewDocCategory(e.target.value as WhatsAppDoc['category'])}
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-slate-900 dark:text-white"
                >
                  <option value="Brochure">Brochure PDF</option>
                  <option value="Price Sheet">Master Price Sheet</option>
                  <option value="Floor Plan">3D Floor Plan</option>
                  <option value="RERA Certificate">RERA Certificate</option>
                  <option value="Bank Loan Info">Bank Loan Schemes</option>
                </select>
              </div>
            </div>

            <div className="flex gap-2 justify-end pt-2">
              <button
                type="button"
                onClick={() => setIsUploadModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2 rounded-xl bg-brand-600 text-white font-bold text-xs shadow-md hover:bg-brand-500"
              >
                Add Document
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal 3: QR Code Connection Modal Mock */}
      {isQrModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-2xl text-center space-y-4">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Link WhatsApp Business API</h3>
            <p className="text-xs text-slate-500">Scan this QR code from your builder WhatsApp Business phone app.</p>

            <div className="w-48 h-48 mx-auto bg-slate-100 dark:bg-slate-800 rounded-2xl p-4 border border-slate-300 dark:border-slate-700 flex items-center justify-center">
              <QrCode className="w-36 h-36 text-slate-800 dark:text-slate-200" />
            </div>

            <div className="flex gap-2 justify-center pt-2">
              <button
                onClick={() => setIsQrModalOpen(false)}
                className="px-6 py-2 rounded-xl bg-emerald-600 text-white font-bold text-xs shadow-md"
              >
                Done / Connected
              </button>
            </div>
          </div>
        </div>
      )}

      <ActionFeedbackModal
        feedback={waActionFeedback}
        onClose={() => setWaActionFeedback(null)}
      />

    </div>
  );
};
