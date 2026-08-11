import React, { useState } from 'react';
import {
  Palette,
  CheckCircle2,
  Copy,
  Sparkles,
  MessageSquare,
  Mic,
  Compass,
  CalendarCheck,
  Save,
  Edit3,
  Check,
  Bot,
  ExternalLink
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { WidgetThemeColor, WidgetConfig } from '../../types';

export const WidgetSettings: React.FC = () => {
  const { widgetConfig, updateWidgetConfig, activeTenant } = useApp();
  const [draftConfig, setDraftConfig] = useState<WidgetConfig>(widgetConfig);
  const [copied, setCopied] = useState(false);
  const [saveToast, setSaveToast] = useState(false);
  const [isEditing, setIsEditing] = useState(true);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // Sync draft state with stored widgetConfig on initial mount or saved updates
  React.useEffect(() => {
    setDraftConfig(widgetConfig);
  }, [widgetConfig]);

  const handleOpenBuyerWidgetTab = () => {
    if (typeof window !== 'undefined') {
      const url = `${window.location.origin}${window.location.pathname}?role=buyer`;
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  const themeColors: { id: WidgetThemeColor; name: string; hex: string; bgClass: string }[] = [
    { id: 'brand', name: 'Brand Blue', hex: '#0284c7', bgClass: 'bg-sky-600' },
    { id: 'gold', name: 'Royal Gold', hex: '#d97706', bgClass: 'bg-amber-600' },
    { id: 'emerald', name: 'Emerald Luxe', hex: '#059669', bgClass: 'bg-emerald-600' },
    { id: 'obsidian', name: 'Midnight Slate', hex: '#334155', bgClass: 'bg-slate-700' },
    { id: 'violet', name: 'Violet Spark', hex: '#7c3aed', bgClass: 'bg-violet-600' },
    { id: 'rose', name: 'Rose Gold', hex: '#e11d48', bgClass: 'bg-rose-600' }
  ];

  const embedCodeSnippet = `<!-- PropSales AI Floating Widget Embed Code -->
<script 
  src="https://cdn.propsales.ai/widget.v1.js" 
  data-tenant-id="${activeTenant.id}"
  data-theme="${draftConfig.themeColor}"
  data-position="${draftConfig.position}"
  async>
</script>`;

  const handleCopyCode = () => {
    navigator.clipboard.writeText(embedCodeSnippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveClick = () => {
    setShowConfirmModal(true);
  };

  const handleConfirmSave = () => {
    updateWidgetConfig(draftConfig);
    setShowConfirmModal(false);
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 3000);
  };

  return (
    <div className="p-4 md:p-6 w-full space-y-6 animate-in fade-in transition-colors">
      
      {/* Save Confirmation Toast */}
      {saveToast && (
        <div className="fixed top-20 right-8 z-50 px-4 py-3 rounded-2xl bg-emerald-600 text-white font-bold text-xs flex items-center gap-2 shadow-2xl animate-in slide-in-from-top-4">
          <CheckCircle2 className="w-5 h-5 text-white" />
          <span>Widget configuration saved & deployed live to tenant website!</span>
        </div>
      )}

      {/* Header with Save & Edit Controls */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Palette className="w-5 h-5 text-brand-500 dark:text-brand-400" />
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Widget Branding & Configuration
            </span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Custom Floating AI Widget Customizer
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Style your web assistant widget to match your builder brand identity, configure features, and grab your 1-click embed code.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            onClick={handleOpenBuyerWidgetTab}
            title="Open Buyer Showcase & AI Widget in a new tab"
            className="h-10 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-extrabold text-xs border border-slate-700/80 shadow-md inline-flex items-center justify-center gap-2 transition cursor-pointer shrink-0"
          >
            <Bot className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Experience Buyer AI Widget</span>
            <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          </button>

          <button
            onClick={() => setIsEditing(!isEditing)}
            className={`h-10 px-4 rounded-xl text-xs font-extrabold border inline-flex items-center justify-center gap-2 transition shrink-0 ${
              isEditing
                ? 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700'
                : 'bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 border-brand-200 dark:border-brand-500/30'
            }`}
          >
            <Edit3 className="w-4 h-4 shrink-0" />
            <span>{isEditing ? 'Editing Mode' : 'Edit Options'}</span>
          </button>

          <button
            onClick={handleSaveClick}
            className="h-10 px-5 rounded-xl bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 text-white font-extrabold text-xs shadow-lg shadow-brand-500/25 inline-flex items-center justify-center gap-2 transition cursor-pointer shrink-0"
          >
            <Save className="w-4 h-4 shrink-0" />
            <span>Save & Deploy Live</span>
          </button>
        </div>
      </div>

      {/* Grid: Config Controls & Live Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Form Controls (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Theme Palette Card */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Primary Theme Color Palette</h2>

            <div className="grid grid-cols-3 gap-3">
              {themeColors.map(color => {
                const isSelected = draftConfig.themeColor === color.id;
                return (
                  <button
                    key={color.id}
                    disabled={!isEditing}
                    onClick={() => setDraftConfig(prev => ({ ...prev, themeColor: color.id, primaryHex: color.hex }))}
                    className={`p-3 rounded-xl border text-left flex items-center gap-3 transition ${
                      isSelected
                        ? 'border-brand-500 bg-brand-50/50 dark:bg-slate-850 ring-2 ring-brand-500/30'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className={`w-6 h-6 rounded-full ${color.bgClass} flex items-center justify-center text-white shrink-0`}>
                      {isSelected && <Check className="w-3.5 h-3.5" />}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white">{color.name}</p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">{color.hex}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Text & Labels Customizer Card */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">AI Assistant Identity & Greeting</h2>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Assistant Display Name
                </label>
                <input
                  type="text"
                  disabled={!isEditing}
                  value={draftConfig.agentName}
                  onChange={(e) => setDraftConfig(prev => ({ ...prev, agentName: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white font-bold focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Initial Greeting Message
                </label>
                <textarea
                  rows={2}
                  disabled={!isEditing}
                  value={draftConfig.greetingText}
                  onChange={(e) => setDraftConfig(prev => ({ ...prev, greetingText: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
            </div>
          </div>

          {/* Feature Toggles Card */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Enabled Buyer Features</h2>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 cursor-pointer">
                <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-brand-500" /> Interactive Sales Chat
                </span>
                <input
                  type="checkbox"
                  checked={draftConfig.enabledFeatures.chat}
                  onChange={(e) => setDraftConfig(prev => ({
                    ...prev,
                    enabledFeatures: { ...prev.enabledFeatures, chat: e.target.checked }
                  }))}
                  className="w-4 h-4 accent-brand-500 rounded"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 cursor-pointer">
                <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                  <Mic className="w-4 h-4 text-amber-500" /> ElevenLabs Voice
                </span>
                <input
                  type="checkbox"
                  checked={draftConfig.enabledFeatures.voice}
                  onChange={(e) => setDraftConfig(prev => ({
                    ...prev,
                    enabledFeatures: { ...prev.enabledFeatures, voice: e.target.checked }
                  }))}
                  className="w-4 h-4 accent-brand-500 rounded"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 cursor-pointer">
                <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                  <Compass className="w-4 h-4 text-purple-500" /> Flat Recommender
                </span>
                <input
                  type="checkbox"
                  checked={draftConfig.enabledFeatures.recommend}
                  onChange={(e) => setDraftConfig(prev => ({
                    ...prev,
                    enabledFeatures: { ...prev.enabledFeatures, recommend: e.target.checked }
                  }))}
                  className="w-4 h-4 accent-brand-500 rounded"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 cursor-pointer">
                <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                  <CalendarCheck className="w-4 h-4 text-emerald-500" /> Site Visit Booking
                </span>
                <input
                  type="checkbox"
                  checked={draftConfig.enabledFeatures.booking}
                  onChange={(e) => setDraftConfig(prev => ({
                    ...prev,
                    enabledFeatures: { ...prev.enabledFeatures, booking: e.target.checked }
                  }))}
                  className="w-4 h-4 accent-brand-500 rounded"
                />
              </label>
            </div>
          </div>

          {/* Embed Code Card */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">1-Click Website Embed Script</h2>
              <button
                onClick={handleCopyCode}
                className="px-3 py-1.5 rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400 font-bold text-xs border border-brand-500/20 flex items-center gap-1.5 hover:bg-brand-500/20 transition"
              >
                {copied ? <CheckCircle2 className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copied to Clipboard!' : 'Copy Script Tag'}
              </button>
            </div>

            <pre className="p-4 rounded-xl bg-slate-950 text-slate-300 font-mono text-[11px] overflow-x-auto border border-slate-800">
              <code>{embedCodeSnippet}</code>
            </pre>
          </div>

        </div>

        {/* Right Column: Live Mockup Widget Preview (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="sticky top-24 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-500" /> Draft Live Preview
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold">Pre-deployment</span>
            </div>

            {/* Simulated Floating Chat Window */}
            {(() => {
              const previewTheme = themeColors.find(c => c.id === draftConfig.themeColor) || themeColors[0];
              return (
                <div className="w-full h-[450px] rounded-2xl bg-slate-950 border border-slate-800 shadow-2xl flex flex-col justify-between overflow-hidden">
                  <div className="p-4 flex items-center gap-3 text-white" style={{ backgroundColor: previewTheme.hex }}>
                    <div className="w-9 h-9 rounded-xl bg-white/20 border border-white/30 flex items-center justify-center text-amber-300">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-extrabold text-xs text-white">{draftConfig.agentName}</p>
                      <p className="text-[10px] text-white/80">Prestige Grand Pinnacle</p>
                    </div>
                  </div>

                  <div className="p-4 space-y-3 overflow-y-auto flex-1 text-xs">
                    <div className="p-3 rounded-xl bg-slate-900 text-slate-200 border border-slate-800 max-w-[85%]">
                      {draftConfig.greetingText}
                    </div>
                    <div className="p-3 rounded-xl text-white max-w-[85%] ml-auto text-right font-medium" style={{ backgroundColor: previewTheme.hex }}>
                      What is the price of a 3 BHK in Prestige Grand Pinnacle?
                    </div>
                    <div className="p-3 rounded-xl bg-slate-900 text-slate-200 border border-slate-800 max-w-[85%]">
                      Pricing for 3 BHK (1,850 sq.ft) starts at ₹1.28 Crore with flexi payment options available.
                    </div>
                  </div>

                  <div className="p-3 border-t border-slate-800 bg-slate-900/90 flex gap-2">
                    <input
                      type="text"
                      readOnly
                      placeholder="Type buyer question..."
                      className="flex-1 px-3 py-1.5 rounded-xl bg-slate-950 text-xs text-slate-400 border border-slate-800"
                    />
                    <button className="px-3 py-1.5 rounded-xl text-white text-xs font-bold" style={{ backgroundColor: previewTheme.hex }}>
                      Send
                    </button>
                  </div>
                </div>
              );
            })()}

          </div>
        </div>

      </div>

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-2xl space-y-4 animate-in zoom-in-95">
            <div className="flex items-center gap-3 text-amber-500">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
                <Save className="w-5 h-5 text-amber-500" />
              </div>
              <div>
                <h3 className="font-extrabold text-base text-slate-900 dark:text-white">Confirm Live Deployment</h3>
                <p className="text-xs text-slate-500">Deploy branding changes live to your buyer AI widget?</p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Assistant Name:</span>
                <span className="font-bold text-slate-900 dark:text-white">{draftConfig.agentName}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Theme Palette:</span>
                <span className="font-bold text-brand-500 capitalize">{draftConfig.themeColor} ({draftConfig.primaryHex})</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Greeting Text:</span>
                <span className="font-medium text-slate-300 truncate max-w-[200px]">{draftConfig.greetingText}</span>
              </div>
            </div>

            <p className="text-xs text-slate-400">
              Are you sure you want to save and deploy these changes? Your live buyer widget will update instantly across all active sessions.
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setShowConfirmModal(false)}
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmSave}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 text-white font-extrabold text-xs shadow-lg shadow-brand-500/25 transition cursor-pointer"
              >
                Yes, Deploy Live
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
