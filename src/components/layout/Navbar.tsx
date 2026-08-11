import React, { useState } from 'react';
import {
  Building2,
  ChevronDown,
  Plus,
  Bell,
  Globe,
  User,
  Shield,
  Briefcase,
  Layers,
  Check,
  Sun,
  Moon,
  Zap,
  Menu,
  X,
  LayoutDashboard,
  FolderOpen,
  Home,
  Users as UsersIcon,
  CalendarCheck,
  BarChart3,
  MessageSquare,
  UserCheck,
  Sliders
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { UserRole } from '../../types';

interface NavbarProps {
  onOpenSaaSPage?: () => void;
  onOpenCreateProject?: () => void;
  activeTab?: string;
  setActiveTab?: (tab: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenSaaSPage,
  onOpenCreateProject,
  activeTab,
  setActiveTab
}) => {
  const {
    activeRole,
    setActiveRole,
    activeProject,
    setActiveProject,
    projects,
    activeTenant,
    darkMode,
    toggleDarkMode,
    openPaymentModal,
    leads,
    salesExecutives
  } = useApp();

  const [isProjectDropdownOpen, setIsProjectDropdownOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);

  const hotLeadsCount = leads.filter(l => l.leadScore === 'HOT').length;

  const getRoleLabel = (role: UserRole) => {
    switch (role) {
      case 'super_admin': return 'Super Admin Command';
      case 'builder_admin': return 'Builder Workspace';
      case 'sales_exec': return 'Sales Executive Portal';
      case 'buyer': return 'Buyer Showcase Experience';
      default: return 'Builder Admin';
    }
  };

  const navLinks = [
    { id: 'b_dashboard', label: 'Executive Command', icon: LayoutDashboard, color: 'text-brand-500' },
    { id: 'b_projects', label: 'Project Documents', icon: FolderOpen, color: 'text-sky-500' },
    { id: 'b_inventory', label: 'Flat Inventory & Pricing', icon: Home, color: 'text-indigo-500' },
    { id: 'b_leads', label: 'Qualified Leads', icon: UsersIcon, color: 'text-emerald-500', badge: hotLeadsCount > 0 ? `${hotLeadsCount} Hot` : undefined },
    { id: 'b_bookings', label: 'Site Visit Bookings', icon: CalendarCheck, color: 'text-amber-500' },
    { id: 'b_analytics', label: 'Demand Intelligence', icon: BarChart3, color: 'text-purple-500' },
    { id: 'b_whatsapp', label: 'WhatsApp Assistant', icon: MessageSquare, color: 'text-emerald-500', badge: '24/7' },
    { id: 'b_team', label: 'Sales Team & Roles', icon: UserCheck, color: 'text-brand-500', count: salesExecutives.length },
    { id: 'b_widget_settings', label: 'Widget Branding & Embed', icon: Sliders, color: 'text-emerald-500' }
  ];

  return (
    <header className="sticky top-0 z-40 w-full bg-white/90 dark:bg-slate-950/90 backdrop-blur-xl border-b border-slate-200 dark:border-slate-800/80 px-3 sm:px-4 lg:px-8 transition-colors shadow-xs">
      <div className="h-16 flex items-center justify-between gap-2">
        
        {/* Left Branding & Project Selector */}
        <div className="flex items-center gap-2 sm:gap-4 lg:gap-6 min-w-0">
          
          {/* Mobile Drawer Hamburger Button (Visible on < lg) */}
          <button
            onClick={() => setIsMobileDrawerOpen(!isMobileDrawerOpen)}
            className="lg:hidden p-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition shrink-0"
            aria-label="Toggle navigation drawer"
          >
            {isMobileDrawerOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          {/* SaaS Brand Logo */}
          <div className="flex items-center gap-2 cursor-pointer shrink-0" onClick={onOpenSaaSPage}>
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-tr from-brand-600 via-indigo-500 to-sky-400 flex items-center justify-center text-white shadow-lg shadow-brand-500/20 shrink-0">
              <Building2 className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1">
                <span className="font-extrabold text-xs sm:text-sm tracking-tight text-slate-900 dark:text-white">PropSales</span>
                <span className="px-1.5 py-0.5 rounded text-[8px] sm:text-[9px] font-extrabold bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20 uppercase tracking-wider">
                  AI OS
                </span>
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium hidden sm:block">Digital Sales Operating System</p>
            </div>
          </div>

          <div className="h-5 w-px bg-slate-200 dark:bg-slate-800 hidden sm:block shrink-0" />

          {/* Active Project Selector */}
          <div className="relative min-w-0">
            <button
              onClick={() => setIsProjectDropdownOpen(!isProjectDropdownOpen)}
              className="flex items-center gap-1.5 sm:gap-2.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 transition shadow-xs max-w-[140px] sm:max-w-[200px]"
            >
              <div className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse shrink-0" />
              <span className="truncate">{activeProject?.name || 'Select Project'}</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </button>

            {isProjectDropdownOpen && (
              <div className="absolute left-0 mt-2 w-64 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl py-2 z-50 animate-in fade-in zoom-in-95">
                <div className="px-3 py-1.5 border-b border-slate-100 dark:border-slate-800/60 flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Active Real Estate Projects</span>
                  <span className="text-[10px] text-slate-400 font-medium">{projects.length} Total</span>
                </div>

                <div className="max-h-60 overflow-y-auto py-1">
                  {projects.map((proj) => (
                    <button
                      key={proj.id}
                      onClick={() => {
                        setActiveProject(proj);
                        setIsProjectDropdownOpen(false);
                      }}
                      className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800/60 transition ${
                        activeProject?.id === proj.id ? 'text-brand-600 dark:text-brand-400 font-bold bg-brand-50 dark:bg-brand-500/10' : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <div>
                        <p className="truncate font-semibold">{proj.name}</p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">{proj.location}</p>
                      </div>
                      {activeProject?.id === proj.id && <Check className="w-4 h-4 text-brand-600 dark:text-brand-400 shrink-0" />}
                    </button>
                  ))}
                </div>

                <div className="p-2 border-t border-slate-100 dark:border-slate-800/60">
                  <button
                    onClick={() => {
                      setIsProjectDropdownOpen(false);
                      if (onOpenCreateProject) onOpenCreateProject();
                    }}
                    className="w-full py-1.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add New Project
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Enterprise Actions, Theme Switcher & Profile Dropdown */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          
          {/* Light / Dark Mode Icon-Only Toggle Switcher */}
          <button
            onClick={toggleDarkMode}
            title={`Switch to ${darkMode ? 'Light' : 'Dark'} Mode`}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-200 dark:hover:bg-slate-800 text-amber-500 dark:text-amber-400 transition flex items-center justify-center shadow-xs shrink-0"
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
          </button>

          {onOpenSaaSPage && (
            <button
              onClick={onOpenSaaSPage}
              className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold transition"
            >
              <Globe className="w-3.5 h-3.5 text-sky-500" />
              <span>SaaS Website</span>
            </button>
          )}

          <button
            onClick={() => openPaymentModal('growth')}
            className="flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-[11px] sm:text-xs font-extrabold shadow-md shadow-blue-500/20 transition cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5 text-amber-300 fill-amber-300 animate-pulse shrink-0" />
            <span className="hidden sm:inline">Upgrade Plan</span>
            <span className="sm:hidden">Upgrade</span>
          </button>

          <button className="hidden sm:block relative p-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition">
            <Bell className="w-4 h-4" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-400 ring-2 ring-white dark:ring-slate-950" />
          </button>

          <div className="h-5 w-px bg-slate-200 dark:bg-slate-800 hidden sm:block" />

          {/* User Profile & Perspective Switcher Menu */}
          <div className="relative">
            <button
              onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
              className="flex items-center gap-1.5 sm:gap-2.5 p-1 sm:p-1.5 sm:pr-3 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition shadow-xs group"
            >
              <div className="w-7 h-7 rounded-xl bg-gradient-to-tr from-brand-600 to-indigo-600 flex items-center justify-center text-white text-xs font-bold shadow shrink-0">
                {activeTenant.name.charAt(0)}
              </div>
              <div className="text-left hidden md:block">
                <p className="text-xs font-bold text-slate-900 dark:text-slate-200 leading-tight group-hover:text-brand-600 dark:group-hover:text-white">{activeTenant.name}</p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">{getRoleLabel(activeRole)}</p>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-200 shrink-0" />
            </button>

            {isProfileMenuOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-2 z-50 animate-in fade-in zoom-in-95">
                <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800/60">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">{activeTenant.name}</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">Tenant ID: {activeTenant.id}</p>
                </div>

                <div className="py-2">
                  <span className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block mb-1">
                    Switch Workspace Perspective
                  </span>
                  
                  <button
                    onClick={() => { setActiveRole('builder_admin'); setIsProfileMenuOpen(false); }}
                    className={`w-full px-3 py-2 rounded-xl text-xs flex items-center gap-2 transition ${
                      activeRole === 'builder_admin' ? 'bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 font-bold' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <Briefcase className="w-4 h-4 text-brand-500" />
                    <span>Builder Admin Dashboard</span>
                  </button>

                  <button
                    onClick={() => { setActiveRole('sales_exec'); setIsProfileMenuOpen(false); }}
                    className={`w-full px-3 py-2 rounded-xl text-xs flex items-center gap-2 transition ${
                      activeRole === 'sales_exec' ? 'bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 font-bold' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <User className="w-4 h-4 text-amber-500" />
                    <span>Sales Executive Workspace</span>
                  </button>

                  <button
                    onClick={() => { setActiveRole('super_admin'); setIsProfileMenuOpen(false); }}
                    className={`w-full px-3 py-2 rounded-xl text-xs flex items-center gap-2 transition ${
                      activeRole === 'super_admin' ? 'bg-purple-50 dark:bg-purple-500/10 text-purple-600 dark:text-purple-400 font-bold' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <Shield className="w-4 h-4 text-purple-500" />
                    <span>Super Admin Control</span>
                  </button>

                  <button
                    onClick={() => { setActiveRole('buyer'); setIsProfileMenuOpen(false); }}
                    className={`w-full px-3 py-2 rounded-xl text-xs flex items-center gap-2 transition ${
                      activeRole === 'buyer' ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <Layers className="w-4 h-4 text-emerald-500" />
                    <span>Buyer Property Showcase</span>
                  </button>
                </div>

                {onOpenSaaSPage && (
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800/60">
                    <button
                      onClick={() => { setIsProfileMenuOpen(false); onOpenSaaSPage(); }}
                      className="w-full px-3 py-2 rounded-xl text-xs text-sky-600 dark:text-sky-400 font-semibold hover:bg-sky-50 dark:hover:bg-sky-500/10 flex items-center gap-2 transition"
                    >
                      <Globe className="w-4 h-4" />
                      <span>View Public SaaS Website</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Drawer (Slide-Out / Overlay Navigation Menu for Mobile Devices < lg) */}
      {isMobileDrawerOpen && (
        <div className="lg:hidden border-t border-slate-200 dark:border-slate-800/80 bg-white/95 dark:bg-slate-950/95 backdrop-blur-2xl py-4 px-3 space-y-4 max-h-[85vh] overflow-y-auto animate-in slide-in-from-top duration-200">
          
          {/* Quick Perspective Switching Bar */}
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400">Workspace Mode</span>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => { setActiveRole('builder_admin'); }}
                className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                  activeRole === 'builder_admin' ? 'bg-brand-600 text-white' : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                <Briefcase className="w-3.5 h-3.5" /> Builder
              </button>
              <button
                onClick={() => { setActiveRole('sales_exec'); }}
                className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                  activeRole === 'sales_exec' ? 'bg-amber-600 text-white' : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                <User className="w-3.5 h-3.5" /> Sales Exec
              </button>
              <button
                onClick={() => { setActiveRole('super_admin'); }}
                className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                  activeRole === 'super_admin' ? 'bg-purple-600 text-white' : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                <Shield className="w-3.5 h-3.5" /> Super Admin
              </button>
              <button
                onClick={() => { setActiveRole('buyer'); }}
                className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                  activeRole === 'buyer' ? 'bg-emerald-600 text-white' : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                <Layers className="w-3.5 h-3.5" /> Buyer Showcase
              </button>
            </div>
          </div>

          {/* Builder Sidebar Links (Mobile) */}
          {activeRole === 'builder_admin' && setActiveTab && (
            <div className="space-y-1">
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 px-2 block mb-1">
                Navigation Menu
              </span>
              {navLinks.map((link) => {
                const IconComp = link.icon;
                const isActive = activeTab === link.id;
                return (
                  <button
                    key={link.id}
                    onClick={() => {
                      setActiveTab(link.id);
                      setIsMobileDrawerOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                      isActive
                        ? 'bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 font-bold border border-brand-200 dark:border-brand-500/20'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900/60'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <IconComp className={`w-4 h-4 ${link.color}`} />
                      <span>{link.label}</span>
                    </div>
                    {link.badge && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-rose-600 dark:text-rose-400">
                        {link.badge}
                      </span>
                    )}
                    {link.count !== undefined && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20">
                        {link.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Extra Mobile Actions */}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-col gap-2">
            {onOpenCreateProject && (
              <button
                onClick={() => {
                  setIsMobileDrawerOpen(false);
                  onOpenCreateProject();
                }}
                className="w-full py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md"
              >
                <Plus className="w-4 h-4" /> Add New Real Estate Project
              </button>
            )}
            {onOpenSaaSPage && (
              <button
                onClick={() => {
                  setIsMobileDrawerOpen(false);
                  onOpenSaaSPage();
                }}
                className="w-full py-2 rounded-xl bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 font-semibold text-xs flex items-center justify-center gap-2"
              >
                <Globe className="w-4 h-4 text-sky-500" /> Go to SaaS Marketing Landing
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

