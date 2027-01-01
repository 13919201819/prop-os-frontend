import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Building2,
  CalendarCheck,
  ChevronRight,
  Flame,
  Gauge,
  MessageSquare,
  Mic,
  Plug,
  ShieldAlert,
  TrendingUp,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useLanguage } from '../../context/LanguageContext';
import { Reveal } from '../ui/Reveal';

export const BuilderDashboard: React.FC<{ onNavigateTab?: (tab: string) => void }> = ({ onNavigateTab }) => {
  const {
    activeProject,
    projects: allProjects,
    flats: allFlats,
    leads: allLeads,
    bookings: allBookings,
    salesExecutives,
    activeSubscription,
    canViewAdminDashboard,
    openPaymentModal,
  } = useApp();
  const { t } = useLanguage();

  const [timeframe, setTimeframe] = useState<'MONTH' | 'QUARTER' | 'ALL'>('MONTH');
  const [scopeAllProjects, setScopeAllProjects] = useState<boolean>(false);

  const hasActiveProject = Boolean(activeProject?.id && activeProject.id !== 'none');
  const isProjectScoped = hasActiveProject && !scopeAllProjects;

  const projects = useMemo(
    () => (isProjectScoped ? allProjects.filter(p => p.id === activeProject.id) : allProjects),
    [allProjects, activeProject?.id, isProjectScoped]
  );
  const flats = useMemo(
    () => (isProjectScoped ? allFlats.filter(f => !f.projectId || f.projectId === activeProject.id) : allFlats),
    [allFlats, activeProject?.id, isProjectScoped]
  );
  const leads = useMemo(
    () => (isProjectScoped ? allLeads.filter(l => !l.projectId || l.projectId === activeProject.id) : allLeads),
    [allLeads, activeProject?.id, isProjectScoped]
  );
  const bookings = useMemo(
    () => (isProjectScoped ? allBookings.filter(b => !b.projectId || b.projectId === activeProject.id) : allBookings),
    [allBookings, activeProject?.id, isProjectScoped]
  );

  // Dynamic Live Metrics from API State
  const totalLeadsCount = leads.length;
  const hotLeadsCount = leads.filter(l => l.leadScore === 'HOT').length;
  const warmLeadsCount = leads.filter(l => l.leadScore === 'WARM').length;
  const unassignedHotLeadsCount = leads.filter(
    l => l.leadScore === 'HOT' && !l.assignedSalesExecId && !l.assignedSalesExecName
  ).length;
  const bookedVisitsCount = bookings.length;
  const conversionRate = totalLeadsCount > 0 ? ((bookedVisitsCount / totalLeadsCount) * 100).toFixed(1) : '0.0';

  // Sales Executive Leaderboard Performance Metrics
  const employeeLeaderboardData = (salesExecutives || [])
    .map(exec => {
      const assignedLeads = leads.filter(
        l =>
          l.assignedSalesExecId === exec.id ||
          l.assignedSalesExecName === exec.name ||
          l.assignedSalesExecName?.toLowerCase() === exec.name?.toLowerCase()
      );

      const dynamicDealsClosed = assignedLeads.filter(
        l =>
          (l.status as string) === 'Closed Won' ||
          (l.status as string) === 'Booked' ||
          l.status === 'Site Visit Booked' ||
          l.status === 'Negotiation'
      ).length;

      const dynamicRevenueLakhs = assignedLeads
        .filter(
          l =>
            (l.status as string) === 'Closed Won' ||
            (l.status as string) === 'Booked' ||
            l.status === 'Site Visit Booked' ||
            l.status === 'Negotiation'
        )
        .reduce((acc, l) => acc + (l.budgetLakhs || 90), 0);

      const dealsClosedCount = dynamicDealsClosed > 0 ? dynamicDealsClosed : exec.dealsClosed || 0;
      const revenueDisplay =
        dynamicRevenueLakhs > 0
          ? `₹${(dynamicRevenueLakhs / 100).toFixed(2)} Cr`
          : typeof exec.salesRevenue === 'string'
          ? exec.salesRevenue
          : `₹${((exec.salesRevenue || 0) / 100).toFixed(2)} Cr`;

      const dynamicConvRate =
        assignedLeads.length > 0
          ? `${Math.round((dynamicDealsClosed / assignedLeads.length) * 100)}%`
          : exec.conversionRate || '0%';

      return {
        ...exec,
        dealsClosed: dealsClosedCount,
        salesRevenue: revenueDisplay,
        conversionRate: dynamicConvRate,
      };
    })
    .sort((a, b) => (b.dealsClosed || 0) - (a.dealsClosed || 0));

  // Units & Revenue Dynamics
  const totalUnits = projects.reduce((acc, p) => acc + (p.totalUnits || 0), 0) || flats.length;
  const totalSoldUnits = flats.filter(
    f => f.status === 'Sold' || (f.status as string) === 'Booked' || f.status === 'Reserved'
  ).length;
  const totalSoldPercentage = totalUnits > 0 ? ((totalSoldUnits / totalUnits) * 100).toFixed(1) : '0.0';

  const totalRevenueLakhs = flats
    .filter(f => f.status === 'Sold' || (f.status as string) === 'Booked' || f.status === 'Reserved')
    .reduce((acc, f) => acc + f.priceLakhs, 0);
  const totalSalesRevenueStr = `₹${(totalRevenueLakhs / 100).toFixed(2)} Cr`;

  // Dynamic Conversion Funnel
  const totalEnquiries = totalLeadsCount;
  const qualifiedLeadsCount = hotLeadsCount + warmLeadsCount;
  const closedDealsCount = leads.filter(
    l => l.status === 'Closed Won' || (l.status as string) === 'Booked' || l.status === 'Negotiation'
  ).length;

  const conversionFunnelData = [
    { stage: 'Total AI Enquiries', count: totalEnquiries, rate: totalEnquiries > 0 ? 100 : 0 },
    {
      stage: 'Qualified Demand (Hot + Warm)',
      count: qualifiedLeadsCount,
      rate: totalEnquiries > 0 ? Math.round((qualifiedLeadsCount / totalEnquiries) * 100) : 0,
    },
    {
      stage: 'Site Visits Scheduled',
      count: bookedVisitsCount,
      rate: totalEnquiries > 0 ? Math.round((bookedVisitsCount / totalEnquiries) * 100) : 0,
    },
    {
      stage: 'Offers & Deals Closed',
      count: closedDealsCount,
      rate: totalEnquiries > 0 ? Math.round((closedDealsCount / totalEnquiries) * 100) : 0,
    },
  ];

  // Pipeline Forecast Calculation
  const hotLeadsPipelineValueLakhs = leads
    .filter(l => l.leadScore === 'HOT')
    .reduce((acc, l) => acc + (l.budgetLakhs || 0), 0);
  const hotPipelineValueStr = `₹${(hotLeadsPipelineValueLakhs / 100).toFixed(2)} Cr`;

  const avgTicketLakhs =
    flats.length > 0 ? (flats.reduce((acc, f) => acc + f.priceLakhs, 0) / flats.length).toFixed(0) : '0';
  const siteVisitsBookedValueStr = `₹${((bookedVisitsCount * Number(avgTicketLakhs)) / 100).toFixed(2)} Cr`;

  const configCounts = leads.reduce<Record<string, number>>((acc, l) => {
    const cfg = l.preferredConfig || '3 BHK';
    acc[cfg] = (acc[cfg] || 0) + 1;
    return acc;
  }, {});
  const topConfig = Object.entries(configCounts).sort((a, b) => b[1] - a[1])[0] || ['N/A', 0];
  const topConfigPct = totalLeadsCount > 0 ? Math.round((topConfig[1] / totalLeadsCount) * 100) : 0;

  // Dynamic Lead Origin Channel Telemetry
  const channelCounts = leads.reduce<Record<string, number>>((acc, l) => {
    const src = l.source || 'Website AI Chat Widget';
    acc[src] = (acc[src] || 0) + 1;
    return acc;
  }, {});

  const channelDataList = [
    { label: 'Website AI Chat Widget', icon: Zap, key: 'Website AI Chat Widget' },
    { label: '24/7 WhatsApp Concierge', icon: MessageSquare, key: '24/7 WhatsApp Concierge' },
    { label: 'Inbound AI Phone Agent', icon: Mic, key: 'Inbound AI Phone Agent' },
    { label: 'Walk-in & Builder Log', icon: Building2, key: 'Walk-in & Manual Builder Log' },
    { label: 'Channel Partners & Brokers', icon: Users, key: 'Channel Partners & Brokers' },
  ].map(ch => {
    const count = channelCounts[ch.key] || 0;
    const pct = totalLeadsCount > 0 ? Math.round((count / totalLeadsCount) * 100) : 0;
    return { ...ch, count, pct };
  });

  // Smooth SVG Area Chart Series derived dynamically from live leads & bookings
  const areaSeries = useMemo(() => {
    const bucketCount = 7;
    const now = Date.now();
    const spanDays = timeframe === 'MONTH' ? 28 : timeframe === 'QUARTER' ? 84 : 180;
    const stepMs = (spanDays * 24 * 60 * 60 * 1000) / bucketCount;
    const labels =
      timeframe === 'MONTH'
        ? ['W-6', 'W-5', 'W-4', 'W-3', 'W-2', 'W-1', 'Now']
        : timeframe === 'QUARTER'
        ? ['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'Now']
        : ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'Live'];

    const counts = new Array(bucketCount).fill(0);
    leads.forEach(l => {
      const ts = l.createdAt ? new Date(l.createdAt).getTime() : now;
      const age = Math.max(0, now - (Number.isNaN(ts) ? now : ts));
      const idx = Math.max(0, Math.min(bucketCount - 1, bucketCount - 1 - Math.floor(age / stepMs)));
      counts[idx] += 1;
    });
    bookings.forEach(b => {
      const ts = b.createdAt ? new Date(b.createdAt).getTime() : now;
      const age = Math.max(0, now - (Number.isNaN(ts) ? now : ts));
      const idx = Math.max(0, Math.min(bucketCount - 1, bucketCount - 1 - Math.floor(age / stepMs)));
      counts[idx] += 1;
    });

    const maxVal = Math.max(4, ...counts);
    const width = 640;
    const height = 190;
    const padX = 24;
    const padY = 20;
    const innerW = width - padX * 2;
    const innerH = height - padY * 2;

    const coords = counts.map((val, i) => ({
      label: labels[i],
      value: val,
      x: padX + (i / (bucketCount - 1)) * innerW,
      y: padY + innerH - (val / maxVal) * innerH,
    }));

    let linePath = `M ${coords[0].x} ${coords[0].y}`;
    for (let i = 0; i < coords.length - 1; i++) {
      const p0 = coords[i];
      const p1 = coords[i + 1];
      const cx = (p0.x + p1.x) / 2;
      linePath += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
    }
    const baseY = padY + innerH;
    const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${baseY} L ${coords[0].x} ${baseY} Z`;

    return { coords, linePath, areaPath, width, height, padX, padY, innerH };
  }, [leads, bookings, timeframe]);

  // Dynamic Alert Conditions
  const alerts: Array<{ title: string; detail: string; actionLabel?: string; tab?: string }> = [];
  if (unassignedHotLeadsCount > 0) {
    alerts.push({
      title: `${unassignedHotLeadsCount} Unassigned Hot Lead Spike`,
      detail: 'High-budget enquiries detected without an assigned sales executive. Assign now to protect response SLA.',
      actionLabel: 'Assign Leads',
      tab: 'b_leads',
    });
  }
  if (hotLeadsCount > 0 && bookedVisitsCount === 0) {
    alerts.push({
      title: 'Zero Site Visits Scheduled for Hot Demand',
      detail: `${hotLeadsCount} qualified HOT buyers active with 0 booked site visits.`,
      actionLabel: 'Open Calendar',
      tab: 'b_bookings',
    });
  }
  if (projects.length > 0 && totalUnits > 0 && totalUnits - totalSoldUnits <= 5) {
    alerts.push({
      title: 'Low Inventory Threshold Alert',
      detail: `Only ${Math.max(0, totalUnits - totalSoldUnits)} units remaining across active projects.`,
      actionLabel: 'View Inventory',
      tab: 'b_inventory',
    });
  }

  return (
    <div className="p-4 sm:p-6 w-full space-y-6 bg-slate-50 dark:bg-black text-slate-900 dark:text-white min-h-screen transition-colors">
      {/* Top Executive Control Header */}
      <Reveal variant="down" className="p-4 sm:p-6 rounded-[16px] bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] shadow-sm flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-[#32D74B]/10 border border-emerald-200 dark:border-[#32D74B]/30 text-emerald-700 dark:text-[#32D74B] text-[11px] font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-[#32D74B] animate-pulse" />
              LIVE TELEMETRY
            </span>
            <span className="text-xs font-semibold text-slate-500 dark:text-neutral-400 uppercase tracking-wider flex items-center gap-2">
              <Gauge className="w-4 h-4 text-sky-600 dark:text-[#00E5FF]" />
              <span>{activeProject?.name || 'Active Project'}</span>
              <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-black border border-slate-200 dark:border-[#1F1F22] text-sky-700 dark:text-[#00E5FF] text-[10px] font-bold watt-mono">
                {activeSubscription.planName}
              </span>
            </span>
          </div>
          <h1 className="text-[24px] font-semibold tracking-tight text-slate-900 dark:text-white leading-tight">
            {t('heading_dashboard', 'Sales Telemetry & Performance Command')}
          </h1>
          <p className="text-[14px] text-slate-500 dark:text-neutral-400 max-w-2xl">
            {t(
              'subheading_dashboard',
              'Real-time demand throughput, scheduled site visits, executive conversion rates, and unit monetization.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          {hasActiveProject && (
            <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-black border border-slate-200 dark:border-[#1F1F22] text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setScopeAllProjects(false)}
                className={`px-2.5 py-1.5 rounded-lg transition cursor-pointer ${
                  !scopeAllProjects ? 'bg-sky-600 dark:bg-[#00E5FF] text-white dark:text-black' : 'text-slate-500'
                }`}
              >
                {activeProject.name}
              </button>
              <button
                type="button"
                onClick={() => setScopeAllProjects(true)}
                className={`px-2.5 py-1.5 rounded-lg transition cursor-pointer ${
                  scopeAllProjects ? 'bg-sky-600 dark:bg-[#00E5FF] text-white dark:text-black' : 'text-slate-500'
                }`}
              >
                All Projects
              </button>
            </div>
          )}

          {canViewAdminDashboard && (
            <button
              onClick={() => onNavigateTab && onNavigateTab('b_admin_metrics')}
              className="flex-1 lg:flex-none justify-center flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-50 dark:bg-[#00E5FF]/10 hover:bg-sky-100 dark:hover:bg-[#00E5FF]/20 border border-sky-200 dark:border-[#00E5FF]/30 text-sky-700 dark:text-[#00E5FF] text-xs font-bold transition cursor-pointer"
            >
              <TrendingUp className="w-4 h-4 shrink-0" />
              <span>Admin Bar Metrics</span>
            </button>
          )}

          <button
            onClick={() => onNavigateTab && onNavigateTab('b_conversion')}
            className="flex-1 lg:flex-none justify-center flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 hover:bg-amber-100 dark:hover:bg-amber-500/20 border border-amber-200 dark:border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-bold transition cursor-pointer"
          >
            <Activity className="w-4 h-4 shrink-0" />
            <span>Lead → Quote</span>
          </button>

          <button
            onClick={() => onNavigateTab && onNavigateTab('b_bookings')}
            className="flex-1 lg:flex-none justify-center flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 dark:bg-black hover:bg-emerald-100 dark:hover:bg-[#141414] border border-emerald-200 dark:border-[#1F1F22] text-emerald-700 dark:text-[#32D74B] text-xs font-semibold transition cursor-pointer"
          >
            <CalendarCheck className="w-4 h-4 shrink-0" />
            <span>Visits</span>
            <span className="watt-mono font-bold">({bookedVisitsCount})</span>
          </button>

          <button
            onClick={() => onNavigateTab && onNavigateTab('b_leads')}
            className="flex-1 lg:flex-none justify-center flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-50 dark:bg-[#1A0808] hover:bg-rose-100 dark:hover:bg-[#240B0B] border border-rose-200 dark:border-[#FF453A]/40 text-rose-700 dark:text-[#FF453A] text-xs font-semibold transition cursor-pointer"
          >
            <Flame className="w-4 h-4 shrink-0" />
            <span>Hot Leads</span>
            <span className="watt-mono font-bold">({hotLeadsCount})</span>
          </button>

          <button
            onClick={() => openPaymentModal('growth')}
            className="w-full sm:w-auto justify-center flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 dark:bg-[#00E5FF] hover:bg-sky-500 dark:hover:bg-[#33ebff] text-white dark:text-black text-xs font-bold transition shadow-sm cursor-pointer"
          >
            <Zap className="w-4 h-4 shrink-0" />
            <span>Upgrade Plan</span>
          </button>
        </div>
      </Reveal>

      {/* TOP ROW: 3-Column KPI Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* KPI 1 */}
        <Reveal variant="up" delay={0} className="p-4 sm:p-6 rounded-[16px] bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
              Active Buyer Demand
            </span>
            <div className="p-2 rounded-xl bg-sky-50 dark:bg-[#00E5FF]/10 border border-sky-200 dark:border-[#00E5FF]/30 text-sky-600 dark:text-[#00E5FF]">
              <Zap className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <p className="watt-kpi text-sky-600 dark:text-[#00E5FF]">{totalLeadsCount}</p>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-[#32D74B] watt-mono">
              <Activity className="w-3.5 h-3.5" />
              {hotLeadsCount} HOT
            </span>
          </div>
          <div className="pt-2 border-t border-slate-200 dark:border-[#1F1F22] flex items-center justify-between text-xs text-slate-500 dark:text-neutral-400">
            <span>Qualified (Hot + Warm)</span>
            <span className="watt-mono font-semibold text-slate-900 dark:text-white">{qualifiedLeadsCount} leads</span>
          </div>
        </Reveal>

        {/* KPI 2 */}
        <Reveal variant="up" delay={80} className="p-4 sm:p-6 rounded-[16px] bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
              Booked Visits & Conversion
            </span>
            <div className="p-2 rounded-xl bg-sky-50 dark:bg-[#00E5FF]/10 border border-sky-200 dark:border-[#00E5FF]/30 text-sky-600 dark:text-[#00E5FF]">
              <Gauge className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <p className="watt-kpi text-sky-600 dark:text-[#00E5FF]">{bookedVisitsCount}</p>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-[#32D74B] watt-mono">
              <ArrowUpRight className="w-3.5 h-3.5" />
              {conversionRate}% CONV
            </span>
          </div>
          <div className="pt-2 border-t border-slate-200 dark:border-[#1F1F22] flex items-center justify-between text-xs text-slate-500 dark:text-neutral-400">
            <span>Visit Pipeline Value</span>
            <span className="watt-mono font-semibold text-emerald-600 dark:text-[#32D74B]">{siteVisitsBookedValueStr}</span>
          </div>
        </Reveal>

        {/* KPI 3 */}
        <Reveal variant="up" delay={160} className="p-4 sm:p-6 rounded-[16px] bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
              Realized Sales Output
            </span>
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-[#32D74B]/10 border border-emerald-200 dark:border-[#32D74B]/30 text-emerald-600 dark:text-[#32D74B]">
              <Plug className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <p className="watt-kpi text-sky-600 dark:text-[#00E5FF] truncate">{totalSalesRevenueStr}</p>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-[#32D74B] watt-mono shrink-0">
              {totalSoldUnits}/{totalUnits} SOLD
            </span>
          </div>
          <div className="pt-2 border-t border-slate-200 dark:border-[#1F1F22] flex items-center justify-between text-xs text-slate-500 dark:text-neutral-400">
            <span>Sold Ratio / Avg Ticket</span>
            <span className="watt-mono font-semibold text-slate-900 dark:text-white">
              {totalSoldPercentage}% · ₹{avgTicketLakhs}L
            </span>
          </div>
        </Reveal>
      </div>

      {/* MAIN TELEMETRY ROW: 8-Col Area Chart + 4-Col Alert Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Main Area Chart & Conversion Funnel (8 Columns) */}
        <Reveal variant="up" delay={80} className="lg:col-span-8 p-4 sm:p-6 rounded-[16px] bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-[#1F1F22] pb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-sky-600 dark:text-[#00E5FF]" />
                <span>Sales Demand & Site Visit Throughput</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                Smoothed enquiry & booking activity across active windows (no synthetic data).
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-black border border-slate-200 dark:border-[#1F1F22] text-xs">
              {(['MONTH', 'QUARTER', 'ALL'] as const).map(tf => (
                <button
                  key={tf}
                  onClick={() => setTimeframe(tf)}
                  className={`px-3 py-1 rounded-lg font-semibold transition cursor-pointer ${
                    timeframe === tf
                      ? 'bg-sky-600 dark:bg-[#00E5FF] text-white dark:text-black'
                      : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tf === 'MONTH' ? '28D' : tf === 'QUARTER' ? '90D' : 'All'}
                </button>
              ))}
            </div>
          </div>

          {/* Smooth SVG Area Chart */}
          <div className="rounded-xl bg-slate-50 dark:bg-[#050505] border border-slate-200 dark:border-[#1F1F22] p-4">
            <svg
              viewBox={`0 0 ${areaSeries.width} ${areaSeries.height}`}
              className="w-full h-44 overflow-visible"
              role="img"
              aria-label="Sales Demand Area Chart"
            >
              <defs>
                <linearGradient id="wattAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#30D158" stopOpacity="0.36" />
                  <stop offset="65%" stopColor="#00E5FF" stopOpacity="0.14" />
                  <stop offset="100%" stopColor="#000000" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {[0, 0.25, 0.5, 0.75, 1].map((frac, idx) => {
                const y = areaSeries.padY + areaSeries.innerH * frac;
                return (
                  <line
                    key={idx}
                    x1={areaSeries.padX}
                    y1={y}
                    x2={areaSeries.width - areaSeries.padX}
                    y2={y}
                    className="watt-grid-line"
                    strokeWidth="1"
                  />
                );
              })}

              <path d={areaSeries.areaPath} fill="url(#wattAreaGrad)" />
              <path
                d={areaSeries.linePath}
                fill="none"
                stroke="#0284c7"
                className="dark:stroke-[#00E5FF]"
                strokeWidth="2"
                strokeLinecap="round"
              />

              {areaSeries.coords.map((pt, i) => (
                <g key={i}>
                  <circle cx={pt.x} cy={pt.y} r="3.5" className="fill-sky-600 dark:fill-[#00E5FF]" />
                  <text
                    x={pt.x}
                    y={areaSeries.height - 2}
                    textAnchor="middle"
                    className="fill-slate-500 dark:fill-neutral-400"
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {pt.label}
                  </text>
                </g>
              ))}
            </svg>
          </div>

          {/* 4-Stage Pipeline Conversion Bars */}
          <div className="space-y-3 pt-1">
            {conversionFunnelData.map((item, idx) => (
              <div key={idx} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-800 dark:text-white truncate pr-2">{item.stage}</span>
                  <span className="watt-mono font-semibold text-sky-600 dark:text-[#00E5FF] shrink-0">
                    {item.count} ({item.rate}%)
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-black border border-slate-200 dark:border-[#1F1F22] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${item.rate}%`,
                      background:
                        idx === 3 ? '#10b981' : 'linear-gradient(90deg, #0284c7 0%, #10b981 100%)',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Reveal>

        {/* Right 4 Columns: Priority Alert Panel & Forecast Telemetry */}
        <Reveal variant="up" delay={160} className="lg:col-span-4 p-4 sm:p-6 rounded-[16px] bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] shadow-sm flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#1F1F22] pb-4">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-rose-600 dark:text-[#FF453A]" />
                <span>System & Spike Alerts</span>
              </h2>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold watt-mono bg-slate-100 dark:bg-black border border-slate-200 dark:border-[#1F1F22] text-slate-600 dark:text-neutral-400">
                {alerts.length} ACTIVE
              </span>
            </div>

            {alerts.length > 0 ? (
              <div className="space-y-3">
                {alerts.map((alert, idx) => (
                  <div
                    key={idx}
                    className="p-4 space-y-2 bg-rose-50 dark:bg-[#1A0808] text-rose-700 dark:text-[#FF453A] border-l-4 border-rose-600 dark:border-[#FF453A] rounded-r-xl"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-xs flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        {alert.title}
                      </span>
                    </div>
                    <p className="text-xs opacity-90 leading-relaxed">{alert.detail}</p>
                    {alert.actionLabel && alert.tab && (
                      <button
                        onClick={() => onNavigateTab && onNavigateTab(alert.tab!)}
                        className="text-[11px] font-bold text-sky-700 dark:text-[#00E5FF] hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <span>{alert.actionLabel}</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-[#050505] border border-emerald-200 dark:border-[#1F1F22] border-l-4 border-l-emerald-500 dark:border-l-[#32D74B] space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-[#32D74B]">
                  <Activity className="w-4 h-4" />
                  <span>All Sales Channels Nominal</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-neutral-400 leading-relaxed">
                  No unassigned hot lead spikes or low-inventory bottlenecks detected for this workspace.
                </p>
              </div>
            )}
          </div>

          {/* Pipeline Valuation Sub-Telemetry */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#050505] border border-slate-200 dark:border-[#1F1F22] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                Hot Lead Pipeline Value
              </span>
              <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-[#32D74B]" />
            </div>
            <p className="watt-mono text-2xl font-bold text-emerald-600 dark:text-[#32D74B]">{hotPipelineValueStr}</p>
            <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-[#1F1F22] text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-neutral-400">Top Requested Config</span>
                <span className="watt-mono font-semibold text-sky-600 dark:text-[#00E5FF]">
                  {topConfig[0]} ({topConfigPct}%)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-neutral-400">Active Projects</span>
                <span className="watt-mono font-semibold text-slate-900 dark:text-white">{projects.length}</span>
              </div>
            </div>
          </div>
        </Reveal>
      </div>

      {/* SECTION 2: EXECUTIVE LEADERBOARD TABLE */}
      <Reveal variant="up" delay={80} className="p-4 sm:p-6 rounded-[16px] bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-[#1F1F22] pb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Trophy className="w-5 h-5 text-sky-600 dark:text-[#00E5FF]" />
              <span>Sales Executive Performance Telemetry</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
              Live ranking by closed units, realized revenue, visit-to-sale ratio, and response latency.
            </p>
          </div>

          <button
            onClick={() => onNavigateTab && onNavigateTab('b_team')}
            className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-black hover:bg-slate-200 dark:hover:bg-[#141414] border border-slate-200 dark:border-[#1F1F22] text-sky-700 dark:text-[#00E5FF] font-semibold text-xs flex items-center gap-1.5 transition cursor-pointer"
          >
            <Users className="w-3.5 h-3.5" />
            <span>Manage Team & Roles</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#1F1F22] text-[10px] font-semibold text-slate-500 dark:text-neutral-400 uppercase tracking-wider bg-slate-50 dark:bg-[#050505]">
                <th className="p-3">Rank & Executive</th>
                <th className="p-3 text-center">Deals Closed</th>
                <th className="p-3 text-right">Revenue Generated</th>
                <th className="p-3 text-center">Visit-to-Sale %</th>
                <th className="p-3 text-center">Avg Response</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {employeeLeaderboardData.length > 0 ? (
                employeeLeaderboardData.map((emp, index) => (
                  <tr
                    key={emp.id}
                    className="border-b border-slate-200 dark:border-[#1F1F22] hover:bg-slate-50 dark:hover:bg-[#141414] transition-colors"
                  >
                    <td className="p-3">
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs watt-mono ${
                            index === 0
                              ? 'bg-sky-600 dark:bg-[#00E5FF] text-white dark:text-black'
                              : 'bg-slate-100 dark:bg-black border border-slate-200 dark:border-[#1F1F22] text-slate-600 dark:text-neutral-400'
                          }`}
                        >
                          #{index + 1}
                        </span>
                        <img
                          src={emp.avatar}
                          alt={emp.name}
                          className="w-8 h-8 rounded-full object-cover border border-slate-200 dark:border-[#1F1F22]"
                        />
                        <div>
                          <span className="font-semibold text-slate-900 dark:text-white text-sm block">{emp.name}</span>
                          <span className="text-[11px] text-slate-500 dark:text-neutral-400">{emp.role}</span>
                        </div>
                      </div>
                    </td>

                    <td className="p-3 text-center">
                      <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-black border border-emerald-200 dark:border-[#1F1F22] text-emerald-700 dark:text-[#32D74B] font-bold watt-mono">
                        {emp.dealsClosed}
                      </span>
                    </td>

                    <td className="p-3 text-right">
                      <span className="font-bold text-slate-900 dark:text-white watt-mono text-sm block">{emp.salesRevenue}</span>
                    </td>

                    <td className="p-3 text-center font-bold text-sky-600 dark:text-[#00E5FF] watt-mono">
                      {emp.conversionRate}
                    </td>

                    <td className="p-3 text-center text-slate-500 dark:text-neutral-400 watt-mono">{emp.avgResponseTime}</td>

                    <td className="p-3">
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-emerald-50 dark:bg-[#32D74B]/10 text-emerald-700 dark:text-[#32D74B] border border-emerald-200 dark:border-[#32D74B]/30">
                        {emp.badge}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr className="border-b border-slate-200 dark:border-[#1F1F22]">
                  <td colSpan={6} className="p-6 text-center text-slate-500 dark:text-neutral-400 text-xs">
                    No sales executives registered yet. Click{' '}
                    <strong className="text-sky-600 dark:text-[#00E5FF]">Manage Team & Roles</strong> to add executives.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Reveal>

      {/* SECTION 3: 8-Col Multi-Project Inventory + 4-Col Lead Channel Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Reveal variant="up" delay={80} className="lg:col-span-8 p-4 sm:p-6 rounded-[16px] bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#1F1F22] pb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <Building2 className="w-5 h-5 text-sky-600 dark:text-[#00E5FF]" />
                <span>Multi-Project Inventory Telemetry</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">Sold vs available unit capacity per project.</p>
            </div>
            <button
              onClick={() => onNavigateTab && onNavigateTab('b_inventory')}
              className="text-xs font-semibold text-sky-600 dark:text-[#00E5FF] hover:underline flex items-center gap-1 cursor-pointer"
            >
              Inventory Manager <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            {projects.length > 0 ? (
              projects.map(proj => {
                const sold = proj.totalUnits - proj.availableUnits;
                const pctSold = proj.totalUnits > 0 ? Math.round((sold / proj.totalUnits) * 100) : 0;
                return (
                  <div
                    key={proj.id}
                    className="p-4 rounded-xl bg-slate-50 dark:bg-[#050505] border border-slate-200 dark:border-[#1F1F22] space-y-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <span className="font-semibold text-slate-900 dark:text-white text-sm block">{proj.name}</span>
                        <span className="text-[11px] text-slate-500 dark:text-neutral-400">
                          {proj.location}, {proj.city}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-sky-600 dark:text-[#00E5FF] watt-mono block">{proj.priceRange}</span>
                        <span className="text-[11px] text-slate-500 dark:text-neutral-400 watt-mono">
                          {sold}/{proj.totalUnits} Sold ({pctSold}%)
                        </span>
                      </div>
                    </div>

                    <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-black border border-slate-300 dark:border-[#1F1F22] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${pctSold}%`,
                          background: 'linear-gradient(90deg, #0284c7 0%, #10b981 100%)',
                        }}
                      />
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="p-6 rounded-xl bg-slate-50 dark:bg-[#050505] border border-slate-200 dark:border-[#1F1F22] text-center text-xs text-slate-500 dark:text-neutral-400">
                No projects configured yet. Add a project to monitor inventory capacity.
              </div>
            )}
          </div>
        </Reveal>

        <Reveal variant="up" delay={160} className="lg:col-span-4 p-4 sm:p-6 rounded-[16px] bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#1F1F22] pb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <Plug className="w-5 h-5 text-emerald-600 dark:text-[#32D74B]" />
                <span>Lead Origin Channels</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">Distribution across AI & manual feeds.</p>
            </div>
          </div>

          <div className="space-y-3 text-xs">
            {channelDataList.map((ch, idx) => {
              const IconComp = ch.icon;
              return (
                <div
                  key={idx}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-[#050505] border border-slate-200 dark:border-[#1F1F22] hover:bg-slate-100 dark:hover:bg-[#141414] transition-colors"
                >
                  <span className="font-medium flex items-center gap-2 text-slate-800 dark:text-white">
                    <IconComp className="w-4 h-4 text-sky-600 dark:text-[#00E5FF]" />
                    <span>{ch.label}</span>
                  </span>
                  <span className="watt-mono font-semibold text-emerald-600 dark:text-[#32D74B]">
                    {ch.count} ({ch.pct}%)
                  </span>
                </div>
              );
            })}
          </div>
        </Reveal>
      </div>

      {/* SECTION 4: RECENT AI ENQUIRIES STREAM */}
      <Reveal variant="up" delay={80} className="p-4 sm:p-6 rounded-[16px] bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#1F1F22] pb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Recent AI Enquiries Stream</h2>
            <p className="text-xs text-slate-500 dark:text-neutral-400">Live auto-qualified buyer signals.</p>
          </div>
          <button
            onClick={() => onNavigateTab && onNavigateTab('b_leads')}
            className="text-xs font-semibold text-sky-600 dark:text-[#00E5FF] hover:underline flex items-center gap-1 cursor-pointer"
          >
            Manage All ({leads.length}) <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {leads.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {leads.slice(0, 2).map(lead => (
              <div
                key={lead.id}
                className="p-4 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-[#050505] space-y-2 hover:bg-slate-100 dark:hover:bg-[#141414] transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900 dark:text-white text-sm">{lead.name}</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold watt-mono ${
                        lead.leadScore === 'HOT'
                          ? 'bg-rose-50 dark:bg-[#1A0808] text-rose-600 dark:text-[#FF453A] border border-rose-200 dark:border-[#FF453A]/40'
                          : 'bg-emerald-50 dark:bg-[#0A0A0A] text-emerald-700 dark:text-[#32D74B] border border-emerald-200 dark:border-[#32D74B]/30'
                      }`}
                    >
                      {lead.leadScore}
                    </span>
                  </div>
                  <span className="text-[11px] text-sky-600 dark:text-[#00E5FF] font-semibold watt-mono">{lead.budget}</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-neutral-400 line-clamp-2">{lead.conversationSummary}</p>
                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-neutral-400 pt-2 border-t border-slate-200 dark:border-[#1F1F22]">
                  <span>
                    Config: <strong className="text-slate-900 dark:text-white">{lead.preferredConfig}</strong>
                  </span>
                  <span>
                    Assigned: <strong className="text-slate-900 dark:text-white">{lead.assignedSalesExecName || 'Unassigned'}</strong>
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-6 rounded-xl bg-slate-50 dark:bg-[#050505] border border-slate-200 dark:border-[#1F1F22] text-center text-xs text-slate-500 dark:text-neutral-400">
            No buyer enquiries recorded yet for this workspace.
          </div>
        )}
      </Reveal>
    </div>
  );
};
