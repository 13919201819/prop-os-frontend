import React, { useEffect, useState } from 'react';
import {
  Building2,
  MapPin,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  Calendar,
  Layers,
  ArrowRight,
  Phone,
  Landmark,
  Compass,
  Maximize2,
  MessageSquare
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { apiService } from '../../lib/api';
import { buildWhatsAppUrl } from '../../lib/validators';
import { Footer } from '../layout/Footer';
import { LegalModalType } from '../legal/LegalModals';
import { Reveal } from '../ui/Reveal';

export const BuyerLandingPage: React.FC<{
  onOpenWidget?: (mode?: 'chat' | 'voice' | 'recommend' | 'compare' | 'booking') => void;
  onOpenLegalModal?: (type: LegalModalType) => void;
  cookieConsent?: 'accepted' | 'declined' | null;
}> = ({ onOpenWidget, onOpenLegalModal, cookieConsent }) => {
  const { activeProject, activeTenant, flats } = useApp();
  const [whatsappPhone, setWhatsappPhone] = useState('');

  useEffect(() => {
    let mounted = true;
    async function loadWa() {
      const cfg = await apiService.getWhatsAppConfig(activeTenant?.id);
      if (mounted && cfg?.phone_number !== undefined) {
        setWhatsappPhone((cfg.phone_number || '').trim());
      }
    }
    loadWa();

    const onUpdate = (e: Event) => {
      const cfg = (e as CustomEvent)?.detail?.config;
      if (cfg?.phone_number !== undefined) {
        setWhatsappPhone((cfg.phone_number || '').trim());
      } else {
        loadWa();
      }
    };
    window.addEventListener('propos:whatsapp-config-updated', onUpdate);
    return () => {
      mounted = false;
      window.removeEventListener('propos:whatsapp-config-updated', onUpdate);
    };
  }, [activeTenant?.id]);

  const directWaUrl = buildWhatsAppUrl(
    whatsappPhone,
    `Hi! I am interested in learning more about ${activeProject?.name || 'your project'}.`
  );

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">

      {/* Property Hero Section */}
      <div className="relative overflow-hidden bg-slate-900 text-white py-16 sm:py-24 px-4 sm:px-8">
        <div className="absolute inset-0 z-0 opacity-35">
          {activeProject?.galleryImages?.[0] ? (
            <img
              src={activeProject.galleryImages[0]}
              alt={activeProject?.name || 'Property Showcase'}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-sky-950 via-slate-900 to-indigo-950" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/80 to-transparent"></div>
        </div>

        <Reveal variant="up" className="relative z-10 max-w-5xl mx-auto space-y-6">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-brand-500/20 text-brand-300 text-xs font-bold border border-brand-500/30">
            <Sparkles className="w-3.5 h-3.5 text-brand-400" /> RERA Approved Luxury Residential Project
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight">
            {activeProject.name}
          </h1>
          <p className="text-lg sm:text-xl text-slate-300 max-w-2xl">
            {activeProject.tagline}
          </p>

          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-300 pt-2">
            <span className="flex items-center gap-2"><MapPin className="w-4 h-4 text-brand-400" /> {activeProject.location}, {activeProject.city}</span>
            <span className="flex items-center gap-2"><Calendar className="w-4 h-4 text-amber-400" /> Possession: {activeProject.possessionDate}</span>
            <span className="flex items-center gap-2 font-mono text-emerald-400"><ShieldCheck className="w-4 h-4" /> RERA: {activeProject.reraId}</span>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-4">
            <button
              onClick={() => onOpenWidget && onOpenWidget('chat')}
              className="px-6 py-4 rounded-2xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-sm transition shadow-xl shadow-brand-500/30 flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4" /> Ask AI Sales Assistant
            </button>
            <button
              onClick={() => onOpenWidget && onOpenWidget('voice')}
              className="px-6 py-4 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-extrabold text-sm transition shadow-xl shadow-amber-500/30 flex items-center gap-2"
            >
              <Phone className="w-4 h-4" /> Talk to AI Voice Agent
            </button>
            <a
              href={directWaUrl || '#'}
              target={directWaUrl ? '_blank' : undefined}
              rel={directWaUrl ? 'noreferrer' : undefined}
              onClick={(e) => {
                if (!directWaUrl) {
                  e.preventDefault();
                  if (onOpenWidget) onOpenWidget('chat');
                }
              }}
              className="px-6 py-4 rounded-2xl bg-[#25D366] hover:bg-[#20bd5a] text-white font-extrabold text-sm transition shadow-xl shadow-emerald-500/30 flex items-center gap-2"
            >
              <MessageSquare className="w-4 h-4 fill-white/20" /> WhatsApp Direct Chat
            </a>
            <button
              onClick={() => onOpenWidget && onOpenWidget('booking')}
              className="px-6 py-4 rounded-2xl bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-sm transition hover:bg-slate-100"
            >
              Schedule Site Visit
            </button>
          </div>
        </Reveal>
      </div>

      {/* Key Property Specs */}
      <Reveal variant="scale" delay={80} className="max-w-6xl mx-auto px-4 sm:px-6 -mt-8 relative z-20">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Price Range</span>
            <p className="text-xl font-extrabold text-brand-600 dark:text-brand-400">{activeProject.priceRange}</p>
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Configurations</span>
            <p className="text-xl font-extrabold text-slate-900 dark:text-white">2, 3 & 4 BHK</p>
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Available Units</span>
            <p className="text-xl font-extrabold text-emerald-500">{activeProject.availableUnits} Residences</p>
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Status</span>
            <p className="text-xl font-extrabold text-slate-900 dark:text-white">{activeProject.status}</p>
          </div>
        </div>
      </Reveal>

      {/* Available Units & Flat Recommendations Preview */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 space-y-8">
        <Reveal variant="up" className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">Featured Sky Residences & Inventory</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">Use our AI recommendation engine to filter units by budget and floor view.</p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => onOpenWidget && onOpenWidget('recommend')}
              className="px-4 py-2 rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400 text-xs font-bold border border-brand-500/20 flex items-center gap-2"
            >
              <Compass className="w-4 h-4" /> Smart Inventory Filter
            </button>
            <button
              onClick={() => onOpenWidget && onOpenWidget('compare')}
              className="px-4 py-2 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 text-xs font-bold border border-purple-500/20"
            >
              Compare Side-by-Side
            </button>
          </div>
        </Reveal>

        {/* Flats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {flats.map((flat, idx) => (
            <Reveal
              key={flat.id}
              variant="scale"
              delay={(idx % 6) * 80}
              className="rounded-2xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-xl transition group"
            >
              <div className="h-44 overflow-hidden relative">
                <img
                  src={flat.floorPlanUrl}
                  alt={flat.unitNumber}
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                />
                <span className="absolute top-4 right-4 px-2 py-1 rounded-lg bg-slate-900/80 text-white font-bold text-xs backdrop-blur-sm">
                  {flat.config}
                </span>
              </div>
              <div className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-lg text-slate-900 dark:text-white">{flat.unitNumber}</span>
                  <span className="text-lg font-extrabold text-brand-600 dark:text-brand-400">₹{flat.priceLakhs} Lakhs</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{flat.tower} • {flat.floor}th Floor • {flat.areaSqFt} sq.ft</p>
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <span>View: <strong className="text-slate-700 dark:text-slate-300">{flat.view}</strong></span>
                  <span>Facing: <strong className="text-slate-700 dark:text-slate-300">{flat.facing}</strong></span>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>

    </div>
  );
};
