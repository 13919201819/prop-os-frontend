import React from 'react';
import {
  LayoutDashboard,
  Users,
  CalendarCheck,
  BarChart3,
  Sliders,
  FolderOpen,
  Home,
  MessageSquare,
  Building2,
  TrendingUp,
  ShieldCheck,
  CreditCard,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useLanguage } from '../../context/LanguageContext';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab }) => {
  const { activeRole, activeProject, projects, leads, salesExecutives, canViewAdminDashboard, isPaidSubscriber, trialDaysRemaining } = useApp();
  const { t } = useLanguage();

  const projectLeads =
    activeProject?.id && activeProject.id !== 'none'
      ? leads.filter(l => !l.projectId || l.projectId === activeProject.id)
      : leads;
  const hotLeadsCount = projectLeads.filter(l => l.leadScore === 'HOT').length;
  const docCount = activeProject?.documents?.length ?? 0;

  const navBtnClass = (tabId: string) =>
    `w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-medium transition cursor-pointer ${
      activeTab === tabId
        ? 'bg-sky-50 dark:bg-[#0A0A0A] text-sky-700 dark:text-[#00E5FF] font-semibold border border-sky-200 dark:border-[#00E5FF]/40'
        : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#121212]'
    }`;

  return (
    <aside className="hidden lg:flex w-64 bg-white dark:bg-black border-r border-slate-200 dark:border-[#1F1F22] flex-col justify-between shrink-0 select-none sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto self-start z-30 transition-colors">
      <div className="p-3.5 space-y-4">
        {/* Workspace Role Pill */}
        <div className="px-2.5 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-[#32D74B] animate-pulse shrink-0" />
          <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-neutral-400">
            {activeRole === 'super_admin'
              ? t('workspace_super', 'Super Admin')
              : activeRole === 'sales_exec'
              ? t('workspace_sales', 'Sales Portal')
              : t('workspace_builder', 'Builder OS')}
          </span>
        </div>

        {/* Builder Admin & Permitted Navigation */}
        {activeRole === 'builder_admin' && (
          <nav className="space-y-4">
            {/* Group 1: Overview & Pipeline */}
            <div className="space-y-1">
              <p className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">Overview</p>
              <button onClick={() => setActiveTab('b_dashboard')} className={navBtnClass('b_dashboard')}>
                <span className="flex items-center gap-2">
                  <LayoutDashboard className="w-3.5 h-3.5 text-sky-600 dark:text-[#00E5FF]" />
                  <span>{t('nav_dashboard', 'Executive Command')}</span>
                </span>
              </button>

              {canViewAdminDashboard && (
                <button onClick={() => setActiveTab('b_admin_metrics')} className={navBtnClass('b_admin_metrics')}>
                  <span className="flex items-center gap-2 min-w-0">
                    <ShieldCheck className="w-3.5 h-3.5 text-rose-600 dark:text-[#FF453A] shrink-0" />
                    <span className="truncate">{t('nav_admin_metrics', 'Admin Metrics')}</span>
                  </span>
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-rose-50 dark:bg-[#1A0808] text-rose-600 dark:text-[#FF453A] border border-rose-200 dark:border-[#FF453A]/30">
                    Admin
                  </span>
                </button>
              )}

              <button onClick={() => setActiveTab('b_conversion')} className={navBtnClass('b_conversion')}>
                <span className="flex items-center gap-2 min-w-0">
                  <TrendingUp className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span className="truncate">{t('nav_conversion', 'Lead → Quote & Buyer')}</span>
                </span>
              </button>
            </div>

            {/* Group 2: Project Workspace */}
            <div className="space-y-1">
              <p className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">Project Workspace</p>
              <button onClick={() => setActiveTab('b_projects')} className={navBtnClass('b_projects')}>
                <span className="flex items-center gap-2 min-w-0">
                  <Building2 className="w-3.5 h-3.5 text-sky-600 dark:text-[#00E5FF] shrink-0" />
                  <span className="truncate">{t('nav_projects', 'Projects & Details')}</span>
                </span>
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] text-slate-600 dark:text-neutral-300 watt-mono">
                  {projects.length}
                </span>
              </button>

              <button onClick={() => setActiveTab('b_documents')} className={navBtnClass('b_documents')}>
                <span className="flex items-center gap-2 min-w-0">
                  <FolderOpen className="w-3.5 h-3.5 text-emerald-600 dark:text-[#32D74B] shrink-0" />
                  <span className="truncate">{t('nav_documents', 'Project Documents')}</span>
                </span>
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] text-emerald-700 dark:text-[#32D74B] watt-mono">
                  {docCount}/5
                </span>
              </button>

              <button onClick={() => setActiveTab('b_inventory')} className={navBtnClass('b_inventory')}>
                <span className="flex items-center gap-2">
                  <Home className="w-3.5 h-3.5 text-indigo-600 dark:text-[#00E5FF]" />
                  <span>{t('nav_inventory', 'Units & Pricing')}</span>
                </span>
              </button>

              <button onClick={() => setActiveTab('b_leads')} className={navBtnClass('b_leads')}>
                <span className="flex items-center gap-2">
                  <Users className="w-3.5 h-3.5 text-emerald-600 dark:text-[#32D74B]" />
                  <span>{t('nav_leads', 'Qualified Leads')}</span>
                </span>
                {hotLeadsCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 dark:bg-[#1A0808] border border-rose-200 dark:border-[#FF453A]/40 text-rose-600 dark:text-[#FF453A] watt-mono">
                    {hotLeadsCount} Hot
                  </span>
                )}
              </button>

              <button onClick={() => setActiveTab('b_bookings')} className={navBtnClass('b_bookings')}>
                <span className="flex items-center gap-2">
                  <CalendarCheck className="w-3.5 h-3.5 text-sky-600 dark:text-[#00E5FF]" />
                  <span>{t('nav_bookings', 'Site Visits')}</span>
                </span>
              </button>
            </div>

            {/* Group 3: Growth & Setup */}
            <div className="space-y-1">
              <p className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">Growth &amp; Team</p>
              <button onClick={() => setActiveTab('b_analytics')} className={navBtnClass('b_analytics')}>
                <span className="flex items-center gap-2">
                  <BarChart3 className="w-3.5 h-3.5 text-sky-600 dark:text-[#00E5FF]" />
                  <span>{t('nav_analytics', 'Demand Insights')}</span>
                </span>
              </button>

              <button onClick={() => setActiveTab('b_whatsapp')} className={navBtnClass('b_whatsapp')}>
                <span className="flex items-center gap-2">
                  <MessageSquare className="w-3.5 h-3.5 text-emerald-600 dark:text-[#32D74B]" />
                  <span>{t('nav_whatsapp', 'WhatsApp Concierge')}</span>
                </span>
                <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-emerald-50 dark:bg-[#32D74B]/10 text-emerald-700 dark:text-[#32D74B] watt-mono">
                  24/7
                </span>
              </button>

              <button onClick={() => setActiveTab('b_team')} className={navBtnClass('b_team')}>
                <span className="flex items-center gap-2">
                  <Users className="w-3.5 h-3.5 text-sky-600 dark:text-[#00E5FF]" />
                  <span>{t('nav_team', 'Team & Access')}</span>
                </span>
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-[#0A0A0A] text-sky-700 dark:text-[#00E5FF] watt-mono">
                  {salesExecutives.length}
                </span>
              </button>

              <button onClick={() => setActiveTab('b_subscription')} className={navBtnClass('b_subscription')}>
                <span className="flex items-center gap-2 min-w-0">
                  <CreditCard className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span className="truncate">{t('nav_subscription', 'Subscription & Pay')}</span>
                </span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold watt-mono ${
                    isPaidSubscriber
                      ? 'bg-emerald-50 dark:bg-[#32D74B]/10 text-emerald-700 dark:text-[#32D74B]'
                      : 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {isPaidSubscriber ? 'Active' : `${trialDaysRemaining}d`}
                </span>
              </button>

              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <button
                  onClick={() => setActiveTab('b_widget_settings')}
                  className={`px-2 py-2 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1 border transition cursor-pointer ${
                    activeTab === 'b_widget_settings'
                      ? 'bg-sky-50 dark:bg-[#0A0A0A] text-sky-700 dark:text-[#00E5FF] border-sky-200 dark:border-[#00E5FF]/40'
                      : 'border-slate-200 dark:border-[#1F1F22] text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Sliders className="w-3 h-3 text-emerald-500" />
                  <span>Widget</span>
                </button>
                <button
                  onClick={() => setActiveTab('b_settings')}
                  className={`px-2 py-2 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1 border transition cursor-pointer ${
                    activeTab === 'b_settings'
                      ? 'bg-sky-50 dark:bg-[#0A0A0A] text-sky-700 dark:text-[#00E5FF] border-sky-200 dark:border-[#00E5FF]/40'
                      : 'border-slate-200 dark:border-[#1F1F22] text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Building2 className="w-3 h-3" />
                  <span>Org</span>
                </button>
              </div>
            </div>
          </nav>
        )}
      </div>

      {/* Bottom Active Project Summary Card */}
      <div className="p-3.5 pt-0">
        <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] space-y-1.5">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-[#32D74B] shrink-0" />
            <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
              {activeProject?.name || 'No Active Project'}
            </span>
          </div>
          <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-neutral-400 watt-mono gap-1 min-w-0">
            <span className="shrink-0 font-semibold">RERA:</span>
            <span className="truncate ml-1 font-bold text-sky-600 dark:text-[#00E5FF]" title={activeProject?.reraId || 'N/A'}>
              {activeProject?.reraId || 'N/A'}
            </span>
          </div>
          <div className="pt-1.5 border-t border-slate-200 dark:border-[#1F1F22] flex justify-between items-center text-[10px] text-slate-500 dark:text-neutral-400 font-medium">
            <span>Project Docs</span>
            <span className="font-bold text-slate-900 dark:text-white watt-mono">
              {docCount} {docCount === 1 ? 'Doc' : 'Docs'}
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
};
