import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Building2,
  CalendarCheck,
  DollarSign,
  Flame,
  Layers,
  Lock,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { apiService } from '../../lib/api';
import { BuilderAdminDashboardData } from '../../types';
import { Reveal } from '../ui/Reveal';

function formatLakhsCr(lakhs: number): string {
  if (!Number.isFinite(lakhs) || lakhs <= 0) return '₹0.00 L';
  if (lakhs >= 100) return `₹${(lakhs / 100).toFixed(2)} Cr`;
  return `₹${lakhs.toFixed(1)} L`;
}

export const BuilderAdminDashboard: React.FC<{ onNavigateTab?: (tab: string) => void }> = ({
  onNavigateTab,
}) => {
  const { activeRole, canViewAdminDashboard, activeTenant, activeProject, projects, leads, bookings, flats, leadQuotes } = useApp();
  const [rangeDays, setRangeDays] = useState<number>(30);
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    activeProject?.id && activeProject.id !== 'none' ? activeProject.id : ''
  );
  const [dashboardData, setDashboardData] = useState<BuilderAdminDashboardData | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [hoveredBucketIdx, setHoveredBucketIdx] = useState<number | null>(null);
  const [hoveredRevIdx, setHoveredRevIdx] = useState<number | null>(null);
  const [activeBarSeries, setActiveBarSeries] = useState({
    leads: true,
    bookings: true,
    quotes: true,
    buyers: true,
  });

  useEffect(() => {
    if (activeProject?.id && activeProject.id !== 'none') {
      setSelectedProjectId(activeProject.id);
    } else {
      setSelectedProjectId('');
    }
  }, [activeProject?.id]);

  const loadAnalytics = async () => {
    if (!canViewAdminDashboard || !activeTenant?.id) return;
    setLoading(true);
    try {
      const data = await apiService.getBuilderAdminDashboard(activeTenant.id, {
        days: rangeDays,
        projectId: selectedProjectId || null,
      });
      if (data && data.kpis) {
        setDashboardData(data);
      }
    } catch (err) {
      console.warn('Builder Admin analytics load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, [canViewAdminDashboard, activeRole, activeTenant?.id, rangeDays, selectedProjectId, leads.length, bookings.length, flats.length, leadQuotes.length]);

  // Strict Builder Admin + Explicitly Permitted User Access Lock
  if (!canViewAdminDashboard) {
    return (
      <div className="p-8 max-w-2xl mx-auto my-12 rounded-3xl bg-white dark:bg-[#0A0A0A] border border-rose-200 dark:border-[#FF453A]/40 text-center space-y-4 shadow-xl">
        <div className="w-16 h-16 rounded-full bg-rose-500/10 text-rose-500 mx-auto flex items-center justify-center">
          <Lock className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
          Restricted: Builder Admin & Permitted Executives Only
        </h2>
        <p className="text-xs text-slate-500 dark:text-neutral-400">
          This executive revenue, conversion, and timeline metrics dashboard is visible only to the Builder Administrator and team members granted dashboard access in Sales Team &amp; Roles.
        </p>
      </div>
    );
  }

  const kpis = dashboardData?.kpis;
  const timelineBars = useMemo(() => dashboardData?.timelineBars || [], [dashboardData]);
  const stageFunnel = dashboardData?.stageFunnel || [];
  const projectBreakdown = dashboardData?.projectBreakdown || [];
  const sourceBreakdown = dashboardData?.sourceBreakdown || [];
  const executivePerformance = dashboardData?.executivePerformance || [];
  const bookingStatusBreakdown = dashboardData?.bookingStatusBreakdown || [];
  const bookingSourceBreakdown = dashboardData?.bookingSourceBreakdown || [];
  const inventoryConfigBreakdown = dashboardData?.inventoryConfigBreakdown || [];

  const maxActivityCount = useMemo(() => {
    let maxV = 4;
    timelineBars.forEach((b) => {
      if (activeBarSeries.leads) maxV = Math.max(maxV, b.leadsCount);
      if (activeBarSeries.bookings) maxV = Math.max(maxV, b.siteBookingsCount);
      if (activeBarSeries.quotes) maxV = Math.max(maxV, b.quotesSentCount);
      if (activeBarSeries.buyers) maxV = Math.max(maxV, b.buyersConvertedCount);
    });
    return maxV;
  }, [timelineBars, activeBarSeries]);

  const maxTimelineRev = useMemo(() => {
    let maxV = 10;
    timelineBars.forEach((b) => {
      maxV = Math.max(maxV, b.estimatedRevenueLakhs, b.realizedRevenueLakhs);
    });
    return maxV;
  }, [timelineBars]);

  const maxFunnelCount = useMemo(
    () => Math.max(1, ...stageFunnel.map((s) => s.count)),
    [stageFunnel]
  );

  const maxProjectRev = useMemo(
    () => Math.max(10, ...projectBreakdown.map((p) => Math.max(p.estimatedRevenueLakhs, p.realizedRevenueLakhs))),
    [projectBreakdown]
  );

  const maxSourceLeads = useMemo(
    () => Math.max(1, ...sourceBreakdown.map((s) => s.leads)),
    [sourceBreakdown]
  );

  const maxExecRev = useMemo(
    () => Math.max(10, ...executivePerformance.map((e) => Math.max(e.realizedRevenueLakhs, e.estimatedPipelineLakhs))),
    [executivePerformance]
  );

  return (
    <div className="p-4 sm:p-6 w-full space-y-6 bg-slate-50 dark:bg-black text-slate-900 dark:text-white min-h-screen transition-colors">
      {/* Header + Filters */}
      <Reveal variant="down" className="p-4 sm:p-6 rounded-2xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] shadow-sm flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-50 dark:bg-[#FF453A]/10 border border-rose-200 dark:border-[#FF453A]/30 text-rose-700 dark:text-[#FF453A] text-[10px] font-extrabold uppercase tracking-wider">
              <ShieldAlert className="w-3 h-3" /> Builder Admin &amp; Permitted Access
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-sky-600 dark:text-[#00E5FF]">
              Executive Revenue & Timeline Analytics
            </span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Builder Admin Command Metrics Dashboard
          </h1>
          <p className="text-xs text-slate-500 dark:text-neutral-400">
            Complete telemetry across leads, site bookings, quotes, buyer conversions, and estimated vs realized revenue generation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto justify-end text-xs">
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black font-semibold text-slate-900 dark:text-white"
          >
            <option value="">All Projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-black border border-slate-200 dark:border-[#1F1F22]">
            {[
              { days: 7, label: '7D' },
              { days: 30, label: '30D' },
              { days: 90, label: '90D' },
              { days: 0, label: 'All' },
            ].map((opt) => (
              <button
                key={opt.days}
                type="button"
                onClick={() => setRangeDays(opt.days)}
                className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer ${
                  rangeDays === opt.days
                    ? 'bg-sky-600 dark:bg-[#00E5FF] text-white dark:text-black'
                    : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={loadAnalytics}
            disabled={loading}
            className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black hover:bg-slate-100 dark:hover:bg-[#141414] font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          {onNavigateTab && (
            <button
              type="button"
              onClick={() => onNavigateTab('b_conversion')}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <TrendingUp className="w-3.5 h-3.5" /> Lead → Quote Monitor
            </button>
          )}
        </div>
      </Reveal>

      {/* ROW 1: 6 CORE EXECUTIVE KPI CARDS */}
      <Reveal variant="up" delay={80} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-400">
            <span>Est. Revenue Gen</span>
            <DollarSign className="w-4 h-4 text-sky-500 dark:text-[#00E5FF]" />
          </div>
          <p className="text-2xl font-extrabold watt-mono text-sky-600 dark:text-[#00E5FF]">
            {formatLakhsCr(kpis?.estimatedTotalRevenueLakhs || 0)}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-neutral-400">
            Weighted pipeline: <strong className="text-slate-900 dark:text-white">{formatLakhsCr(kpis?.weightedEstimatedRevenueLakhs || 0)}</strong>
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-400">
            <span>Realized Revenue</span>
            <Award className="w-4 h-4 text-emerald-500 dark:text-[#32D74B]" />
          </div>
          <p className="text-2xl font-extrabold watt-mono text-emerald-600 dark:text-[#32D74B]">
            {formatLakhsCr(kpis?.realizedRevenueLakhs || 0)}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-neutral-400">
            {kpis?.soldUnits || 0} sold • {kpis?.reservedUnits || 0} reserved
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-400">
            <span>Quoted Pipeline</span>
            <BarChart3 className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-extrabold watt-mono text-amber-600 dark:text-amber-400">
            {formatLakhsCr(kpis?.quotedPipelineLakhs || 0)}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-neutral-400">
            {kpis?.totalQuotesSent || 0} quotes • Avg {formatLakhsCr(kpis?.avgQuoteValueLakhs || 0)}
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-400">
            <span>Total Leads</span>
            <Flame className="w-4 h-4 text-rose-500" />
          </div>
          <p className="text-2xl font-extrabold watt-mono text-slate-900 dark:text-white">{kpis?.totalLeads || 0}</p>
          <p className="text-[11px] text-slate-500 dark:text-neutral-400">
            <strong className="text-rose-500">{kpis?.hotLeads || 0} Hot</strong> • {kpis?.warmLeads || 0} Warm • {kpis?.coldLeads || 0} Cold
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-400">
            <span>Site Bookings</span>
            <CalendarCheck className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="text-2xl font-extrabold watt-mono text-indigo-600 dark:text-indigo-400">
            {kpis?.totalBookings || 0}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-neutral-400">
            {kpis?.completedBookings || 0} done • {kpis?.bookingCompletionRate || 0}% completion
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-400">
            <span>Buyer Conversion</span>
            <TrendingUp className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-extrabold watt-mono text-emerald-600 dark:text-[#32D74B]">
            {kpis?.overallLeadToBuyerRate || 0}%
          </p>
          <p className="text-[11px] text-slate-500 dark:text-neutral-400">
            Quote→Buyer: <strong>{kpis?.quoteToBuyerRate || 0}%</strong> • {kpis?.avgDaysToConvert || 0}d avg
          </p>
        </div>
      </Reveal>

      {/* ROW 2: PRIMARY BAR TIMELINE GRAPHS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Bar Timeline 1: Leads, Bookings, Quotes & Buyers Over Time */}
        <Reveal variant="up" delay={80} className="lg:col-span-7 p-4 sm:p-6 rounded-2xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-[#1F1F22] pb-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Leads, Site Bookings, Quotes & Buyers Timeline (Bar Graph)
              </h2>
              <p className="text-xs text-slate-500 dark:text-neutral-400">
                Chronological volume progression across pipeline stages. Click metrics to filter bars.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
              {[
                { key: 'leads', label: 'Leads', color: '#00E5FF' },
                { key: 'bookings', label: 'Bookings', color: '#6366f1' },
                { key: 'quotes', label: 'Quotes', color: '#f59e0b' },
                { key: 'buyers', label: 'Buyers', color: '#32D74B' },
              ].map((item) => {
                const active = activeBarSeries[item.key as keyof typeof activeBarSeries];
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() =>
                      setActiveBarSeries((prev) => ({ ...prev, [item.key]: !prev[item.key as keyof typeof prev] }))
                    }
                    className={`px-2.5 py-1 rounded-lg border flex items-center gap-1.5 transition cursor-pointer ${
                      active
                        ? 'bg-slate-100 dark:bg-black border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white'
                        : 'opacity-40 border-slate-200 dark:border-[#1F1F22] text-slate-400'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: item.color }} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Grouped Vertical Bar Chart */}
          <div className="relative pt-6 pb-2 px-2 rounded-xl bg-slate-50 dark:bg-[#050505] border border-slate-200 dark:border-[#1F1F22]">
            <div className="h-60 flex items-end justify-between gap-2 sm:gap-4 px-2 border-b border-slate-200 dark:border-[#1F1F22]">
              {timelineBars.map((bucket, idx) => {
                const barItems = [
                  activeBarSeries.leads && { label: 'Leads', val: bucket.leadsCount, color: '#00E5FF' },
                  activeBarSeries.bookings && { label: 'Bookings', val: bucket.siteBookingsCount, color: '#6366f1' },
                  activeBarSeries.quotes && { label: 'Quotes', val: bucket.quotesSentCount, color: '#f59e0b' },
                  activeBarSeries.buyers && { label: 'Buyers', val: bucket.buyersConvertedCount, color: '#32D74B' },
                ].filter(Boolean) as { label: string; val: number; color: string }[];

                return (
                  <div
                    key={bucket.label}
                    onMouseEnter={() => setHoveredBucketIdx(idx)}
                    onMouseLeave={() => setHoveredBucketIdx(null)}
                    className="relative flex-1 h-full flex flex-col justify-end items-center group"
                  >
                    {hoveredBucketIdx === idx && (
                      <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-20 w-36 p-2 rounded-xl bg-slate-900 text-white text-[10px] shadow-xl border border-slate-700 pointer-events-none">
                        <p className="font-bold text-[#00E5FF] mb-1">{bucket.label}</p>
                        <p>Leads: <strong>{bucket.leadsCount}</strong></p>
                        <p>Bookings: <strong>{bucket.siteBookingsCount}</strong></p>
                        <p>Quotes: <strong>{bucket.quotesSentCount}</strong></p>
                        <p>Buyers: <strong className="text-[#32D74B]">{bucket.buyersConvertedCount}</strong></p>
                      </div>
                    )}

                    <div className="w-full h-full flex items-end justify-center gap-1 px-0.5">
                      {barItems.map((bar) => {
                        const pct = Math.max(bar.val > 0 ? 8 : 3, Math.round((bar.val / maxActivityCount) * 100));
                        return (
                          <div
                            key={bar.label}
                            className="flex-1 max-w-[18px] rounded-t-md transition-all duration-300 relative flex items-start justify-center"
                            style={{
                              height: `${pct}%`,
                              backgroundColor: bar.color,
                              opacity: bar.val === 0 ? 0.2 : 0.95,
                            }}
                            title={`${bucket.label} - ${bar.label}: ${bar.val}`}
                          >
                            {bar.val > 0 && (
                              <span className="text-[9px] font-bold watt-mono text-slate-700 dark:text-slate-200 -mt-4">
                                {bar.val}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex justify-between gap-2 sm:gap-4 px-2 pt-2">
              {timelineBars.map((bucket) => (
                <span key={bucket.label} className="flex-1 text-center text-[10px] font-mono text-slate-500 dark:text-neutral-400">
                  {bucket.label}
                </span>
              ))}
            </div>
          </div>
        </Reveal>

        {/* Bar Timeline 2: Estimated vs Realized Revenue Generation */}
        <Reveal variant="up" delay={160} className="lg:col-span-5 p-4 sm:p-6 rounded-2xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-[#1F1F22] pb-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Revenue Generation Timeline (Bar Graph)
              </h2>
              <p className="text-xs text-slate-500 dark:text-neutral-400">
                Estimated weighted demand vs Realized buyer revenue per period.
              </p>
            </div>
            <div className="flex items-center gap-3 text-[10px] font-bold">
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-sky-500" /> Estimated</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> Realized</span>
            </div>
          </div>

          <div className="relative pt-6 pb-2 px-2 rounded-xl bg-slate-50 dark:bg-[#050505] border border-slate-200 dark:border-[#1F1F22]">
            <div className="h-60 flex items-end justify-between gap-3 px-2 border-b border-slate-200 dark:border-[#1F1F22]">
              {timelineBars.map((bucket, idx) => {
                const estPct = Math.max(bucket.estimatedRevenueLakhs > 0 ? 10 : 3, Math.round((bucket.estimatedRevenueLakhs / maxTimelineRev) * 100));
                const realPct = Math.max(bucket.realizedRevenueLakhs > 0 ? 10 : 3, Math.round((bucket.realizedRevenueLakhs / maxTimelineRev) * 100));
                return (
                  <div
                    key={bucket.label}
                    onMouseEnter={() => setHoveredRevIdx(idx)}
                    onMouseLeave={() => setHoveredRevIdx(null)}
                    className="relative flex-1 h-full flex items-end justify-center gap-1.5"
                  >
                    {hoveredRevIdx === idx && (
                      <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-20 w-40 p-2 rounded-xl bg-slate-900 text-white text-[10px] shadow-xl border border-slate-700 pointer-events-none">
                        <p className="font-bold text-[#00E5FF] mb-1">{bucket.label}</p>
                        <p>Estimated: <strong>{formatLakhsCr(bucket.estimatedRevenueLakhs)}</strong></p>
                        <p>Realized: <strong className="text-[#32D74B]">{formatLakhsCr(bucket.realizedRevenueLakhs)}</strong></p>
                      </div>
                    )}
                    <div
                      className="w-4 sm:w-5 rounded-t-md bg-sky-500 dark:bg-[#00E5FF] transition-all duration-300"
                      style={{
                        height: `${estPct}%`,
                        opacity: bucket.estimatedRevenueLakhs > 0 ? 0.95 : 0.2,
                      }}
                    />
                    <div
                      className="w-4 sm:w-5 rounded-t-md bg-emerald-500 dark:bg-[#32D74B] transition-all duration-300"
                      style={{
                        height: `${realPct}%`,
                        opacity: bucket.realizedRevenueLakhs > 0 ? 0.95 : 0.2,
                      }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="flex justify-between gap-3 px-2 pt-2">
              {timelineBars.map((bucket) => (
                <span key={bucket.label} className="flex-1 text-center text-[10px] font-mono text-slate-500 dark:text-neutral-400">
                  {bucket.label}
                </span>
              ))}
            </div>
          </div>
        </Reveal>
      </div>

      {/* ROW 3: CONVERSION FUNNEL BAR GRAPH & SITE BOOKINGS + INVENTORY MIX */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Stage Funnel Bar Chart */}
        <Reveal variant="up" delay={80} className="lg:col-span-7 p-4 sm:p-6 rounded-2xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#1F1F22] pb-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Lead → Site Visit → Quote → Buyer Conversion Funnel (Bar Chart)
              </h2>
              <p className="text-xs text-slate-500 dark:text-neutral-400">
                Stage counts & pipeline value. Lead→Visit: <strong>{kpis?.leadToVisitRate || 0}%</strong> • Visit→Quote: <strong>{kpis?.visitToQuoteRate || 0}%</strong> • Quote→Buyer: <strong>{kpis?.quoteToBuyerRate || 0}%</strong>
              </p>
            </div>
          </div>

          <div className="h-52 flex items-end justify-between gap-3 pt-6 px-3 rounded-xl bg-slate-50 dark:bg-[#050505] border border-slate-200 dark:border-[#1F1F22]">
            {stageFunnel.map((st, idx) => {
              const barColors = ['#64748b', '#0ea5e9', '#6366f1', '#f59e0b', '#a855f7', '#10b981'];
              const pctHeight = Math.max(st.count > 0 ? 12 : 4, Math.round((st.count / maxFunnelCount) * 100));
              return (
                <div key={st.stage} className="flex-1 h-full flex flex-col justify-end items-center gap-1.5">
                  <div
                    className="w-full max-w-[46px] rounded-t-xl transition-all duration-300 relative flex items-start justify-center"
                    style={{
                      height: `${pctHeight}%`,
                      backgroundColor: barColors[idx % barColors.length],
                      opacity: st.count > 0 ? 0.95 : 0.25,
                    }}
                  >
                    <span className="text-[11px] font-extrabold watt-mono text-slate-900 dark:text-white -mt-5">
                      {st.count}
                    </span>
                  </div>
                  <div className="text-center pb-2">
                    <span className="text-[10px] font-bold text-slate-700 dark:text-slate-200 block leading-tight">
                      {st.stage === 'Site Visit Booked' ? 'Site Visit' : st.stage === 'Closed Won' ? 'Buyer Won' : st.stage}
                    </span>
                    <span className="text-[9px] font-mono text-slate-400">
                      {formatLakhsCr(st.stageValueLakhs)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </Reveal>

        {/* Site Visit Bookings & Inventory Bar Summary */}
        <Reveal variant="up" delay={160} className="lg:col-span-5 p-4 sm:p-6 rounded-2xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] space-y-4">
          <div className="border-b border-slate-200 dark:border-[#1F1F22] pb-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Site Bookings Status & Inventory Telemetry
            </h2>
            <p className="text-xs text-slate-500 dark:text-neutral-400">
              Booking outcomes, channels, and unit monetization capacity.
            </p>
          </div>

          {/* Booking Status Bars */}
          <div className="space-y-2.5 text-xs">
            {bookingStatusBreakdown.map((bs) => {
              const totalB = Math.max(1, kpis?.totalBookings || 0);
              const pct = Math.round((bs.count / totalB) * 100);
              const barColor =
                bs.status === 'Completed'
                  ? '#10b981'
                  : bs.status === 'Confirmed'
                  ? '#0284c7'
                  : bs.status === 'Rescheduled'
                  ? '#f59e0b'
                  : '#ef4444';
              return (
                <div key={bs.status} className="space-y-1">
                  <div className="flex justify-between font-semibold">
                    <span>{bs.status}</span>
                    <span className="watt-mono">{bs.count} ({pct}%)</span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-black border border-slate-200 dark:border-[#1F1F22] overflow-hidden">
                    <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: barColor }} />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Inventory Value Tiles */}
          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200 dark:border-[#1F1F22] text-xs">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#050505] border border-slate-200 dark:border-[#1F1F22]">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">Available Inventory</span>
              <span className="text-base font-extrabold watt-mono text-sky-600 dark:text-[#00E5FF]">
                {kpis?.availableUnits || 0} / {kpis?.totalUnits || 0} Units
              </span>
              <span className="text-[10px] text-slate-500 block">
                Potential: {formatLakhsCr(kpis?.availableInventoryValueLakhs || 0)}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#050505] border border-slate-200 dark:border-[#1F1F22]">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">Sell-Through & Sources</span>
              <span className="text-base font-extrabold watt-mono text-emerald-600 dark:text-[#32D74B]">
                {kpis?.sellThroughPct || 0}% Sold/Res
              </span>
              <span className="text-[10px] text-slate-500 block truncate">
                {bookingSourceBreakdown.map((s) => `${s.source}:${s.count}`).join(' • ') || 'No bookings'}
              </span>
            </div>
          </div>
        </Reveal>
      </div>

      {/* ROW 4: PROJECT BAR COMPARISON + SOURCE ROI + TEAM PERFORMANCE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Project-wise Revenue Bar Chart */}
        <div className="lg:col-span-6 p-4 sm:p-6 rounded-2xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#1F1F22] pb-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Building2 className="w-4 h-4 text-sky-500 dark:text-[#00E5FF]" /> Project-Wise Revenue & Conversion (Bar)
            </h2>
          </div>

          <div className="space-y-3 text-xs">
            {projectBreakdown.length > 0 ? (
              projectBreakdown.map((proj) => {
                const estW = Math.round((proj.estimatedRevenueLakhs / maxProjectRev) * 100);
                const realW = Math.round((proj.realizedRevenueLakhs / maxProjectRev) * 100);
                return (
                  <div key={proj.projectId} className="p-3 rounded-xl bg-slate-50 dark:bg-[#050505] border border-slate-200 dark:border-[#1F1F22] space-y-2">
                    <div className="flex justify-between font-bold">
                      <span>{proj.projectName}</span>
                      <span className="watt-mono text-sky-600 dark:text-[#00E5FF]">
                        Est {formatLakhsCr(proj.estimatedRevenueLakhs)} • Won {formatLakhsCr(proj.realizedRevenueLakhs)}
                      </span>
                    </div>
                    <div className="space-y-1">
                      <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-black overflow-hidden">
                        <div className="h-full bg-sky-500 dark:bg-[#00E5FF] rounded-full" style={{ width: `${estW}%` }} />
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-black overflow-hidden">
                        <div className="h-full bg-emerald-500 dark:bg-[#32D74B] rounded-full" style={{ width: `${realW}%` }} />
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-3 text-[10px] text-slate-500 dark:text-neutral-400 font-mono">
                      <span>Leads: <strong>{proj.leads}</strong></span>
                      <span>Visits: <strong>{proj.bookings}</strong></span>
                      <span>Quotes: <strong>{proj.quotes}</strong></span>
                      <span>Buyers: <strong className="text-emerald-500">{proj.buyersWon}</strong></span>
                      <span>Units Sold: <strong>{proj.soldUnits}/{proj.totalUnits}</strong></span>
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-xs text-slate-400">No projects found.</p>
            )}
          </div>
        </div>

        {/* Lead Source Attribution & Sales Executive Bar */}
        <div className="lg:col-span-6 space-y-6">
          {/* Lead Sources Bar */}
          <div className="p-5 rounded-2xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] space-y-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 border-b border-slate-200 dark:border-[#1F1F22] pb-3">
              <Layers className="w-4 h-4 text-purple-500" /> Lead Source Attribution (Bar)
            </h2>
            <div className="space-y-2.5 text-xs">
              {sourceBreakdown.map((src) => (
                <div key={src.source} className="space-y-1">
                  <div className="flex justify-between font-semibold">
                    <span>{src.source}</span>
                    <span className="watt-mono text-slate-600 dark:text-neutral-300">
                      {src.leads} leads • {src.buyersWon} won ({src.conversionRate}%)
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-black border border-slate-200 dark:border-[#1F1F22] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-sky-500 to-purple-500"
                      style={{ width: `${Math.round((src.leads / maxSourceLeads) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
              {sourceBreakdown.length === 0 && <p className="text-xs text-slate-400">No lead channel data yet.</p>}
            </div>
          </div>

          {/* Sales Executive Performance Bar */}
          <div className="p-5 rounded-2xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] space-y-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 border-b border-slate-200 dark:border-[#1F1F22] pb-3">
              <Users className="w-4 h-4 text-emerald-500" /> Executive Revenue Contribution (Bar)
            </h2>
            <div className="space-y-2.5 text-xs">
              {executivePerformance.map((exec) => {
                const barVal = Math.max(exec.realizedRevenueLakhs, exec.estimatedPipelineLakhs);
                const wPct = Math.round((barVal / maxExecRev) * 100);
                return (
                  <div key={exec.id} className="space-y-1">
                    <div className="flex justify-between font-semibold">
                      <span>{exec.name} <span className="text-[10px] text-slate-400">({exec.role})</span></span>
                      <span className="watt-mono text-emerald-600 dark:text-[#32D74B]">
                        {formatLakhsCr(exec.realizedRevenueLakhs)} won • {exec.quotesSent} quotes
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-black border border-slate-200 dark:border-[#1F1F22] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-500 dark:bg-[#32D74B]"
                        style={{ width: `${wPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
              {executivePerformance.length === 0 && <p className="text-xs text-slate-400">No sales executives found.</p>}
            </div>
          </div>
        </div>
      </div>

      {/* Inventory Mix Table by Config */}
      {inventoryConfigBreakdown.length > 0 && (
        <div className="p-5 rounded-2xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] space-y-3 overflow-x-auto">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Unit Mix & Monetization by Configuration</h2>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#1F1F22] text-[10px] font-bold uppercase text-slate-400">
                <th className="p-2.5">Config / Unit Type</th>
                <th className="p-2.5 text-center">Total Units</th>
                <th className="p-2.5 text-center">Sold / Reserved</th>
                <th className="p-2.5 text-center">Available</th>
                <th className="p-2.5 text-right">Realized Value</th>
                <th className="p-2.5 text-right">Total Value</th>
              </tr>
            </thead>
            <tbody>
              {inventoryConfigBreakdown.map((row) => (
                <tr key={row.config} className="border-b border-slate-200 dark:border-[#1F1F22]">
                  <td className="p-2.5 font-bold">{row.config}</td>
                  <td className="p-2.5 text-center watt-mono">{row.totalUnits}</td>
                  <td className="p-2.5 text-center watt-mono text-emerald-500 font-bold">{row.soldUnits}</td>
                  <td className="p-2.5 text-center watt-mono text-sky-500">{row.availableUnits}</td>
                  <td className="p-2.5 text-right watt-mono text-emerald-600 dark:text-[#32D74B] font-bold">
                    {formatLakhsCr(row.realizedValueLakhs)}
                  </td>
                  <td className="p-2.5 text-right watt-mono font-bold">{formatLakhsCr(row.inventoryValueLakhs)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

