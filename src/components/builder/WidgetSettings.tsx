import React, { useState, useRef } from 'react';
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
  Bot,
  ExternalLink,
  AlertCircle
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { WidgetConfig } from '../../types';
import {
  getContrastTextColor,
  hexToHsv,
  hexToRgb,
  hsvToHex,
  rgbToHex,
  rgbToHsv,
  HsvColor,
} from '../../lib/validators';
import { ActionFeedbackModal, ActionFeedbackData } from '../ui/ActionFeedbackModal';

export const WidgetSettings: React.FC = () => {
  const { widgetConfig, updateWidgetConfig, activeTenant, activeProject } = useApp();
  const [draftConfig, setDraftConfig] = useState<WidgetConfig>(widgetConfig);
  const [hsv, setHsv] = useState<HsvColor>(() => hexToHsv(widgetConfig.primaryHex || '#0284c7'));
  const [copied, setCopied] = useState(false);
  const [isEditing, setIsEditing] = useState(true);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<ActionFeedbackData | null>(null);
  const svCanvasRef = useRef<HTMLDivElement>(null);
  const hueBarRef = useRef<HTMLDivElement>(null);
  const isDraggingSv = useRef(false);
  const isDraggingHue = useRef(false);

  // Sync draft state with stored widgetConfig on initial mount or saved updates
  React.useEffect(() => {
    setDraftConfig(widgetConfig);
    if (/^#[0-9A-Fa-f]{6}$/.test(widgetConfig.primaryHex || '')) {
      setHsv(hexToHsv(widgetConfig.primaryHex));
    }
  }, [widgetConfig]);

  const handleOpenBuyerWidgetTab = () => {
    if (typeof window !== 'undefined') {
      const url = `${window.location.origin}${window.location.pathname}?role=buyer`;
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  const resolvedDraftHex = /^#[0-9A-Fa-f]{6}$/.test(draftConfig.primaryHex || '')
    ? draftConfig.primaryHex.toUpperCase()
    : hsvToHex(hsv.h, hsv.s, hsv.v);
  const currentRgb = hexToRgb(resolvedDraftHex);

  const applyHsvColor = (nextHsv: HsvColor) => {
    if (!isEditing) return;
    setHsv(nextHsv);
    const nextHex = hsvToHex(nextHsv.h, nextHsv.s, nextHsv.v);
    setDraftConfig(prev => ({
      ...prev,
      themeColor: 'custom',
      primaryHex: nextHex,
    }));
  };

  const updateSvFromPointer = (clientX: number, clientY: number) => {
    const el = svCanvasRef.current;
    if (!el || !isEditing) return;
    const rect = el.getBoundingClientRect();
    const xRatio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    const yRatio = Math.max(0, Math.min(1, (clientY - rect.top) / Math.max(1, rect.height)));
    const s = Math.round(xRatio * 100);
    const v = Math.round((1 - yRatio) * 100);
    applyHsvColor({ h: hsv.h, s, v });
  };

  const updateHueFromPointer = (clientX: number) => {
    const el = hueBarRef.current;
    if (!el || !isEditing) return;
    const rect = el.getBoundingClientRect();
    const xRatio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    const h = Math.min(359, Math.max(0, Math.round(xRatio * 359)));
    applyHsvColor({ h, s: hsv.s, v: hsv.v });
  };

  const embedCodeSnippet = `<!-- PropSales AI Floating Widget Embed Code -->
<script 
  src="https://cdn.propsales.ai/widget.v1.js" 
  data-tenant-id="${activeTenant.id}"
  data-theme="${draftConfig.themeColor}"
  data-color="${resolvedDraftHex}"
  data-position="${draftConfig.position}"
  async>
</script>`;

  const handleCopyCode = () => {
    navigator.clipboard.writeText(embedCodeSnippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveClick = () => {
    setSaveError(null);
    setShowConfirmModal(true);
  };

  const handleConfirmSave = async () => {
    setSaving(true);
    setSaveError(null);
    try {
      const normalizedConfig: WidgetConfig = {
        ...draftConfig,
        primaryHex: resolvedDraftHex,
      };
      const saved = await updateWidgetConfig(normalizedConfig);
      setShowConfirmModal(false);
      const enabledList = Object.entries(saved.enabledFeatures || {})
        .filter(([, v]) => Boolean(v))
        .map(([k]) => k)
        .join(', ');
      setActionFeedback({
        actionType: 'updated',
        title: 'Widget Configuration Saved!',
        subtitle: 'All branding, greeting, and feature changes are saved in the database and active live on your buyer widget.',
        details: [
          { label: 'AI Assistant', value: saved.agentName },
          { label: 'Theme Palette', value: `${saved.themeColor} (${saved.primaryHex})` },
          { label: 'Position', value: saved.position === 'bottom-right' ? 'Bottom Right' : 'Bottom Left' },
          { label: 'Enabled Modules', value: enabledList || 'None' },
        ],
        primaryLabel: 'Okay, Got It',
      });
    } catch (err: any) {
      setSaveError(err?.message || 'Failed to save widget configuration to database. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-4 md:p-6 w-full space-y-6 animate-in fade-in transition-colors">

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
          
          {/* Direct Interactive Color Spectrum Grid Card */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Palette className="w-4 h-4 text-brand-500" /> AI Widget Direct Color Grid
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Click or drag anywhere on the spectrum grid and hue bar for any color permutation, or fine-tune RGB / Hex directly.
                </p>
              </div>
              <span
                className="px-3 py-1 rounded-full text-[11px] font-mono font-bold border border-slate-200 dark:border-slate-700 shadow-xs"
                style={{ backgroundColor: resolvedDraftHex, color: getContrastTextColor(resolvedDraftHex) }}
              >
                {resolvedDraftHex}
              </span>
            </div>

            {/* 2D Direct Saturation x Brightness Color Grid */}
            <div
              ref={svCanvasRef}
              onPointerDown={(e) => {
                if (!isEditing) return;
                isDraggingSv.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                updateSvFromPointer(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (!isDraggingSv.current) return;
                updateSvFromPointer(e.clientX, e.clientY);
              }}
              onPointerUp={(e) => {
                isDraggingSv.current = false;
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                }
              }}
              className={`relative w-full h-52 rounded-2xl overflow-hidden select-none border border-slate-200 dark:border-slate-700 touch-none ${isEditing ? 'cursor-crosshair' : 'opacity-60 cursor-not-allowed'}`}
              style={{ backgroundColor: `hsl(${hsv.h}, 100%, 50%)` }}
            >
              <div
                className="absolute inset-0"
                style={{ background: 'linear-gradient(to right, #ffffff, rgba(255,255,255,0))' }}
              />
              <div
                className="absolute inset-0"
                style={{ background: 'linear-gradient(to top, #000000, rgba(0,0,0,0))' }}
              />
              {/* Draggable Picker Thumb */}
              <div
                className="absolute w-5 h-5 -ml-2.5 -mt-2.5 rounded-full border-2 border-white shadow-[0_0_0_1.5px_rgba(15,23,42,0.85),0_4px_10px_rgba(0,0,0,0.4)] pointer-events-none"
                style={{
                  left: `${hsv.s}%`,
                  top: `${100 - hsv.v}%`,
                  backgroundColor: resolvedDraftHex,
                }}
              />
            </div>

            {/* Continuous Full-Spectrum Hue Slider Bar (0 - 360 deg) */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <span>Hue Spectrum ({hsv.h}°)</span>
                <span>Sat {hsv.s}% • Brightness {hsv.v}%</span>
              </div>
              <div
                ref={hueBarRef}
                onPointerDown={(e) => {
                  if (!isEditing) return;
                  isDraggingHue.current = true;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  updateHueFromPointer(e.clientX);
                }}
                onPointerMove={(e) => {
                  if (!isDraggingHue.current) return;
                  updateHueFromPointer(e.clientX);
                }}
                onPointerUp={(e) => {
                  isDraggingHue.current = false;
                  if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                    e.currentTarget.releasePointerCapture(e.pointerId);
                  }
                }}
                className={`relative w-full h-5 rounded-full border border-slate-200 dark:border-slate-700 select-none touch-none ${isEditing ? 'cursor-ew-resize' : 'opacity-60 cursor-not-allowed'}`}
                style={{
                  background: 'linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)',
                }}
              >
                <div
                  className="absolute top-1/2 -translate-y-1/2 -ml-3 w-6 h-6 rounded-full border-2 border-white shadow-[0_0_0_1.5px_rgba(15,23,42,0.8)] pointer-events-none"
                  style={{
                    left: `${(hsv.h / 360) * 100}%`,
                    backgroundColor: `hsl(${hsv.h}, 100%, 50%)`,
                  }}
                />
              </div>
            </div>

            {/* Direct Hex & R/G/B Channel Permutation Controls */}
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-5 gap-2.5 items-end">
              <div className="col-span-2">
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Hex Color</label>
                <div className="flex items-center gap-2">
                  <div
                    className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700 shrink-0 shadow-xs"
                    style={{ backgroundColor: resolvedDraftHex }}
                  />
                  <input
                    type="text"
                    disabled={!isEditing}
                    maxLength={7}
                    value={draftConfig.primaryHex}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDraftConfig(prev => ({
                        ...prev,
                        themeColor: 'custom',
                        primaryHex: val,
                      }));
                      if (/^#[0-9A-Fa-f]{6}$/.test(val)) {
                        setHsv(hexToHsv(val));
                      }
                    }}
                    placeholder="#0284C7"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-mono text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
              </div>

              {(['r', 'g', 'b'] as const).map((channel) => (
                <div key={channel}>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                    {channel.toUpperCase()} (0-255)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={255}
                    disabled={!isEditing}
                    value={currentRgb[channel]}
                    onChange={(e) => {
                      const num = Math.max(0, Math.min(255, Number(e.target.value) || 0));
                      const nextRgb = { ...currentRgb, [channel]: num };
                      const nextHex = rgbToHex(nextRgb.r, nextRgb.g, nextRgb.b);
                      setHsv(rgbToHsv(nextRgb.r, nextRgb.g, nextRgb.b));
                      setDraftConfig(prev => ({
                        ...prev,
                        themeColor: 'custom',
                        primaryHex: nextHex,
                      }));
                    }}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-mono text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
              ))}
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
              const previewText = getContrastTextColor(resolvedDraftHex);
              return (
                <div className="space-y-3">
                  <div className="w-full h-[440px] rounded-2xl bg-slate-950 border border-slate-800 shadow-2xl flex flex-col justify-between overflow-hidden">
                    <div className="p-4 flex items-center gap-3" style={{ backgroundColor: resolvedDraftHex, color: previewText }}>
                      <div className="w-9 h-9 rounded-xl bg-white/20 border border-white/30 flex items-center justify-center">
                        <Sparkles className="w-5 h-5" style={{ color: previewText }} />
                      </div>
                      <div>
                        <p className="font-extrabold text-xs">{draftConfig.agentName}</p>
                        <p className="text-[10px] opacity-85">{activeProject?.name || 'Your Active Project'}</p>
                      </div>
                    </div>

                    <div className="p-4 space-y-3 overflow-y-auto flex-1 text-xs">
                      <div className="p-3 rounded-xl bg-slate-900 text-slate-200 border border-slate-800 max-w-[85%]">
                        {draftConfig.greetingText}
                      </div>
                      <div
                        className="p-3 rounded-xl max-w-[85%] ml-auto text-right font-medium"
                        style={{ backgroundColor: resolvedDraftHex, color: previewText }}
                      >
                        What is the price of a unit in {activeProject?.name || 'this project'}?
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
                      <button
                        type="button"
                        className="px-3 py-1.5 rounded-xl text-xs font-bold"
                        style={{ backgroundColor: resolvedDraftHex, color: previewText }}
                      >
                        Send
                      </button>
                    </div>
                  </div>

                  {/* Floating Widget Trigger Button Preview */}
                  <div className="flex items-center justify-end gap-2 pt-1">
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Floating Trigger Icon:</span>
                    <div
                      className="w-11 h-11 rounded-full shadow-lg flex items-center justify-center relative"
                      style={{ backgroundColor: resolvedDraftHex, color: previewText }}
                    >
                      <Sparkles className="w-5 h-5" style={{ color: previewText }} />
                    </div>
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
              Are you sure you want to save and persist these changes to the database? Your live buyer widget will reflect these settings across reloads.
            </p>

            {saveError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{saveError}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setShowConfirmModal(false)}
                disabled={saving}
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmSave}
                disabled={saving}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 text-white font-extrabold text-xs shadow-lg shadow-brand-500/25 transition cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Saving to Database...' : 'Yes, Save & Deploy Live'}
              </button>
            </div>
          </div>
        </div>
      )}

      <ActionFeedbackModal
        feedback={actionFeedback}
        onClose={() => setActionFeedback(null)}
        secondaryAction={{
          label: 'Preview Buyer Widget',
          onClick: () => {
            setActionFeedback(null);
            handleOpenBuyerWidgetTab();
          }
        }}
      />

    </div>
  );
};
