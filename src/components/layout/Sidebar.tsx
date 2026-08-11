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
  UserCheck
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab }) => {
  const { activeRole, activeProject, leads, salesExecutives } = useApp();

  const hotLeadsCount = leads.filter(l => l.leadScore === 'HOT').length;

  return (
    <aside className="hidden lg:flex w-64 bg-white dark:bg-slate-950 border-r border-slate-200 dark:border-slate-800/80 flex-col justify-between shrink-0 select-none sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto self-start z-30 transition-colors">
      
      {/* Top Navigation Links */}
      <div className="p-3 space-y-6">
        
        {/* Workspace Label */}
        <div className="px-3 pt-2 flex items-center justify-between">
          <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 dark:text-slate-400">
            {activeRole === 'super_admin' ? 'Super Admin' : activeRole === 'sales_exec' ? 'Sales Portal' : 'Builder OS'}
          </span>
          <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse" />
        </div>

        {/* Builder Admin Links */}
        {activeRole === 'builder_admin' && (
          <nav className="space-y-1">
            <button
              onClick={() => setActiveTab('b_dashboard')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                activeTab === 'b_dashboard'
                  ? 'bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 font-bold border border-brand-200 dark:border-brand-500/20'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <LayoutDashboard className="w-4 h-4 text-brand-500 dark:text-brand-400" />
                <span>Executive Command</span>
              </div>
            </button>

            <button
              onClick={() => setActiveTab('b_projects')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                activeTab === 'b_projects'
                  ? 'bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 font-bold border border-brand-200 dark:border-brand-500/20'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900/60'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <FolderOpen className="w-4 h-4 text-sky-500 dark:text-sky-400 shrink-0" />
                <span className="truncate">Project Documents</span>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400">
                4
              </span>
            </button>

            <button
              onClick={() => setActiveTab('b_inventory')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                activeTab === 'b_inventory'
                  ? 'bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 font-bold border border-brand-200 dark:border-brand-500/20'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Home className="w-4 h-4 text-indigo-500 dark:text-indigo-400" />
                <span>Flat Inventory & Pricing</span>
              </div>
            </button>

            <button
              onClick={() => setActiveTab('b_leads')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                activeTab === 'b_leads'
                  ? 'bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 font-bold border border-brand-200 dark:border-brand-500/20'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Users className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
                <span>Qualified Leads</span>
              </div>
              {hotLeadsCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-rose-600 dark:text-rose-400">
                  {hotLeadsCount} Hot
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('b_bookings')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                activeTab === 'b_bookings'
                  ? 'bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 font-bold border border-brand-200 dark:border-brand-500/20'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <CalendarCheck className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                <span>Site Visit Bookings</span>
              </div>
            </button>

            <button
              onClick={() => setActiveTab('b_analytics')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                activeTab === 'b_analytics'
                  ? 'bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 font-bold border border-brand-200 dark:border-brand-500/20'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <BarChart3 className="w-4 h-4 text-purple-500 dark:text-purple-400" />
                <span>Demand Intelligence</span>
              </div>
            </button>

            <button
              onClick={() => setActiveTab('b_whatsapp')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                activeTab === 'b_whatsapp'
                  ? 'bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 font-bold border border-brand-200 dark:border-brand-500/20'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <MessageSquare className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
                <span>WhatsApp Assistant</span>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                24/7
              </span>
            </button>

            <button
              onClick={() => setActiveTab('b_team')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                activeTab === 'b_team'
                  ? 'bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 font-bold border border-brand-200 dark:border-brand-500/20'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <UserCheck className="w-4 h-4 text-brand-500 dark:text-brand-400" />
                <span>Sales Team & Roles</span>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20">
                {salesExecutives.length}
              </span>
            </button>

            <div className="pt-3 pb-1 border-t border-slate-200 dark:border-slate-900">
              <button
                onClick={() => setActiveTab('b_widget_settings')}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                  activeTab === 'b_widget_settings'
                    ? 'bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 font-bold border border-brand-200 dark:border-brand-500/20'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900/60'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Sliders className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
                  <span>Widget Branding & Embed</span>
                </div>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
              </button>
            </div>
          </nav>
        )}
      </div>

      {/* Bottom Tenant Info Card */}
      <div className="p-3">
        <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400" />
            <span className="text-xs font-bold text-slate-900 dark:text-slate-200">{activeProject.name}</span>
          </div>
          <p className="text-[10px] text-slate-500 dark:text-slate-400">RERA: {activeProject.reraId}</p>
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800/60 flex justify-between items-center text-[10px] text-slate-500 dark:text-slate-400 font-medium">
            <span>Indexed Brochure PDFs</span>
            <span className="font-bold text-slate-700 dark:text-slate-300">4 Documents</span>
          </div>
        </div>
      </div>

    </aside>
  );
};
