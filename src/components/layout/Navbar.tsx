import React, { useState } from 'react';
import { createPortal } from 'react-dom';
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
  Sliders,
  LogOut,
  Edit3,
  Trash2,
  TrendingUp
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useLanguage } from '../../context/LanguageContext';
import { UserRole, Project } from '../../types';
import { NotificationDrawer } from './NotificationDrawer';
import { OrganizationSettingsModal } from '../organization/OrganizationSettingsModal';

interface NavbarProps {
  onOpenSaaSPage?: () => void;
  onOpenCreateProject?: () => void;
  onEditProject?: (proj: Project) => void;
  onLogout?: () => void;
  activeTab?: string;
  setActiveTab?: (tab: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenSaaSPage,
  onOpenCreateProject,
  onEditProject,
  onLogout,
  activeTab,
  setActiveTab
}) => {
  const {
    activeRole,
    setActiveRole,
    activeProject,
    setActiveProject,
    projects,
    updateProject,
    deleteProject,
    addNotification,
    activeTenant,
    darkMode,
    toggleDarkMode,
    openPaymentModal,
    leads,
    salesExecutives,
    notificationCount,
    trialDaysRemaining,
    isTrialActive,
    isTrialExpired,
    isPaidSubscriber,
    canViewAdminDashboard
  } = useApp();

  const { currentLanguage, setLanguage, languages, t, activeLanguageObj, detectedCountry, isAutoDetected } = useLanguage();

  const [isProjectDropdownOpen, setIsProjectDropdownOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isLanguageMenuOpen, setIsLanguageMenuOpen] = useState(false);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const [isNotificationDrawerOpen, setIsNotificationDrawerOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [isOrgModalOpen, setIsOrgModalOpen] = useState(false);

  // Edit & Delete Project State
  const [projectToEdit, setProjectToEdit] = useState<any | null>(null);
  const [projectToDelete, setProjectToDelete] = useState<any | null>(null);
  const [editFormData, setEditFormData] = useState({
    name: '',
    tagline: '',
    location: '',
    city: '',
    pincode: '',
    reraId: '',
    status: 'Under Construction',
    minPriceLakhs: 85,
    maxPriceLakhs: 250,
    possessionDate: 'Dec 2028'
  });

  const handleOpenEditProject = (proj: any, e: React.MouseEvent) => {
    e.stopPropagation();
    setActiveProject(proj);
    if (onEditProject) {
      onEditProject(proj);
    } else if (setActiveTab) {
      setActiveTab('b_project_editor');
    }
    setIsProjectDropdownOpen(false);
  };

  const handleOpenDeleteProject = (proj: any, e: React.MouseEvent) => {
    e.stopPropagation();
    setProjectToDelete(proj);
    setIsProjectDropdownOpen(false);
  };

  const handleSaveProjectEdits = (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectToEdit || !editFormData.name) return;

    updateProject(projectToEdit.id, {
      name: editFormData.name.trim(),
      tagline: editFormData.tagline.trim(),
      location: editFormData.location.trim(),
      city: editFormData.city.trim(),
      pincode: editFormData.pincode.trim(),
      reraId: editFormData.reraId.trim(),
      status: editFormData.status as any,
      minPriceLakhs: Number(editFormData.minPriceLakhs),
      maxPriceLakhs: Number(editFormData.maxPriceLakhs),
      possessionDate: editFormData.possessionDate,
      priceRange: `₹${editFormData.minPriceLakhs}L - ₹${editFormData.maxPriceLakhs}L`
    });

    addNotification({
      title: '✏️ Project Updated',
      message: `Project "${editFormData.name}" details saved successfully.`,
      type: 'project_added'
    });

    setProjectToEdit(null);
  };

  const handleConfirmDeleteProject = () => {
    if (!projectToDelete) return;
    const deletedName = projectToDelete.name;
    deleteProject(projectToDelete.id);

    addNotification({
      title: '🗑️ Project Deleted',
      message: `Project "${deletedName}" was deleted.`,
      type: 'project_added'
    });

    setProjectToDelete(null);
  };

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
    ...(canViewAdminDashboard
      ? [{ id: 'b_admin_metrics', label: 'Admin Metrics Dashboard', icon: Shield, color: 'text-rose-500', badge: 'Admin' }]
      : []),
    { id: 'b_conversion', label: 'Lead → Quote & Buyer', icon: TrendingUp, color: 'text-amber-500' },
    { id: 'b_projects', label: 'Projects & Details', icon: Building2, color: 'text-sky-500' },
    { id: 'b_documents', label: 'Project Documents', icon: FolderOpen, color: 'text-emerald-500' },
    { id: 'b_inventory', label: 'Units & Pricing', icon: Home, color: 'text-indigo-500' },
    { id: 'b_leads', label: 'Qualified Leads', icon: UsersIcon, color: 'text-emerald-500', badge: hotLeadsCount > 0 ? `${hotLeadsCount} Hot` : undefined },
    { id: 'b_bookings', label: 'Site Visit Bookings', icon: CalendarCheck, color: 'text-amber-500' },
    { id: 'b_analytics', label: 'Demand Intelligence', icon: BarChart3, color: 'text-purple-500' },
    { id: 'b_whatsapp', label: 'WhatsApp Assistant', icon: MessageSquare, color: 'text-emerald-500', badge: '24/7' },
    { id: 'b_team', label: 'Sales Team & Roles', icon: UserCheck, color: 'text-brand-500', count: salesExecutives.length },
    { id: 'b_widget_settings', label: 'Widget Branding & Embed', icon: Sliders, color: 'text-emerald-500' }
  ];

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 dark:bg-black/95 backdrop-blur-xl border-b border-slate-200 dark:border-[#1F1F22] transition-colors">
      <div className="h-16 flex items-center min-w-0">

        {/* Left Branding (Exact w-64 / 256px width matching Sidebar right border at X=256px) */}
        <div className="w-64 shrink-0 h-16 px-3 sm:px-4 flex items-center justify-between border-r border-slate-200 dark:border-[#1F1F22]">

          {/* Mobile Drawer Hamburger Button (Visible on < lg) */}
          <button
            onClick={() => setIsMobileDrawerOpen(!isMobileDrawerOpen)}
            className="lg:hidden p-2 rounded-xl bg-slate-100 dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] text-slate-600 dark:text-neutral-300 hover:text-slate-900 dark:hover:text-white transition shrink-0"
            aria-label="Toggle navigation drawer"
          >
            {isMobileDrawerOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          {/* Active Tenant Organization Logo & Name */}
          <div
            onClick={() => {
              if (setActiveTab) setActiveTab('b_settings');
            }}
            title="Navigate to Organization & Team Management"
            className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-2xl bg-slate-100/80 dark:bg-[#0A0A0A] border border-slate-200/80 dark:border-[#1F1F22] hover:border-sky-400 dark:hover:border-[#00E5FF]/50 cursor-pointer shrink-0 group transition duration-200"
          >
            {activeTenant.logo ? (
              <img
                src={activeTenant.logo}
                alt={activeTenant.name}
                className="h-7 sm:h-8 max-w-[90px] object-contain rounded-xl border border-slate-200 dark:border-[#1F1F22] p-0.5 group-hover:scale-105 transition duration-200"
              />
            ) : (
              <div className="w-7 sm:w-8 h-7 sm:h-8 rounded-xl bg-sky-100 dark:bg-[#00E5FF]/15 border border-sky-200 dark:border-[#00E5FF]/40 flex items-center justify-center text-sky-700 dark:text-[#00E5FF] font-extrabold text-xs group-hover:scale-105 transition duration-200">
                {activeTenant.name ? activeTenant.name.charAt(0).toUpperCase() : 'B'}
              </div>
            )}
            <div className="hidden sm:block text-left pr-1">
              <span className="font-semibold text-xs tracking-tight text-slate-900 dark:text-white group-hover:text-sky-600 dark:group-hover:text-[#00E5FF] transition block leading-tight truncate max-w-[100px]">
                {activeTenant.name || 'Organization'}
              </span>
              <span className="text-[8px] font-bold text-sky-600 dark:text-[#00E5FF] uppercase tracking-widest block">
                COMMAND OS
              </span>
            </div>
          </div>
        </div>

        {/* Right Header Navigation Bar (Project Selector, Upgrade, Profile, Controls) */}
        <div className="flex-1 px-3 sm:px-4 lg:px-6 h-16 flex items-center justify-between gap-3 min-w-0">

          {/* Active Project Selector */}
          <div className="relative min-w-0">
            <button
              onClick={() => setIsProjectDropdownOpen(!isProjectDropdownOpen)}
              className="flex items-center gap-1.5 sm:gap-2.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] hover:border-sky-400 dark:hover:border-[#00E5FF]/50 text-xs font-semibold text-slate-800 dark:text-white transition max-w-[140px] sm:max-w-[200px]"
            >
              <div className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-[#32D74B] animate-pulse shrink-0" />
              <span className="truncate">{activeProject?.name || 'Select Project'}</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </button>

            {isProjectDropdownOpen && (
              <div className="absolute left-0 mt-2 w-64 rounded-[16px] bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] shadow-2xl py-2 z-50 animate-in fade-in zoom-in-95">
                <div className="px-3 py-1.5 border-b border-slate-200 dark:border-[#1F1F22] flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Active Real Estate Projects</span>
                  <span className="text-[10px] text-sky-600 dark:text-[#00E5FF] font-mono font-bold">{projects.length} Total</span>
                </div>

                <div className="max-h-64 overflow-y-auto py-1">
                  {projects.map((proj) => (
                    <div
                      key={proj.id}
                      onClick={() => {
                        setActiveProject(proj);
                        setIsProjectDropdownOpen(false);
                      }}
                      className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between hover:bg-slate-100 dark:hover:bg-[#141414] transition cursor-pointer group ${activeProject?.id === proj.id ? 'text-sky-700 dark:text-[#00E5FF] font-semibold bg-sky-50 dark:bg-[#00E5FF]/10' : 'text-slate-700 dark:text-white'
                        }`}
                    >
                      <div className="min-w-0 flex-1 pr-2">
                        <p className="truncate font-semibold">{proj.name}</p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{proj.location || proj.city || 'Bangalore'}</p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {activeProject?.id === proj.id && <Check className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400 shrink-0 mr-1" />}
                        <button
                          type="button"
                          onClick={(e) => handleOpenEditProject(proj, e)}
                          title="Modify / Edit Project Details"
                          className="p-1 rounded-md hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 hover:text-brand-500 transition opacity-80 group-hover:opacity-100"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {projects.length > 1 && (
                          <button
                            type="button"
                            onClick={(e) => handleOpenDeleteProject(proj, e)}
                            title="Delete Project"
                            className="p-1 rounded-md hover:bg-rose-100 dark:hover:bg-rose-500/20 text-slate-400 hover:text-rose-500 transition opacity-80 group-hover:opacity-100"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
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

          {/* 1-Month Free Trial / Active Plan Status Badge */}
          {isTrialActive ? (
            <button
              onClick={() => openPaymentModal('growth')}
              title="Click to upgrade workspace plan"
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-xs font-bold transition shadow-2xs group cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5 fill-amber-500 text-amber-500 group-hover:scale-110 transition" />
              <span>⚡ Free Trial: <strong className="font-extrabold">{trialDaysRemaining} Days Left</strong></span>
            </button>
          ) : isPaidSubscriber ? (
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-extrabold shadow-2xs">
              <Zap className="w-3.5 h-3.5 fill-emerald-500 text-emerald-500" />
              <span>Paid Growth Plan Active</span>
            </div>
          ) : null}

          {/* Dynamic Language Selector Dropdown */}
          <div className="relative">
            <button
              onClick={() => setIsLanguageMenuOpen(!isLanguageMenuOpen)}
              title={t('lbl_language', 'Select Language')}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 transition shadow-xs"
            >
              <img src={activeLanguageObj.flagUrl} alt={activeLanguageObj.name} className="w-4 h-3 object-cover rounded-2xs border border-slate-300 dark:border-slate-700 shrink-0" />
              <span className="hidden md:inline font-bold">{activeLanguageObj.code.toUpperCase()}</span>
              <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />
            </button>

            {isLanguageMenuOpen && (
              <div className="absolute right-0 mt-2 w-52 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl py-2 z-50 animate-in fade-in zoom-in-95 max-h-72 overflow-y-auto overscroll-contain" data-lenis-prevent data-lenis-prevent-touch>
                <div className="px-3 py-1.5 border-b border-slate-100 dark:border-slate-800/60 flex items-center justify-between">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    {t('lbl_language', 'Select Language')} (9)
                  </span>
                  {isAutoDetected && (
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20">
                      🌐 Auto-Detected
                    </span>
                  )}
                </div>
                {detectedCountry && (
                  <div className="px-3 py-1 bg-slate-50 dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800/60 text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <span>Region:</span>
                    <img src={detectedCountry.flagUrl} alt={detectedCountry.name} className="w-3.5 h-2.5 object-cover rounded-2xs border border-slate-300 dark:border-slate-700 shrink-0" />
                    <span className="font-bold text-slate-700 dark:text-slate-200">{detectedCountry.name}</span>
                  </div>
                )}
                {languages.map((lang) => (
                  <button
                    key={lang.code}
                    onClick={() => {
                      setLanguage(lang.code);
                      setIsLanguageMenuOpen(false);
                    }}
                    className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800/60 transition ${currentLanguage === lang.code ? 'text-brand-600 dark:text-brand-400 font-bold bg-brand-50 dark:bg-brand-500/10' : 'text-slate-700 dark:text-slate-300'
                      }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <img src={lang.flagUrl} alt={lang.name} className="w-4.5 h-3 object-cover rounded-2xs border border-slate-200 dark:border-slate-700 shadow-2xs shrink-0" />
                      <div>
                        <p className="font-semibold leading-tight">{lang.nativeName}</p>
                        <p className="text-[10px] text-slate-400">{lang.name}</p>
                      </div>
                    </div>
                    {currentLanguage === lang.code && <Check className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400 shrink-0" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Light / Dark Mode Icon-Only Toggle Switcher */}
          <button
            onClick={toggleDarkMode}
            title={`Switch to ${darkMode ? 'Light' : 'Dark'} Mode`}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-200 dark:hover:bg-slate-800 text-amber-500 dark:text-amber-400 transition flex items-center justify-center shadow-xs shrink-0"
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
          </button>

          {/* Notifications Drawer */}
          <div className="relative">
            <button
              onClick={() => setIsNotificationDrawerOpen(!isNotificationDrawerOpen)}
              title="Notifications"
              className="relative p-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {notificationCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-500 text-white text-[10px] font-extrabold flex items-center justify-center ring-2 ring-white dark:ring-slate-950 shadow-xs animate-bounce">
                  {notificationCount > 99 ? '99+' : notificationCount}
                </span>
              )}
            </button>

            <NotificationDrawer
              isOpen={isNotificationDrawerOpen}
              onClose={() => setIsNotificationDrawerOpen(false)}
              onNavigateTab={(tabId) => {
                if (setActiveTab) setActiveTab(tabId);
              }}
            />
          </div>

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
                    className={`w-full px-3 py-2 rounded-xl text-xs flex items-center gap-2 transition ${activeRole === 'builder_admin' ? 'bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 font-bold' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                      }`}
                  >
                    <Briefcase className="w-4 h-4 text-brand-500" />
                    <span>Builder Admin Dashboard</span>
                  </button>

                  <button
                    onClick={() => { setActiveRole('sales_exec'); setIsProfileMenuOpen(false); }}
                    className={`w-full px-3 py-2 rounded-xl text-xs flex items-center gap-2 transition ${activeRole === 'sales_exec' ? 'bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 font-bold' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                      }`}
                  >
                    <User className="w-4 h-4 text-amber-500" />
                    <span>Sales Executive Workspace</span>
                  </button>

                  <button
                    onClick={() => { setActiveRole('super_admin'); setIsProfileMenuOpen(false); }}
                    className={`w-full px-3 py-2 rounded-xl text-xs flex items-center gap-2 transition ${activeRole === 'super_admin' ? 'bg-purple-50 dark:bg-purple-500/10 text-purple-600 dark:text-purple-400 font-bold' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                      }`}
                  >
                    <Shield className="w-4 h-4 text-purple-500" />
                    <span>Super Admin Control</span>
                  </button>

                  <button
                    onClick={() => { setActiveRole('buyer'); setIsProfileMenuOpen(false); }}
                    className={`w-full px-3 py-2 rounded-xl text-xs flex items-center gap-2 transition ${activeRole === 'buyer' ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                      }`}
                  >
                    <Layers className="w-4 h-4 text-emerald-500" />
                    <span>Buyer Property Showcase</span>
                  </button>
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800/60 space-y-1">
                  <button
                    onClick={() => { setIsProfileMenuOpen(false); if (setActiveTab) setActiveTab('b_settings'); }}
                    className="w-full px-3 py-2 rounded-xl text-xs text-brand-600 dark:text-brand-400 font-bold hover:bg-brand-50 dark:hover:bg-brand-500/10 flex items-center gap-2 transition"
                  >
                    <Building2 className="w-4 h-4 text-brand-500" />
                    <span>Organization & Profile Settings</span>
                  </button>
                  {onLogout && (
                    <button
                      onClick={() => { setIsProfileMenuOpen(false); setShowLogoutConfirm(true); }}
                      className="w-full px-3 py-2 rounded-xl text-xs text-rose-600 dark:text-rose-400 font-bold hover:bg-rose-50 dark:hover:bg-rose-500/10 flex items-center gap-2 transition"
                    >
                      <LogOut className="w-4 h-4 text-rose-500" />
                      <span>Sign Out / Logout</span>
                    </button>
                  )}
                </div>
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
                className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${activeRole === 'builder_admin' ? 'bg-brand-600 text-white' : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
              >
                <Briefcase className="w-3.5 h-3.5" /> Builder
              </button>
              <button
                onClick={() => { setActiveRole('sales_exec'); }}
                className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${activeRole === 'sales_exec' ? 'bg-amber-600 text-white' : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
              >
                <User className="w-3.5 h-3.5" /> Sales Exec
              </button>
              <button
                onClick={() => { setActiveRole('super_admin'); }}
                className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${activeRole === 'super_admin' ? 'bg-purple-600 text-white' : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
              >
                <Shield className="w-3.5 h-3.5" /> Super Admin
              </button>
              <button
                onClick={() => { setActiveRole('buyer'); }}
                className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${activeRole === 'buyer' ? 'bg-emerald-600 text-white' : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300'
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
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition ${isActive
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
            {onLogout && (
              <button
                onClick={() => {
                  setIsMobileDrawerOpen(false);
                  setShowLogoutConfirm(true);
                }}
                className="w-full py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 font-bold text-xs flex items-center justify-center gap-2"
              >
                <LogOut className="w-4 h-4 text-rose-500" /> Sign Out / Logout
              </button>
            )}
          </div>
        </div>
      )}

      {/* Logout Confirmation Modal Overlay */}
      {showLogoutConfirm && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-sm w-full shadow-2xl space-y-5 text-center animate-in zoom-in-95 duration-200 relative">
            {/* Centered Icon Badge */}
            <div className="w-14 h-14 rounded-2xl bg-rose-500/10 text-rose-500 border border-rose-500/20 flex items-center justify-center mx-auto shadow-inner shadow-rose-500/10">
              <LogOut className="w-7 h-7 stroke-[2.5]" />
            </div>

            {/* Centered Header Text */}
            <div className="space-y-1">
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white tracking-tight">
                Confirm Sign Out
              </h3>
              <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                Are you sure you want to log out?
              </p>
            </div>

            {/* Centered Informational Box */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/60 dark:border-slate-800/60 text-center">
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Logging out will end your current active session and return you to the public SaaS website.
              </p>
            </div>

            {/* Centered Equal-Width Actions */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                onClick={() => setShowLogoutConfirm(false)}
                className="w-full py-2.5 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setShowLogoutConfirm(false);
                  if (onLogout) onLogout();
                }}
                className="w-full py-2.5 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 shadow-lg shadow-rose-600/30 transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Yes, Sign Out
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Delete Project Modal (Portaled to document.body for top z-index and dead-center alignment) */}
      {projectToDelete && createPortal(
        <div className="fixed inset-0 z-[9999] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 min-h-screen">
          <div className="relative z-[10000] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl animate-in zoom-in-95 space-y-4 my-auto">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center border border-rose-500/20">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">Delete Project?</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                Are you sure you want to delete <strong className="text-slate-900 dark:text-white">"{projectToDelete.name}"</strong>? This will permanently remove the project and its associated inventory units.
              </p>
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setProjectToDelete(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold transition"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDeleteProject}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition shadow-lg shadow-rose-500/25 flex items-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" /> Yes, Delete Project
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Edit Project Modal (Portaled to document.body for top z-index & smooth editing from Navbar) */}
      {projectToEdit && createPortal(
        <div className="fixed inset-0 z-[9999] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 min-h-screen overflow-y-auto">
          <div className="relative z-[10000] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl animate-in zoom-in-95 space-y-6 my-auto">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400 flex items-center justify-center border border-brand-500/20 shrink-0">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">Edit Project Details</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Modify specifications for "{projectToEdit.name}".</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setProjectToEdit(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProjectEdits} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-[11px] font-bold text-slate-400 uppercase">Project Name *</label>
                  <input
                    type="text"
                    value={editFormData.name}
                    onChange={e => setEditFormData({ ...editFormData, name: e.target.value })}
                    required
                    className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-400 uppercase">Tagline</label>
                  <input
                    type="text"
                    value={editFormData.tagline}
                    onChange={e => setEditFormData({ ...editFormData, tagline: e.target.value })}
                    className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-[11px] font-bold text-slate-400 uppercase">Location *</label>
                  <input
                    type="text"
                    value={editFormData.location}
                    onChange={e => setEditFormData({ ...editFormData, location: e.target.value })}
                    required
                    className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-400 uppercase">City *</label>
                  <input
                    type="text"
                    value={editFormData.city}
                    onChange={e => setEditFormData({ ...editFormData, city: e.target.value })}
                    required
                    className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-400 uppercase">Pincode</label>
                  <input
                    type="text"
                    value={editFormData.pincode}
                    onChange={e => setEditFormData({ ...editFormData, pincode: e.target.value })}
                    className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="text-[11px] font-bold text-slate-400 uppercase">RERA ID *</label>
                  <input
                    type="text"
                    value={editFormData.reraId}
                    onChange={e => setEditFormData({ ...editFormData, reraId: e.target.value })}
                    required
                    className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-400 uppercase">Status</label>
                  <select
                    value={editFormData.status}
                    onChange={e => setEditFormData({ ...editFormData, status: e.target.value })}
                    className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
                  >
                    <option value="Under Construction">Under Construction</option>
                    <option value="Ready to Move">Ready to Move</option>
                    <option value="Newly Launched">Newly Launched</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-400 uppercase">Min Price (₹ Lakhs)</label>
                  <input
                    type="number"
                    value={editFormData.minPriceLakhs}
                    onChange={e => setEditFormData({ ...editFormData, minPriceLakhs: Number(e.target.value) })}
                    className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-400 uppercase">Max Price (₹ Lakhs)</label>
                  <input
                    type="number"
                    value={editFormData.maxPriceLakhs}
                    onChange={e => setEditFormData({ ...editFormData, maxPriceLakhs: Number(e.target.value) })}
                    className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setProjectToEdit(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-extrabold transition shadow-lg shadow-brand-500/20 flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" /> Save Changes to Database
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Organization & User Profile Settings Modal */}
      <OrganizationSettingsModal
        isOpen={isOrgModalOpen}
        onClose={() => setIsOrgModalOpen(false)}
      />
    </header>
  );
};

