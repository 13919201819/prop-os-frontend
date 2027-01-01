import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  FileSpreadsheet,
  Filter,
  IndianRupee,
  LayoutGrid,
  List,
  MessageSquare,
  Phone,
  PhoneCall,
  Plus,
  Search,
  Send,
  Share2,
  Sparkles,
  TrendingUp,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Lead, LeadQuote, LeadStatus } from '../../types';
import { Reveal } from '../ui/Reveal';
import { ActionFeedbackData, ActionFeedbackModal, dispatchCrudToast } from '../ui/ActionFeedbackModal';

const STAGE_ORDER: LeadStatus[] = [
  'New',
  'Contacted',
  'Site Visit Booked',
  'Quote Sent',
  'Negotiation',
  'Closed Won',
];

const STAGE_META: Record<
  LeadStatus,
  { label: string; shortLabel: string; badgeClass: string; barColor: string }
> = {
  New: {
    label: 'New Enquiry',
    shortLabel: 'New',
    badgeClass: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700',
    barColor: '#64748b',
  },
  Contacted: {
    label: 'Contacted',
    shortLabel: 'Contacted',
    badgeClass: 'bg-sky-50 dark:bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-500/30',
    barColor: '#0ea5e9',
  },
  'Site Visit Booked': {
    label: 'Site Visit Booked',
    shortLabel: 'Site Visit',
    badgeClass: 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-500/30',
    barColor: '#6366f1',
  },
  'Quote Sent': {
    label: 'Quote Sent',
    shortLabel: 'Quote Sent',
    badgeClass: 'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/30',
    barColor: '#f59e0b',
  },
  Negotiation: {
    label: 'Negotiation',
    shortLabel: 'Negotiation',
    badgeClass: 'bg-purple-50 dark:bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-500/30',
    barColor: '#a855f7',
  },
  'Closed Won': {
    label: 'Buyer (Closed Won)',
    shortLabel: 'Buyer Won',
    badgeClass: 'bg-emerald-50 dark:bg-[#32D74B]/10 text-emerald-700 dark:text-[#32D74B] border-emerald-200 dark:border-[#32D74B]/30',
    barColor: '#10b981',
  },
  Lost: {
    label: 'Lost / Dropped',
    shortLabel: 'Lost',
    badgeClass: 'bg-rose-50 dark:bg-[#1A0808] text-rose-700 dark:text-[#FF453A] border-rose-200 dark:border-[#FF453A]/30',
    barColor: '#ef4444',
  },
};

function formatCurrencyLakhs(lakhs: number): string {
  if (!Number.isFinite(lakhs) || lakhs <= 0) return '₹0.00 L';
  if (lakhs >= 100) return `₹${(lakhs / 100).toFixed(2)} Cr`;
  return `₹${lakhs.toFixed(2)} L`;
}

export const LeadConversionPipeline: React.FC = () => {
  const {
    leads,
    leadQuotes,
    bookings,
    projects,
    flats,
    activeProject,
    activeTenant,
    updateLeadStatus,
    createLeadQuote,
    convertLeadToBuyer,
    markLeadContacted,
    logQuoteShared,
  } = useApp();

  const [viewMode, setViewMode] = useState<'board' | 'table'>('board');
  const [searchTerm, setSearchTerm] = useState('');
  const [projectFilter, setProjectFilter] = useState<string>(
    activeProject?.id && activeProject.id !== 'none' ? activeProject.id : 'ALL'
  );
  const [stageFilter, setStageFilter] = useState<'ALL' | LeadStatus>('ALL');
  const [showLost, setShowLost] = useState(false);

  useEffect(() => {
    if (activeProject?.id && activeProject.id !== 'none') {
      setProjectFilter(activeProject.id);
    } else {
      setProjectFilter('ALL');
    }
  }, [activeProject?.id]);

  // Modals State
  const [quoteLead, setQuoteLead] = useState<Lead | null>(null);
  const [buyerLead, setBuyerLead] = useState<Lead | null>(null);
  const [journeyLead, setJourneyLead] = useState<Lead | null>(null);
  const [feedback, setFeedback] = useState<ActionFeedbackData | null>(null);

  // Quote Form State
  const todayIso = new Date().toISOString().split('T')[0];
  const defaultValidity = new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0];
  const [qProjectId, setQProjectId] = useState('');
  const [qUnitId, setQUnitId] = useState('');
  const [qConfig, setQConfig] = useState('3 BHK');
  const [qPriceLakhs, setQPriceLakhs] = useState('120');
  const [qDiscountLakhs, setQDiscountLakhs] = useState('0');
  const [qTokenLakhs, setQTokenLakhs] = useState('5');
  const [qPaymentPlan, setQPaymentPlan] = useState('10:80:10 Construction Linked Plan');
  const [qValidUntil, setQValidUntil] = useState(defaultValidity);
  const [qReserveUnit, setQReserveUnit] = useState(false);
  const [qNextStage, setQNextStage] = useState<LeadStatus>('Quote Sent');
  const [qNotes, setQNotes] = useState('');
  const [qSubmitting, setQSubmitting] = useState(false);
  const [qError, setQError] = useState<string | null>(null);

  // Buyer Conversion Form State
  const [bDealLakhs, setBDealLakhs] = useState('120');
  const [bUnitId, setBUnitId] = useState('');
  const [bTokenLakhs, setBTokenLakhs] = useState('10');
  const [bPaymentMode, setBPaymentMode] = useState('RTGS / Bank Transfer');
  const [bMarkUnitSold, setBMarkUnitSold] = useState(true);
  const [bNotes, setBNotes] = useState('');
  const [bSubmitting, setBSubmitting] = useState(false);
  const [bError, setBError] = useState<string | null>(null);

  const quotesByLeadId = useMemo(() => {
    const map: Record<string, LeadQuote[]> = {};
    leadQuotes.forEach((q) => {
      if (!q.leadId) return;
      map[q.leadId] = map[q.leadId] || [];
      map[q.leadId].push(q);
    });
    Object.values(map).forEach((arr) =>
      arr.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    );
    return map;
  }, [leadQuotes]);

  const bookingsByLeadId = useMemo(() => {
    const map: Record<string, typeof bookings> = {};
    bookings.forEach((b) => {
      if (b.leadId) {
        map[b.leadId] = map[b.leadId] || [];
        map[b.leadId].push(b);
      }
      const matchedByPhone = leads.find((l) => l.phone && l.phone === b.buyerPhone);
      if (matchedByPhone) {
        map[matchedByPhone.id] = map[matchedByPhone.id] || [];
        if (!map[matchedByPhone.id].some((x) => x.id === b.id)) {
          map[matchedByPhone.id].push(b);
        }
      }
    });
    return map;
  }, [bookings, leads]);

  const scopedLeads = useMemo(() => {
    if (projectFilter === 'ALL') return leads;
    return leads.filter((l) => !l.projectId || l.projectId === projectFilter);
  }, [leads, projectFilter]);

  const scopedQuotes = useMemo(() => {
    if (projectFilter === 'ALL') return leadQuotes;
    const scopedLeadIds = new Set(scopedLeads.map((l) => l.id));
    return leadQuotes.filter(
      (q) => q.projectId === projectFilter || (q.leadId && scopedLeadIds.has(q.leadId))
    );
  }, [leadQuotes, projectFilter, scopedLeads]);

  const filteredLeads = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return scopedLeads.filter((l) => {
      if (!showLost && l.status === 'Lost' && stageFilter !== 'Lost') return false;
      if (stageFilter !== 'ALL' && l.status !== stageFilter) return false;
      if (!q) return true;
      const latestQ = quotesByLeadId[l.id]?.[0];
      return (
        l.name.toLowerCase().includes(q) ||
        (l.phone || '').toLowerCase().includes(q) ||
        (l.projectName || '').toLowerCase().includes(q) ||
        (latestQ?.quoteRef || '').toLowerCase().includes(q)
      );
    });
  }, [scopedLeads, searchTerm, stageFilter, showLost, quotesByLeadId]);

  const metrics = useMemo(() => {
    const total = scopedLeads.length;
    const contactedCount = scopedLeads.filter((l) =>
      ['Contacted', 'Site Visit Booked', 'Quote Sent', 'Negotiation', 'Closed Won'].includes(l.status)
    ).length;
    const visitCount = scopedLeads.filter((l) =>
      ['Site Visit Booked', 'Quote Sent', 'Negotiation', 'Closed Won'].includes(l.status)
    ).length;
    const quotedLeads = scopedLeads.filter(
      (l) =>
        ['Quote Sent', 'Negotiation', 'Closed Won'].includes(l.status) ||
        (quotesByLeadId[l.id]?.length || 0) > 0
    );
    const totalSharesCount = scopedQuotes.reduce((acc, q) => acc + (q.sharedCount || 0), 0);
    const quotesSharedLeadsCount = scopedLeads.filter((l) =>
      (quotesByLeadId[l.id] || []).some((q) => (q.sharedCount || 0) > 0)
    ).length;
    const negotiating = scopedLeads.filter((l) => l.status === 'Negotiation').length;
    const buyers = scopedLeads.filter((l) => l.status === 'Closed Won');
    const quotedValueLakhs = scopedQuotes.length > 0
      ? scopedQuotes.reduce((acc, q) => acc + (q.finalPriceLakhs || q.quotedPriceLakhs || 0), 0)
      : quotedLeads.reduce((acc, l) => acc + (l.budgetLakhs || 0), 0);
    const buyersRevenueLakhs = buyers.reduce((acc, l) => {
      const latestQ = quotesByLeadId[l.id]?.[0];
      return acc + (latestQ?.finalPriceLakhs || l.budgetLakhs || 0);
    }, 0);
    const leadToBuyerPct = total > 0 ? ((buyers.length / total) * 100).toFixed(1) : '0.0';
    const quoteToBuyerPct =
      quotedLeads.length > 0 ? ((buyers.length / quotedLeads.length) * 100).toFixed(1) : '0.0';

    return {
      total,
      contactedCount,
      visitCount,
      quotedCount: quotedLeads.length,
      quotedValueLakhs,
      totalSharesCount,
      quotesSharedLeadsCount,
      negotiating,
      buyersCount: buyers.length,
      buyersRevenueLakhs,
      leadToBuyerPct,
      quoteToBuyerPct,
    };
  }, [scopedLeads, scopedQuotes, quotesByLeadId]);

  const openQuoteModal = (lead: Lead) => {
    setQError(null);
    const existingQuote = quotesByLeadId[lead.id]?.[0];
    setQuoteLead(lead);
    setQProjectId(existingQuote?.projectId || lead.projectId || projects[0]?.id || '');
    setQUnitId(existingQuote?.unitId || '');
    setQConfig(existingQuote?.config || lead.preferredConfig || '3 BHK');
    setQPriceLakhs(String(existingQuote?.quotedPriceLakhs || lead.budgetLakhs || 120));
    setQDiscountLakhs(String(existingQuote?.discountLakhs || 0));
    setQTokenLakhs(String(existingQuote?.tokenAmountLakhs || 5));
    setQPaymentPlan(existingQuote?.paymentPlan || '10:80:10 Construction Linked Plan');
    setQValidUntil(existingQuote?.validUntil || defaultValidity);
    setQReserveUnit(false);
    setQNextStage(lead.status === 'Negotiation' ? 'Negotiation' : 'Quote Sent');
    setQNotes(existingQuote?.notes || '');
  };

  const openBuyerModal = (lead: Lead) => {
    setBError(null);
    const existingQuote = quotesByLeadId[lead.id]?.[0];
    setBuyerLead(lead);
    setBDealLakhs(String(existingQuote?.finalPriceLakhs || lead.budgetLakhs || 120));
    setBUnitId(existingQuote?.unitId || '');
    setBTokenLakhs(String(existingQuote?.tokenAmountLakhs || 10));
    setBPaymentMode('RTGS / Bank Transfer');
    setBMarkUnitSold(true);
    setBNotes('');
  };

  const handleUnitSelectionForQuote = (unitId: string) => {
    setQUnitId(unitId);
    const flat = flats.find((f) => f.id === unitId);
    if (flat) {
      setQConfig(flat.config || qConfig);
      if (flat.priceLakhs > 0) setQPriceLakhs(String(flat.priceLakhs));
      if (flat.projectId) setQProjectId(flat.projectId);
    }
  };

  const handleSubmitQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quoteLead) return;
    const price = Number(qPriceLakhs);
    const discount = Number(qDiscountLakhs) || 0;
    const token = Number(qTokenLakhs) || 0;
    if (!Number.isFinite(price) || price <= 0) {
      setQError('Enter a valid quoted price in Lakhs greater than 0.');
      return;
    }
    if (discount < 0 || discount >= price) {
      setQError('Discount must be zero or less than the quoted price.');
      return;
    }

    setQSubmitting(true);
    setQError(null);
    try {
      const selectedFlat = flats.find((f) => f.id === qUnitId);
      const created = await createLeadQuote(quoteLead.id, {
        projectId: qProjectId || quoteLead.projectId,
        unitId: selectedFlat?.id || undefined,
        unitNumber: selectedFlat?.unitNumber || undefined,
        config: qConfig,
        quotedPriceLakhs: price,
        discountLakhs: discount,
        tokenAmountLakhs: token,
        paymentPlan: qPaymentPlan,
        validUntil: qValidUntil,
        notes: qNotes,
        reserveUnit: qReserveUnit,
        nextStatus: qNextStage,
      });

      const targetLead = quoteLead;
      setQuoteLead(null);
      setFeedback({
        actionType: 'created',
        title: `Quote ${created?.quoteRef || ''} Sent!`,
        subtitle: `"${targetLead.name}" has been moved to ${qNextStage} with persisted quote pricing.`,
        details: [
          { label: 'Buyer Lead', value: targetLead.name },
          { label: 'Unit / Config', value: selectedFlat ? `${selectedFlat.unitNumber} (${qConfig})` : qConfig },
          { label: 'Net Quote Value', value: formatCurrencyLakhs(price - discount) },
          { label: 'Valid Until', value: qValidUntil || 'Open' },
        ],
      });
    } catch (err: any) {
      setQError(err?.message || 'Could not save quote to database.');
    } finally {
      setQSubmitting(false);
    }
  };

  const handleSubmitBuyerConversion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!buyerLead) return;
    const dealVal = Number(bDealLakhs);
    if (!Number.isFinite(dealVal) || dealVal <= 0) {
      setBError('Enter a valid final deal value in Lakhs.');
      return;
    }

    setBSubmitting(true);
    setBError(null);
    try {
      const selectedFlat = flats.find((f) => f.id === bUnitId);
      await convertLeadToBuyer(buyerLead.id, {
        dealValueLakhs: dealVal,
        unitId: selectedFlat?.id || undefined,
        unitNumber: selectedFlat?.unitNumber || undefined,
        tokenAmountLakhs: Number(bTokenLakhs) || 0,
        paymentMode: bPaymentMode,
        closingNotes: bNotes,
        markUnitSold: bMarkUnitSold && Boolean(selectedFlat?.id),
      });

      const targetLead = buyerLead;
      setBuyerLead(null);
      setFeedback({
        actionType: 'created',
        title: 'Lead Converted to Buyer!',
        subtitle: `"${targetLead.name}" is now marked Closed Won (Buyer) and recorded in realized revenue.`,
        details: [
          { label: 'Buyer', value: targetLead.name },
          { label: 'Closed Deal Value', value: formatCurrencyLakhs(dealVal) },
          { label: 'Linked Unit', value: selectedFlat ? `${selectedFlat.unitNumber} (${bMarkUnitSold ? 'Marked Sold' : 'Unchanged'})` : 'Project Unit' },
          { label: 'Token Received', value: formatCurrencyLakhs(Number(bTokenLakhs) || 0) },
        ],
      });
    } catch (err: any) {
      setBError(err?.message || 'Could not convert lead to buyer.');
    } finally {
      setBSubmitting(false);
    }
  };

  const handleQuickStageAdvance = (lead: Lead, nextStage: LeadStatus) => {
    if (nextStage === 'Quote Sent') {
      openQuoteModal(lead);
      return;
    }
    if (nextStage === 'Closed Won') {
      openBuyerModal(lead);
      return;
    }
    updateLeadStatus(lead.id, nextStage);
    setFeedback({
      actionType: 'updated',
      title: `Moved to ${nextStage}`,
      subtitle: `"${lead.name}" stage updated and logged to conversion timeline.`,
      details: [
        { label: 'Lead', value: lead.name },
        { label: 'New Stage', value: nextStage },
      ],
    });
  };

  const nextStageOf = (current: LeadStatus): LeadStatus | null => {
    const idx = STAGE_ORDER.indexOf(current);
    if (idx === -1 || idx >= STAGE_ORDER.length - 1) return null;
    return STAGE_ORDER[idx + 1];
  };

  const buildQuoteMessageText = (lead: Lead, quote: LeadQuote) => {
    const orgName = activeTenant?.name || 'Developer Desk';
    return [
      `Official Property Quote — ${quote.quoteRef}`,
      `From: ${orgName}`,
      `Prepared For: ${lead.name} (${lead.phone})`,
      `Project: ${lead.projectName}`,
      `Unit / Config: ${quote.unitNumber ? `Unit ${quote.unitNumber} • ` : ''}${quote.config}`,
      `Quoted Price: ${formatCurrencyLakhs(quote.quotedPriceLakhs)}`,
      quote.discountLakhs > 0 ? `Special Discount: -${formatCurrencyLakhs(quote.discountLakhs)}` : '',
      `Final Net Offer: ${formatCurrencyLakhs(quote.finalPriceLakhs)}`,
      `Token Amount: ${formatCurrencyLakhs(quote.tokenAmountLakhs || 0)}`,
      `Payment Plan: ${quote.paymentPlan}`,
      quote.validUntil ? `Valid Until: ${quote.validUntil}` : '',
      quote.notes ? `Notes: ${quote.notes}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  };

  const handleMarkContactedAction = async (lead: Lead, channel = 'Call / Outreach') => {
    await markLeadContacted(lead.id, { channel, note: `${channel} logged for ${lead.name}` });
    dispatchCrudToast({
      actionType: 'updated',
      title: `Marked "${lead.name}" Contacted (${channel})`,
      subtitle: 'Lead outreach logged to timeline.',
    });
  };

  const handleShareQuoteWhatsApp = async (lead: Lead, quote: LeadQuote) => {
    const digits = String(lead.phone || '').replace(/\D/g, '').slice(-10);
    const msg = buildQuoteMessageText(lead, quote);
    if (digits.length === 10) {
      window.open(`https://wa.me/91${digits}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
    } else {
      try {
        await navigator.clipboard.writeText(msg);
      } catch { }
    }
    await logQuoteShared(lead.id, {
      quoteId: quote.id,
      quoteRef: quote.quoteRef,
      channel: 'WhatsApp',
    });
    dispatchCrudToast({
      actionType: 'updated',
      title: `Quote ${quote.quoteRef} shared with ${lead.name}`,
      subtitle: 'Tracked in Quotes Shared telemetry.',
    });
  };

  const handleCopyQuote = async (lead: Lead, quote: LeadQuote) => {
    const msg = buildQuoteMessageText(lead, quote);
    try {
      await navigator.clipboard.writeText(msg);
    } catch { }
    await logQuoteShared(lead.id, {
      quoteId: quote.id,
      quoteRef: quote.quoteRef,
      channel: 'Copy Text',
    });
    dispatchCrudToast({
      actionType: 'updated',
      title: `Quote ${quote.quoteRef} copied to clipboard`,
      subtitle: 'Share count incremented.',
    });
  };

  const handleDownloadQuoteSheet = async (lead: Lead, quote: LeadQuote) => {
    const text = buildQuoteMessageText(lead, quote);
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${quote.quoteRef}_${lead.name.replace(/\s+/g, '_')}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    await logQuoteShared(lead.id, {
      quoteId: quote.id,
      quoteRef: quote.quoteRef,
      channel: 'Download Brief',
    });
    dispatchCrudToast({
      actionType: 'updated',
      title: `Downloaded ${quote.quoteRef}`,
      subtitle: 'Quote sheet downloaded & share logged.',
    });
  };

  return (
    <div className="p-4 sm:p-6 w-full space-y-6 bg-slate-50 dark:bg-black text-slate-900 dark:text-white min-h-screen transition-colors">
      {/* Top Header */}
      <Reveal variant="down" className="p-4 sm:p-6 rounded-2xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] shadow-sm flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-sky-600 dark:text-[#00E5FF]" />
            <span className="text-xs font-bold uppercase tracking-wider text-sky-600 dark:text-[#00E5FF]">
              Lead → Site Visit → Quote → Buyer Tracker
            </span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Lead-to-Quote & Buyer Conversion Monitor
          </h1>
          <p className="text-xs text-slate-500 dark:text-neutral-400 max-w-2xl">
            Monitor every enquiry from initial interest through site visit, official quote issuance, negotiation, and final buyer conversion.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto justify-end">
          <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-black border border-slate-200 dark:border-[#1F1F22] text-xs font-bold">
            <button
              type="button"
              onClick={() => setViewMode('board')}
              className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition cursor-pointer ${
                viewMode === 'board'
                  ? 'bg-sky-600 dark:bg-[#00E5FF] text-white dark:text-black'
                  : 'text-slate-600 dark:text-neutral-400'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" /> Pipeline Board
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-sky-600 dark:bg-[#00E5FF] text-white dark:text-black'
                  : 'text-slate-600 dark:text-neutral-400'
              }`}
            >
              <List className="w-3.5 h-3.5" /> Conversion Ledger
            </button>
          </div>
        </div>
      </Reveal>

      {/* KPI Strip */}
      <Reveal variant="up" delay={80} className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] space-y-1">
          <span className="text-[10px] font-bold uppercase text-slate-400">Project Leads</span>
          <p className="text-2xl font-extrabold watt-mono text-slate-900 dark:text-white">{metrics.total}</p>
          <span className="text-[11px] text-slate-500 dark:text-neutral-400">Active funnel top</span>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] space-y-1">
          <span className="text-[10px] font-bold uppercase text-slate-400">Contacted</span>
          <p className="text-2xl font-extrabold watt-mono text-sky-600 dark:text-[#00E5FF]">{metrics.contactedCount}</p>
          <span className="text-[11px] text-sky-600 dark:text-[#00E5FF] font-semibold">
            {metrics.total > 0 ? `${Math.round((metrics.contactedCount / metrics.total) * 100)}% reached` : '0% reached'}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] space-y-1">
          <span className="text-[10px] font-bold uppercase text-slate-400">Visited / Sched.</span>
          <p className="text-2xl font-extrabold watt-mono text-indigo-600 dark:text-indigo-400">{metrics.visitCount}</p>
          <span className="text-[11px] text-slate-500 dark:text-neutral-400">Site visit reached</span>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] space-y-1">
          <span className="text-[10px] font-bold uppercase text-slate-400">Quotes Issued</span>
          <p className="text-2xl font-extrabold watt-mono text-amber-600 dark:text-amber-400">{metrics.quotedCount}</p>
          <span className="text-[11px] text-amber-600 dark:text-amber-300 font-semibold">
            {formatCurrencyLakhs(metrics.quotedValueLakhs)} quoted
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] space-y-1">
          <span className="text-[10px] font-bold uppercase text-slate-400">Quotes Shared</span>
          <p className="text-2xl font-extrabold watt-mono text-teal-600 dark:text-teal-400">{metrics.totalSharesCount}</p>
          <span className="text-[11px] text-teal-600 dark:text-teal-300 font-semibold">
            {metrics.quotesSharedLeadsCount} buyers sent
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] space-y-1">
          <span className="text-[10px] font-bold uppercase text-slate-400">Buyers Converted</span>
          <p className="text-2xl font-extrabold watt-mono text-emerald-600 dark:text-[#32D74B]">{metrics.buyersCount}</p>
          <span className="text-[11px] text-emerald-600 dark:text-[#32D74B] font-semibold">
            {formatCurrencyLakhs(metrics.buyersRevenueLakhs)} won
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] space-y-1">
          <span className="text-[10px] font-bold uppercase text-slate-400">Win / Conversion</span>
          <p className="text-2xl font-extrabold watt-mono text-purple-600 dark:text-purple-400">{metrics.leadToBuyerPct}%</p>
          <span className="text-[11px] text-slate-500 dark:text-neutral-400">
            Quote → Buyer: <strong className="text-emerald-500">{metrics.quoteToBuyerPct}%</strong>
          </span>
        </div>
      </Reveal>

      {/* Filter Bar */}
      <Reveal variant="up" delay={160} className="p-4 rounded-2xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] flex flex-wrap items-center gap-4 text-xs">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search lead name, phone, project, or QT ref..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>

        <select
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black font-semibold text-slate-900 dark:text-white"
        >
          <option value="ALL">All Projects</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>

        <select
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value as 'ALL' | LeadStatus)}
          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black font-semibold text-slate-900 dark:text-white"
        >
          <option value="ALL">All Stages</option>
          {[...STAGE_ORDER, 'Lost' as LeadStatus].map((st) => (
            <option key={st} value={st}>
              {STAGE_META[st].label}
            </option>
          ))}
        </select>

        <label className="flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black cursor-pointer font-semibold">
          <input
            type="checkbox"
            checked={showLost}
            onChange={(e) => setShowLost(e.target.checked)}
            className="w-3.5 h-3.5 accent-rose-500"
          />
          <span>Show Lost</span>
        </label>
      </Reveal>

      {/* BOARD VIEW */}
      {viewMode === 'board' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {[...STAGE_ORDER, ...(showLost ? (['Lost'] as LeadStatus[]) : [])].map((stage) => {
            const stageLeads = filteredLeads.filter((l) => (l.status || 'New') === stage);
            const meta = STAGE_META[stage];
            const stageValueLakhs = stageLeads.reduce((acc, l) => {
              const q = quotesByLeadId[l.id]?.[0];
              return acc + (q?.finalPriceLakhs || l.budgetLakhs || 0);
            }, 0);

            return (
              <div
                key={stage}
                className="p-4 rounded-2xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] flex flex-col space-y-3"
              >
                <div className="flex items-center justify-between pb-2.5 border-b border-slate-200 dark:border-[#1F1F22]">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: meta.barColor }} />
                    <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">{meta.label}</h2>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] font-bold watt-mono">
                    <span className="text-slate-500 dark:text-neutral-400">{formatCurrencyLakhs(stageValueLakhs)}</span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-black border border-slate-200 dark:border-[#1F1F22]">
                      {stageLeads.length}
                    </span>
                  </div>
                </div>

                <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
                  {stageLeads.length > 0 ? (
                    stageLeads.map((lead) => {
                      const latestQ = quotesByLeadId[lead.id]?.[0];
                      const nextSt = nextStageOf(lead.status || 'New');
                      const leadVisits = bookingsByLeadId[lead.id] || [];
                      return (
                        <div
                          key={lead.id}
                          className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#050505] border border-slate-200 dark:border-[#1F1F22] space-y-2.5 text-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => setJourneyLead(lead)}
                                className="font-bold text-sm text-slate-900 dark:text-white hover:text-sky-600 dark:hover:text-[#00E5FF] text-left truncate block cursor-pointer"
                              >
                                {lead.name}
                              </button>
                              <p className="text-[11px] text-slate-500 dark:text-neutral-400 truncate">
                                {lead.projectName} • {lead.preferredConfig}
                              </p>
                            </div>
                            <span className="font-extrabold text-sky-600 dark:text-[#00E5FF] watt-mono shrink-0">
                              {latestQ ? formatCurrencyLakhs(latestQ.finalPriceLakhs) : lead.budget}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-500 dark:text-neutral-400">
                            <span className="flex items-center gap-1 font-mono">
                              <Phone className="w-3 h-3" /> {lead.phone}
                            </span>
                            {leadVisits.length > 0 && (
                              <span className="px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 font-semibold">
                                Visit: {leadVisits[0].visitDate} ({leadVisits[0].status})
                              </span>
                            )}
                          </div>

                          {latestQ && (
                            <div className="p-2.5 rounded-lg bg-amber-50/70 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 space-y-1.5">
                              <div className="flex justify-between font-bold text-amber-800 dark:text-amber-300">
                                <span className="flex items-center gap-1.5">
                                  {latestQ.quoteRef}
                                  <span className="px-1.5 py-0.5 rounded bg-teal-500/20 text-teal-700 dark:text-teal-300 text-[9px] font-extrabold">
                                    Shared {latestQ.sharedCount || 0}x
                                  </span>
                                </span>
                                <span>{formatCurrencyLakhs(latestQ.finalPriceLakhs)}</span>
                              </div>
                              <p className="text-[10px] text-amber-700 dark:text-amber-200/80">
                                {latestQ.unitNumber ? `Unit ${latestQ.unitNumber} • ` : ''}
                                {latestQ.validUntil ? `Valid till ${latestQ.validUntil}` : latestQ.paymentPlan}
                              </p>
                              <div className="flex flex-wrap items-center gap-1 pt-1">
                                <button
                                  type="button"
                                  onClick={() => handleShareQuoteWhatsApp(lead, latestQ)}
                                  className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold flex items-center gap-1 hover:bg-emerald-500 cursor-pointer"
                                >
                                  <Share2 className="w-2.5 h-2.5" /> WhatsApp Quote
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleCopyQuote(lead, latestQ)}
                                  className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                                >
                                  <Copy className="w-2.5 h-2.5" /> Copy
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDownloadQuoteSheet(lead, latestQ)}
                                  className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                                >
                                  <Download className="w-2.5 h-2.5" /> Brief
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Actions */}
                          <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-200 dark:border-[#1F1F22]">
                            {lead.status === 'New' && (
                              <button
                                type="button"
                                onClick={() => handleMarkContactedAction(lead, 'Call / Outreach')}
                                className="px-2.5 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-700 dark:text-[#00E5FF] font-bold text-[10px] flex items-center gap-1 transition cursor-pointer"
                              >
                                <PhoneCall className="w-3 h-3" /> Mark Contacted
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openQuoteModal(lead)}
                              className="px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 font-bold text-[10px] transition cursor-pointer"
                            >
                              {latestQ ? 'Revise Quote' : '+ Send Quote'}
                            </button>

                            {lead.status !== 'Closed Won' && (
                              <button
                                type="button"
                                onClick={() => openBuyerModal(lead)}
                                className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-[#32D74B] font-bold text-[10px] transition cursor-pointer"
                              >
                                Convert to Buyer
                              </button>
                            )}

                            {nextSt && nextSt !== 'Quote Sent' && nextSt !== 'Closed Won' && (
                              <button
                                type="button"
                                onClick={() => handleQuickStageAdvance(lead, nextSt)}
                                className="px-2.5 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-700 dark:text-[#00E5FF] font-bold text-[10px] flex items-center gap-1 transition cursor-pointer"
                              >
                                Next: {STAGE_META[nextSt].shortLabel} <ArrowRight className="w-3 h-3" />
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => setJourneyLead(lead)}
                              className="ml-auto px-2 py-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-[10px] cursor-pointer"
                            >
                              Journey
                            </button>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="p-5 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-[#1F1F22] rounded-xl">
                      No leads in {meta.shortLabel}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TABLE / LEDGER VIEW */}
      {viewMode === 'table' && (
        <div className="p-5 rounded-2xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#1F1F22] text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400 bg-slate-50 dark:bg-[#050505]">
                <th className="p-3">Lead & Project</th>
                <th className="p-3">Current Stage</th>
                <th className="p-3">Site Visit</th>
                <th className="p-3">Latest Quote Ref & Pricing</th>
                <th className="p-3">Exec Assigned</th>
                <th className="p-3 text-right">Conversion Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredLeads.map((lead) => {
                const latestQ = quotesByLeadId[lead.id]?.[0];
                const visit = (bookingsByLeadId[lead.id] || [])[0];
                const meta = STAGE_META[lead.status || 'New'] || STAGE_META.New;
                return (
                  <tr
                    key={lead.id}
                    className="border-b border-slate-200 dark:border-[#1F1F22] hover:bg-slate-50 dark:hover:bg-[#141414] transition-colors"
                  >
                    <td className="p-3">
                      <button
                        type="button"
                        onClick={() => setJourneyLead(lead)}
                        className="font-bold text-slate-900 dark:text-white hover:underline text-left block cursor-pointer"
                      >
                        {lead.name}
                      </button>
                      <span className="text-[11px] text-slate-500 dark:text-neutral-400 block">
                        {lead.phone} • {lead.projectName} ({lead.preferredConfig})
                      </span>
                    </td>

                    <td className="p-3">
                      <select
                        value={lead.status}
                        onChange={(e) => handleQuickStageAdvance(lead, e.target.value as LeadStatus)}
                        className={`px-2.5 py-1 rounded-lg border font-bold text-[11px] cursor-pointer ${meta.badgeClass}`}
                      >
                        {[...STAGE_ORDER, 'Lost' as LeadStatus].map((st) => (
                          <option key={st} value={st} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                            {STAGE_META[st].label}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="p-3">
                      {visit ? (
                        <div>
                          <span className="font-semibold text-slate-900 dark:text-white block">{visit.visitDate}</span>
                          <span className="text-[10px] text-slate-500">{visit.visitTime} • {visit.status}</span>
                        </div>
                      ) : lead.visitDate ? (
                        <span className="font-semibold">{lead.visitDate.split('T')[0]}</span>
                      ) : (
                        <span className="text-slate-400">Not scheduled</span>
                      )}
                    </td>

                    <td className="p-3">
                      {latestQ ? (
                        <div>
                          <span className="font-bold text-amber-600 dark:text-amber-400 watt-mono flex items-center gap-1.5">
                            <span>{latestQ.quoteRef} • {formatCurrencyLakhs(latestQ.finalPriceLakhs)}</span>
                            <span className="px-1.5 py-0.5 rounded bg-teal-500/15 text-teal-600 dark:text-teal-300 text-[9px] font-bold">
                              Shared {latestQ.sharedCount || 0}x
                            </span>
                          </span>
                          <span className="text-[10px] text-slate-500">
                            {latestQ.unitNumber ? `Unit ${latestQ.unitNumber} • ` : ''}
                            Valid: {latestQ.validUntil || 'Open'}
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-400">No quote issued ({lead.budget})</span>
                      )}
                    </td>

                    <td className="p-3 font-medium text-slate-700 dark:text-slate-300">
                      {lead.assignedSalesExecName || 'Unassigned'}
                    </td>

                    <td className="p-3 text-right">
                      <div className="inline-flex flex-wrap justify-end items-center gap-1.5">
                        {lead.status === 'New' && (
                          <button
                            type="button"
                            onClick={() => handleMarkContactedAction(lead, 'Call / Outreach')}
                            className="px-2 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-700 dark:text-[#00E5FF] font-bold text-[11px] cursor-pointer"
                          >
                            Contacted
                          </button>
                        )}
                        {latestQ && (
                          <button
                            type="button"
                            onClick={() => handleShareQuoteWhatsApp(lead, latestQ)}
                            className="px-2 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 font-bold text-[11px] cursor-pointer flex items-center gap-1"
                          >
                            <Share2 className="w-3 h-3" /> Share
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openQuoteModal(lead)}
                          className="px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 font-bold text-[11px] cursor-pointer"
                        >
                          {latestQ ? 'Revise Quote' : 'Send Quote'}
                        </button>
                        {lead.status !== 'Closed Won' && (
                          <button
                            type="button"
                            onClick={() => openBuyerModal(lead)}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] cursor-pointer"
                          >
                            Convert Buyer
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setJourneyLead(lead)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#1F1F22] font-bold text-[11px] cursor-pointer"
                        >
                          Journey
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredLeads.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400">
                    No leads match your selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* MODAL 1: CREATE / SEND QUOTE */}
      {quoteLead && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitQuote}
            className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#1F1F22] pb-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Issue / Revise Buyer Quote
                </h3>
                <p className="text-xs text-slate-500 dark:text-neutral-400">
                  For <strong>{quoteLead.name}</strong> ({quoteLead.phone})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQuoteLead(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {qError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-[#1A0808] border border-rose-200 dark:border-[#FF453A]/40 text-rose-700 dark:text-[#FF453A] text-xs font-semibold">
                {qError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">Project</label>
                <select
                  value={qProjectId}
                  onChange={(e) => setQProjectId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black font-semibold text-slate-900 dark:text-white"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">Link Unit (Optional)</label>
                <select
                  value={qUnitId}
                  onChange={(e) => handleUnitSelectionForQuote(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black font-semibold text-slate-900 dark:text-white"
                >
                  <option value="">-- Custom / General Config --</option>
                  {flats
                    .filter((f) => f.status !== 'Sold' && (!qProjectId || f.projectId === qProjectId))
                    .map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.unitNumber} • {f.config} • ₹{f.priceLakhs}L ({f.status})
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">Configuration *</label>
                <input
                  type="text"
                  required
                  value={qConfig}
                  onChange={(e) => setQConfig(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black font-semibold text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">Quoted Base Price (₹ Lakhs) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  value={qPriceLakhs}
                  onChange={(e) => setQPriceLakhs(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black font-mono font-bold text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">Discount / Offer (₹ Lakhs)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={qDiscountLakhs}
                  onChange={(e) => setQDiscountLakhs(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black font-mono font-bold text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">Token Booking Amount (₹ Lakhs)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={qTokenLakhs}
                  onChange={(e) => setQTokenLakhs(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black font-mono font-bold text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">Quote Valid Until</label>
                <input
                  type="date"
                  min={todayIso}
                  value={qValidUntil}
                  onChange={(e) => setQValidUntil(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black font-semibold text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">Move Lead Stage To</label>
                <select
                  value={qNextStage}
                  onChange={(e) => setQNextStage(e.target.value as LeadStatus)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black font-semibold text-slate-900 dark:text-white"
                >
                  <option value="Quote Sent">Quote Sent</option>
                  <option value="Negotiation">Negotiation</option>
                </select>
              </div>
            </div>

            <div className="text-xs">
              <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">Payment Plan</label>
              <input
                type="text"
                value={qPaymentPlan}
                onChange={(e) => setQPaymentPlan(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black font-semibold text-slate-900 dark:text-white"
              />
            </div>

            <div className="text-xs">
              <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">Quote Terms & Notes</label>
              <textarea
                rows={2}
                value={qNotes}
                onChange={(e) => setQNotes(e.target.value)}
                placeholder="Floor rise, PLC, club charges, or festive waiver details..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-slate-900 dark:text-white"
              />
            </div>

            {qUnitId && (
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={qReserveUnit}
                  onChange={(e) => setQReserveUnit(e.target.checked)}
                  className="w-4 h-4 accent-amber-500"
                />
                <span>Soft-reserve linked unit in Inventory while quote is active</span>
              </label>
            )}

            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 flex items-center justify-between text-xs">
              <span className="font-bold text-amber-800 dark:text-amber-300">Net Quoted Deal Value:</span>
              <span className="text-base font-extrabold watt-mono text-amber-900 dark:text-amber-200">
                {formatCurrencyLakhs(Math.max(0, (Number(qPriceLakhs) || 0) - (Number(qDiscountLakhs) || 0)))}
              </span>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setQuoteLead(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={qSubmitting}
                className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs shadow-md disabled:opacity-50"
              >
                {qSubmitting ? 'Saving Quote...' : 'Save & Send Quote'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 2: CONVERT LEAD TO BUYER */}
      {buyerLead && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitBuyerConversion}
            className="w-full max-w-md rounded-3xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#1F1F22] pb-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <Award className="w-5 h-5 text-emerald-500" /> Convert Lead to Buyer
                </h3>
                <p className="text-xs text-slate-500 dark:text-neutral-400">
                  Confirm closing for <strong>{buyerLead.name}</strong>
                </p>
              </div>
              <button type="button" onClick={() => setBuyerLead(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            {bError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-[#1A0808] border border-rose-200 dark:border-[#FF453A]/40 text-rose-700 dark:text-[#FF453A] text-xs font-semibold">
                {bError}
              </div>
            )}

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">Final Agreed Deal Value (₹ Lakhs) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  value={bDealLakhs}
                  onChange={(e) => setBDealLakhs(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black font-mono font-bold text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">Sold Unit (Optional)</label>
                <select
                  value={bUnitId}
                  onChange={(e) => setBUnitId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black font-semibold text-slate-900 dark:text-white"
                >
                  <option value="">-- Select Inventory Unit --</option>
                  {flats
                    .filter((f) => f.status !== 'Sold')
                    .map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.unitNumber} ({f.projectName}) • ₹{f.priceLakhs}L
                      </option>
                    ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">Booking Token (₹ Lakhs)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={bTokenLakhs}
                    onChange={(e) => setBTokenLakhs(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black font-mono font-bold text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">Payment Mode</label>
                  <select
                    value={bPaymentMode}
                    onChange={(e) => setBPaymentMode(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black font-semibold text-slate-900 dark:text-white"
                  >
                    <option value="RTGS / Bank Transfer">RTGS / Bank Transfer</option>
                    <option value="Cheque / DD">Cheque / DD</option>
                    <option value="Home Loan Sanctioned">Home Loan Sanctioned</option>
                    <option value="UPI / Online">UPI / Online</option>
                  </select>
                </div>
              </div>

              {bUnitId && (
                <label className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bMarkUnitSold}
                    onChange={(e) => setBMarkUnitSold(e.target.checked)}
                    className="w-4 h-4 accent-emerald-500"
                  />
                  <span>Mark selected unit as Sold in Inventory</span>
                </label>
              )}

              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">Closing Remarks</label>
                <textarea
                  rows={2}
                  value={bNotes}
                  onChange={(e) => setBNotes(e.target.value)}
                  placeholder="Agreement date, allotment confirmation, or financing partner..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setBuyerLead(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={bSubmitting}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs shadow-md disabled:opacity-50"
              >
                {bSubmitting ? 'Converting...' : 'Confirm Buyer Conversion'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 3: CONVERSION JOURNEY INSPECTOR */}
      {journeyLead && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-3xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-slate-200 dark:border-[#1F1F22] pb-3">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">{journeyLead.name}</h3>
                <p className="text-xs text-slate-500 dark:text-neutral-400">
                  {journeyLead.phone} • {journeyLead.projectName} ({journeyLead.preferredConfig}) • Current Stage:{' '}
                  <strong className="text-sky-600 dark:text-[#00E5FF]">{journeyLead.status}</strong>
                </p>
              </div>
              <button type="button" onClick={() => setJourneyLead(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Stage Stepper */}
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-[10px]">
              {STAGE_ORDER.map((st, idx) => {
                const currentIdx = STAGE_ORDER.indexOf(journeyLead.status);
                const reached = currentIdx >= idx;
                return (
                  <div
                    key={st}
                    className={`p-2 rounded-xl border text-center font-bold ${
                      reached
                        ? 'bg-emerald-50 dark:bg-[#32D74B]/10 border-emerald-300 dark:border-[#32D74B]/40 text-emerald-700 dark:text-[#32D74B]'
                        : 'bg-slate-50 dark:bg-black border-slate-200 dark:border-[#1F1F22] text-slate-400'
                    }`}
                  >
                    <span className="block">{idx + 1}. {STAGE_META[st].shortLabel}</span>
                  </div>
                );
              })}
            </div>

            {/* Quotes History */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Quotes Issued</h4>
              {(quotesByLeadId[journeyLead.id] || []).length > 0 ? (
                <div className="space-y-2">
                  {(quotesByLeadId[journeyLead.id] || []).map((q) => (
                    <div
                      key={q.id}
                      className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <span className="font-extrabold text-amber-800 dark:text-amber-300 watt-mono">
                          {q.quoteRef}
                        </span>{' '}
                        <span className="text-slate-700 dark:text-slate-200 font-semibold">
                          • {q.unitNumber ? `Unit ${q.unitNumber} ` : ''}({q.config})
                        </span>
                        <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                          {q.paymentPlan} • Valid till: {q.validUntil || 'Open'}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="font-extrabold text-sm watt-mono text-slate-900 dark:text-white block">
                          {formatCurrencyLakhs(q.finalPriceLakhs)}
                        </span>
                        {q.discountLakhs > 0 && (
                          <span className="text-[10px] text-emerald-600 dark:text-[#32D74B]">
                            Discount: {formatCurrencyLakhs(q.discountLakhs)}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400">No formal quotes recorded yet for this lead.</p>
              )}
            </div>

            {/* Conversion Timeline */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Stage & Activity Log</h4>
              {journeyLead.timelineEvents && journeyLead.timelineEvents.length > 0 ? (
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {journeyLead.timelineEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-[#050505] border border-slate-200 dark:border-[#1F1F22] text-xs"
                    >
                      <div className="flex justify-between font-bold text-slate-900 dark:text-white">
                        <span>{ev.title}</span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {ev.timestamp ? new Date(ev.timestamp).toLocaleString() : 'Logged'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-neutral-400 mt-1">{ev.description}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400">
                  Initial summary: {journeyLead.conversationSummary || 'Lead created in CRM.'}
                </p>
              )}
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-slate-200 dark:border-[#1F1F22]">
              <button
                type="button"
                onClick={() => {
                  const target = journeyLead;
                  setJourneyLead(null);
                  openQuoteModal(target);
                }}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
              >
                Send / Revise Quote
              </button>
              {journeyLead.status !== 'Closed Won' && (
                <button
                  type="button"
                  onClick={() => {
                    const target = journeyLead;
                    setJourneyLead(null);
                    openBuyerModal(target);
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer"
                >
                  Convert to Buyer
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <ActionFeedbackModal feedback={feedback} onClose={() => setFeedback(null)} />
    </div>
  );
};

