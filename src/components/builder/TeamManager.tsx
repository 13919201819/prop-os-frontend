import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Users,
  UserPlus,
  Search,
  Shield,
  Briefcase,
  TrendingUp,
  Edit,
  Trash2,
  CheckCircle2,
  Phone,
  Mail,
  Building2,
  ArrowLeft,
  ArrowRight,
  Check,
  Award,
  Layers,
  X,
  LayoutGrid,
  List,
  BarChart3,
  Upload,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { SalesExecutive, SalesExecutiveRole, UserRole } from '../../types';
import { apiService, resolveCdnAssetUrl } from '../../lib/api';
import { validateEmail, validatePhone, sanitizePhoneInput, blockNonPhoneKeyDown } from '../../lib/validators';
import { ActionFeedbackModal, ActionFeedbackData, dispatchCrudToast } from '../ui/ActionFeedbackModal';

const getInitials = (name?: string) => {
  const parts = String(name || 'SE').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SE';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const OPERATIONAL_ROLE_OPTIONS: {
  id: SalesExecutiveRole;
  label: string;
  desc: string;
  badgeHint: string;
}[] = [
  {
    id: 'Sales Manager',
    label: 'Sales Manager',
    desc: 'Full pipeline oversight, discount approvals & team target management',
    badgeHint: 'Lead Manager',
  },
  {
    id: 'Senior Executive',
    label: 'Senior Executive',
    desc: 'High-ticket closings, site visit lead & buyer contract negotiations',
    badgeHint: 'Closer',
  },
  {
    id: 'Junior Executive',
    label: 'Junior Executive',
    desc: 'Rapid response qualification, callbacks & site visit coordination',
    badgeHint: 'Field Exec',
  },
  {
    id: 'Lead Specialist',
    label: 'Lead Specialist',
    desc: 'Inbound AI & WhatsApp lead routing, nurturing & appointment setting',
    badgeHint: 'Qualification',
  },
];

const SYSTEM_PERMISSION_OPTIONS: {
  id: UserRole;
  label: string;
  desc: string;
}[] = [
  {
    id: 'sales_exec',
    label: 'Sales Executive',
    desc: 'Access assigned leads, site visit calendar, unit inventory & buyer follow-ups',
  },
  {
    id: 'builder_admin',
    label: 'Builder Admin',
    desc: 'Full workspace control including projects, pricing, team roles & AI settings',
  },
];

export const TeamManager: React.FC = () => {
  const {
    salesExecutives,
    addSalesExecutive,
    updateSalesExecutive,
    removeSalesExecutive,
    toggleExecDashboardAccess,
    projects,
    addNotification,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');

  // Inline Workspace View ('directory' vs 'form' matching Project Creation Layout)
  const [activeView, setActiveView] = useState<'directory' | 'form'>('directory');
  const [directoryViewMode, setDirectoryViewModeState] = useState<'cards' | 'structured'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('propsales_view_mode_team');
      if (saved === 'cards' || saved === 'structured') return saved;
    }
    return 'cards';
  });
  const setDirectoryViewMode = (mode: 'cards' | 'structured') => {
    setDirectoryViewModeState(mode);
    if (typeof window !== 'undefined') {
      localStorage.setItem('propsales_view_mode_team', mode);
    }
  };
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');
  const [editingExecId, setEditingExecId] = useState<string | null>(null);
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);
  const [savedBannerMsg, setSavedBannerMsg] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteFeedback, setDeleteFeedback] = useState<ActionFeedbackData | null>(null);
  const [execSuccessPopup, setExecSuccessPopup] = useState<{
    mode: 'create' | 'edit';
    name: string;
    email: string;
    role: SalesExecutiveRole;
    projectsCount: number;
  } | null>(null);

  // Destructive delete confirmation only
  const [deletingExec, setDeletingExec] = useState<SalesExecutive | null>(null);

  // Unified Executive Form State (used for Add, Edit, and Role Assignment)
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'Senior Executive' as SalesExecutiveRole,
    systemRole: 'sales_exec' as UserRole,
    status: 'Active' as 'Active' | 'On Leave' | 'Inactive',
    assignedProjects: [] as string[],
    avatar: '',
    badge: 'Sales Specialist',
    dealsClosed: 0,
    salesRevenue: '₹0.00 Cr',
    conversionRate: '0%',
    avgResponseTime: '2 mins',
  });

  const handleExecAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setFormError('Profile image must be under 5 MB.');
      return;
    }
    try {
      const res = editingExecId
        ? await apiService.uploadSalesExecPhoto(editingExecId, file)
        : await apiService.uploadImage(file, 'sales_exec', undefined, undefined);
      const url = res?.avatar_url || res?.cdn_url || res?.image_url;
      if (url) {
        setFormData(prev => ({ ...prev, avatar: resolveCdnAssetUrl(url) }));
      }
    } catch (err) {
      console.error('Avatar CDN upload failed:', err);
      setFormError('Failed to upload profile photo to database.');
    }
    e.target.value = '';
  };

  const openInlineCreate = (initialStep: 1 | 2 | 3 = 1) => {
    setFormMode('create');
    setEditingExecId(null);
    setWizardStep(initialStep);
    setFormError(null);
    setSavedBannerMsg(null);
    setFormData({
      name: '',
      email: '',
      phone: '',
      role: 'Senior Executive',
      systemRole: 'sales_exec',
      status: 'Active',
      assignedProjects: projects.length > 0 ? [projects[0].name] : [],
      avatar: '',
      badge: 'Sales Specialist',
      dealsClosed: 0,
      salesRevenue: '₹0.00 Cr',
      conversionRate: '0%',
      avgResponseTime: '2 mins',
    });
    setActiveView('form');
  };

  const openInlineEdit = (exec: SalesExecutive, initialStep: 1 | 2 | 3 = 1) => {
    setFormMode('edit');
    setEditingExecId(exec.id);
    setWizardStep(initialStep);
    setFormError(null);
    setSavedBannerMsg(null);
    setFormData({
      name: exec.name || '',
      email: exec.email || '',
      phone: sanitizePhoneInput(exec.phone || ''),
      role: exec.role || 'Senior Executive',
      systemRole: exec.systemRole || 'sales_exec',
      status: exec.status || 'Active',
      assignedProjects: Array.isArray(exec.assignedProjects) ? exec.assignedProjects : [],
      avatar: exec.avatar || '',
      badge: exec.badge || '',
      dealsClosed: exec.dealsClosed || 0,
      salesRevenue: exec.salesRevenue || '₹0.00 Cr',
      conversionRate: exec.conversionRate || '0%',
      avgResponseTime: exec.avgResponseTime || '2 mins',
    });
    setActiveView('form');
  };

  const toggleProjectAssignment = (projectName: string) => {
    setFormData(prev => ({
      ...prev,
      assignedProjects: prev.assignedProjects.includes(projectName)
        ? prev.assignedProjects.filter(p => p !== projectName)
        : [...prev.assignedProjects, projectName],
    }));
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (wizardStep === 1) {
      if (!formData.name.trim()) {
        setFormError('Full Name is required before continuing.');
        return;
      }
      const emailCheck = validateEmail(formData.email, { required: true, label: 'Email address' });
      if (!emailCheck.valid) {
        setFormError(emailCheck.error || 'Enter a valid email address.');
        return;
      }
      const phoneCheck = validatePhone(formData.phone, { required: true, label: 'Phone number' });
      if (!phoneCheck.valid) {
        setFormError(phoneCheck.error || 'Enter a valid phone number.');
        return;
      }
      setWizardStep(2);
      return;
    }

    if (wizardStep === 2) {
      setWizardStep(3);
      return;
    }

    const emailCheck = validateEmail(formData.email, { required: true, label: 'Email address' });
    const phoneCheck = validatePhone(formData.phone, { required: true, label: 'Phone number' });
    if (!formData.name.trim() || !emailCheck.valid || !phoneCheck.valid) {
      setWizardStep(1);
      setFormError(
        !formData.name.trim()
          ? 'Full Name is required.'
          : emailCheck.error || phoneCheck.error || 'Check email and phone number.'
      );
      return;
    }

    const cleanProjects =
      formData.assignedProjects.length > 0
        ? formData.assignedProjects
        : projects.length > 0
          ? [projects[0].name]
          : [];

    if (formMode === 'edit' && editingExecId) {
      updateSalesExecutive(editingExecId, {
        name: formData.name.trim(),
        email: emailCheck.normalized,
        phone: phoneCheck.normalized,
        role: formData.role,
        systemRole: formData.systemRole,
        status: formData.status,
        assignedProjects: cleanProjects,
        avatar: formData.avatar,
        badge: formData.badge.trim(),
        dealsClosed: Number(formData.dealsClosed) || 0,
        salesRevenue: formData.salesRevenue.trim() || '₹0.00 Cr',
        conversionRate: formData.conversionRate.trim() || '0%',
        avgResponseTime: formData.avgResponseTime.trim() || '2 mins',
      });
      addNotification({
        title: 'Sales Role Updated',
        message: `Updated ${formData.name.trim()} as ${formData.role}.`,
        type: 'inventory_added',
        linkPath: 'b_team',
      });
      setSavedBannerMsg(`Saved changes & assigned "${formData.role}" role for ${formData.name.trim()}.`);
      setExecSuccessPopup({
        mode: 'edit',
        name: formData.name.trim(),
        email: emailCheck.normalized,
        role: formData.role,
        projectsCount: cleanProjects.length,
      });
      setActiveView('directory');
    } else {
      addSalesExecutive({
        name: formData.name.trim(),
        email: emailCheck.normalized,
        phone: phoneCheck.normalized,
        role: formData.role,
        systemRole: formData.systemRole,
        status: formData.status,
        assignedProjects: cleanProjects,
        badge: formData.badge.trim() || 'Sales Specialist',
        dealsClosed: 0,
        salesRevenue: '₹0.00 Cr',
        conversionRate: '0%',
        avgResponseTime: '2 mins',
        avatar: formData.avatar,
      });
      addNotification({
        title: 'Sales Executive Added',
        message: `Added ${formData.name.trim()} as ${formData.role}.`,
        type: 'inventory_added',
        linkPath: 'b_team',
      });
      setSavedBannerMsg(`Added ${formData.name.trim()} with operational role "${formData.role}".`);
      setExecSuccessPopup({
        mode: 'create',
        name: formData.name.trim(),
        email: emailCheck.normalized,
        role: formData.role,
        projectsCount: cleanProjects.length,
      });
      setActiveView('directory');
    }
  };

  const handleConfirmDelete = () => {
    if (deletingExec) {
      const removed = deletingExec;
      removeSalesExecutive(removed.id);
      setDeletingExec(null);
      setDeleteFeedback({
        actionType: 'deleted',
        title: 'Sales Team Member Removed!',
        subtitle: `${removed.name} has been removed from your active sales roster.`,
        details: [
          { label: 'Member Name', value: removed.name },
          { label: 'Operational Role', value: removed.role },
          { label: 'Email', value: removed.email },
        ],
      });
    }
  };

  const filteredExecutives = salesExecutives.filter(exec => {
    const matchesSearch =
      exec.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      exec.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      exec.phone.includes(searchQuery) ||
      exec.assignedProjects.some(p => p.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesRole = roleFilter === 'All' || exec.role === roleFilter;
    const matchesStatus = statusFilter === 'All' || exec.status === statusFilter;

    return matchesSearch && matchesRole && matchesStatus;
  });

  const totalExecs = salesExecutives.length;
  const activeCount = salesExecutives.filter(e => e.status === 'Active').length;
  const totalDeals = salesExecutives.reduce((acc, curr) => acc + (curr.dealsClosed || 0), 0);
  const totalRevenueCr = salesExecutives
    .reduce((acc, curr) => {
      const num = parseFloat(curr.salesRevenue?.replace(/[^0-9.]/g, '') || '0');
      return acc + num;
    }, 0)
    .toFixed(2);

  // ============================================================================
  // INLINE PROJECT-STYLE CREATION & ROLE ASSIGNMENT WORKSPACE (NO POP-UP)
  // ============================================================================
  if (activeView === 'form') {
    return (
      <div className="p-4 sm:p-6 w-full space-y-6 bg-slate-50 dark:bg-black text-slate-900 dark:text-white animate-in fade-in duration-200">
        {/* Top Header Card matching Project Creation Layout */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] rounded-[16px] p-5 shadow-sm">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl flex items-center justify-center border bg-sky-50 dark:bg-[#00E5FF]/10 border-sky-200 dark:border-[#00E5FF]/30 text-sky-600 dark:text-[#00E5FF]">
              {formMode === 'edit' ? <Shield className="w-5 h-5" /> : <UserPlus className="w-5 h-5" />}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-[22px] font-semibold text-slate-900 dark:text-white">
                  {formMode === 'edit'
                    ? `Role & Profile Settings: ${formData.name || 'Executive'}`
                    : 'Add Sales Executive & Assign Role'}
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-sky-50 dark:bg-[#00E5FF]/10 text-sky-700 dark:text-[#00E5FF] border border-sky-200 dark:border-[#00E5FF]/30">
                  {formData.role}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                Configure executive profile, assign operational &amp; system role permissions, and map active projects.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {salesExecutives.length > 0 && (
              <select
                value={editingExecId || ''}
                onChange={e => {
                  const found = salesExecutives.find(x => x.id === e.target.value);
                  if (found) openInlineEdit(found, wizardStep);
                }}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs font-semibold text-slate-700 dark:text-white"
              >
                <option value="" disabled>
                  Select Existing Member...
                </option>
                {salesExecutives.map(ex => (
                  <option key={ex.id} value={ex.id}>
                    {ex.name} ({ex.role})
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() => setActiveView('directory')}
              className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-black hover:bg-slate-200 dark:hover:bg-[#141414] border border-slate-200 dark:border-[#1F1F22] text-slate-700 dark:text-white text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 text-sky-600 dark:text-[#00E5FF]" /> Back to Team
            </button>
          </div>
        </div>

        {/* 3-Step Journey Progress Bar matching Project Creation Layout */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { stepNum: 1 as const, label: '1. Executive Identity', sub: 'Name, Contact, Avatar, Status' },
            { stepNum: 2 as const, label: '2. Operational Role & Access', sub: 'Role Tier & System Permission' },
            { stepNum: 3 as const, label: '3. Assigned Projects & Goals', sub: 'Projects, Badge & Metrics' },
          ].map(s => (
            <button
              key={s.stepNum}
              type="button"
              onClick={() => {
                setFormError(null);
                setWizardStep(s.stepNum);
              }}
              className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                wizardStep === s.stepNum
                  ? 'bg-sky-50 dark:bg-[#0A0A0A] border-sky-400 dark:border-[#00E5FF] text-slate-900 dark:text-white'
                  : 'bg-white dark:bg-[#050505] border-slate-200 dark:border-[#1F1F22] text-slate-500 dark:text-neutral-400 hover:border-slate-300 dark:hover:border-neutral-700'
              }`}
            >
              <span
                className={`text-xs font-bold block ${
                  wizardStep === s.stepNum ? 'text-sky-600 dark:text-[#00E5FF]' : ''
                }`}
              >
                {s.label}
              </span>
              <span className="text-[11px] opacity-80 block mt-0.5">{s.sub}</span>
            </button>
          ))}
        </div>

        {/* Main Inline Form Card */}
        <form
          onSubmit={handleFormSubmit}
          className="bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] rounded-[16px] p-5 sm:p-6 shadow-sm space-y-6"
        >
          {formError && (
            <div className="p-3.5 rounded-r-xl bg-rose-50 dark:bg-[#1A0808] text-rose-700 dark:text-[#FF453A] border-l-4 border-rose-600 dark:border-[#FF453A] text-xs font-semibold">
              {formError}
            </div>
          )}

          {wizardStep === 1 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <Users className="w-4 h-4 text-sky-600 dark:text-[#00E5FF]" />
                  Executive Identity &amp; Contact Information
                </h3>
                <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                  Enter team member contact details and availability status.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-neutral-300 uppercase">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Vikramaditya Sen"
                    value={formData.name}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                    className="w-full mt-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs font-semibold text-slate-900 dark:text-white focus:border-sky-500 dark:focus:border-[#00E5FF] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-neutral-300 uppercase">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="vikram@company.com"
                    value={formData.email}
                    onChange={e => {
                      setFormError(null);
                      setFormData({ ...formData, email: e.target.value });
                    }}
                    className="w-full mt-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs font-semibold text-slate-900 dark:text-white focus:border-sky-500 dark:focus:border-[#00E5FF] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-neutral-300 uppercase">
                    Phone Number * (10 Digits)
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    placeholder="9876543210"
                    value={formData.phone}
                    onKeyDown={blockNonPhoneKeyDown}
                    onChange={e => {
                      setFormError(null);
                      setFormData({ ...formData, phone: sanitizePhoneInput(e.target.value) });
                    }}
                    className="w-full mt-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs font-mono text-slate-900 dark:text-white focus:border-sky-500 dark:focus:border-[#00E5FF] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-neutral-300 uppercase">
                    Availability Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={e => setFormData({ ...formData, status: e.target.value as any })}
                    className="w-full mt-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs font-semibold text-slate-900 dark:text-white focus:outline-none"
                  >
                    <option value="Active">Active</option>
                    <option value="On Leave">On Leave</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-[#1F1F22]">
                <label className="text-xs font-semibold text-slate-700 dark:text-neutral-300 uppercase block">
                  Profile Photo (User Upload — Stored in DB &amp; CDN)
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  {formData.avatar ? (
                    <img
                      src={resolveCdnAssetUrl(formData.avatar)}
                      alt={formData.name || 'Executive Avatar'}
                      className="w-12 h-12 rounded-xl object-cover border border-slate-200 dark:border-[#1F1F22] shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-600 dark:text-[#00E5FF] flex items-center justify-center font-black text-sm shrink-0">
                      {getInitials(formData.name)}
                    </div>
                  )}
                  <label className="px-3.5 py-2.5 rounded-xl bg-sky-600 dark:bg-[#00E5FF] text-white dark:text-black text-xs font-bold flex items-center gap-1.5 cursor-pointer hover:opacity-90">
                    <Upload className="w-3.5 h-3.5" /> Upload Photo
                    <input type="file" accept="image/*" onChange={handleExecAvatarUpload} className="hidden" />
                  </label>
                  {formData.avatar && (
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, avatar: '' })}
                      className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] text-xs font-semibold text-slate-500 hover:text-rose-500 cursor-pointer"
                    >
                      Clear Photo
                    </button>
                  )}
                  <input
                    type="url"
                    placeholder="Or paste custom uploaded image URL..."
                    value={formData.avatar}
                    onChange={e => setFormData({ ...formData, avatar: e.target.value })}
                    className="flex-1 min-w-[220px] px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs text-slate-900 dark:text-white focus:border-sky-500 dark:focus:border-[#00E5FF] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {wizardStep === 2 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <Shield className="w-4 h-4 text-sky-600 dark:text-[#00E5FF]" />
                  Assign Operational Sales Role
                </h3>
                <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                  Choose the team member&apos;s operational tier for lead routing and pipeline ownership.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-3">
                  {OPERATIONAL_ROLE_OPTIONS.map(opt => {
                    const active = formData.role === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setFormData({ ...formData, role: opt.id })}
                        className={`p-4 rounded-xl border text-left transition cursor-pointer space-y-1.5 ${
                          active
                            ? 'bg-sky-50 dark:bg-[#00E5FF]/10 border-sky-500 dark:border-[#00E5FF] text-slate-900 dark:text-white'
                            : 'bg-slate-50 dark:bg-[#050505] border-slate-200 dark:border-[#1F1F22] text-slate-600 dark:text-neutral-400 hover:border-slate-300 dark:hover:border-neutral-700'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <Shield
                            className={`w-4 h-4 ${active ? 'text-sky-600 dark:text-[#00E5FF]' : 'text-slate-400'}`}
                          />
                          {active && <CheckCircle2 className="w-4 h-4 text-sky-600 dark:text-[#00E5FF]" />}
                        </div>
                        <span className="text-xs font-bold block">{opt.label}</span>
                        <span className="text-[11px] opacity-80 block leading-snug">{opt.desc}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-[#1F1F22]">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-1">
                  Workspace System Permission
                </h3>
                <p className="text-xs text-slate-500 dark:text-neutral-400 mb-3">
                  Control what workspace sections and settings this executive can access.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {SYSTEM_PERMISSION_OPTIONS.map(perm => {
                    const active = formData.systemRole === perm.id;
                    return (
                      <button
                        key={perm.id}
                        type="button"
                        onClick={() => setFormData({ ...formData, systemRole: perm.id })}
                        className={`p-4 rounded-xl border text-left transition cursor-pointer space-y-1 ${
                          active
                            ? 'bg-emerald-50 dark:bg-[#32D74B]/10 border-emerald-500 dark:border-[#32D74B] text-slate-900 dark:text-white'
                            : 'bg-slate-50 dark:bg-[#050505] border-slate-200 dark:border-[#1F1F22] text-slate-600 dark:text-neutral-400 hover:border-slate-300 dark:hover:border-neutral-700'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold">{perm.label}</span>
                          {active && <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-[#32D74B]" />}
                        </div>
                        <p className="text-[11px] opacity-80">{perm.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {wizardStep === 3 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-sky-600 dark:text-[#00E5FF]" />
                  Assign Projects
                </h3>
                <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                  Select one or more projects managed by <strong>{formData.name || 'this executive'}</strong>.
                </p>

                {projects.length === 0 ? (
                  <div className="mt-3 p-4 rounded-xl bg-slate-50 dark:bg-[#050505] border border-slate-200 dark:border-[#1F1F22] text-xs text-slate-500 dark:text-neutral-400">
                    No projects created yet. Create a project first or save now to assign later.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-3">
                    {projects.map(proj => {
                      const assigned = formData.assignedProjects.includes(proj.name);
                      return (
                        <button
                          key={proj.id}
                          type="button"
                          onClick={() => toggleProjectAssignment(proj.name)}
                          className={`p-3.5 rounded-xl border text-left transition cursor-pointer flex items-center justify-between gap-2 ${
                            assigned
                              ? 'bg-sky-50 dark:bg-[#00E5FF]/10 border-sky-500 dark:border-[#00E5FF] text-slate-900 dark:text-white'
                              : 'bg-slate-50 dark:bg-[#050505] border-slate-200 dark:border-[#1F1F22] text-slate-600 dark:text-neutral-400'
                          }`}
                        >
                          <div className="min-w-0">
                            <span className="text-xs font-bold block truncate">{proj.name}</span>
                            <span className="text-[10px] opacity-80 block">
                              {proj.propertyType || 'Project'} • {proj.city}
                            </span>
                          </div>
                          <span
                            className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border ${
                              assigned
                                ? 'bg-sky-600 dark:bg-[#00E5FF] border-transparent text-white dark:text-black'
                                : 'border-slate-300 dark:border-[#1F1F22]'
                            }`}
                          >
                            {assigned && <Check className="w-3.5 h-3.5" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 pt-4 border-t border-slate-200 dark:border-[#1F1F22]">
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-neutral-300 uppercase flex items-center gap-1">
                    <Award className="w-3.5 h-3.5 text-amber-500" /> Badge Title
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Top Closer"
                    value={formData.badge}
                    onChange={e => setFormData({ ...formData, badge: e.target.value })}
                    className="w-full mt-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs text-slate-900 dark:text-white"
                  />
                </div>

                {formMode === 'edit' && (
                  <>
                    <div>
                      <label className="text-xs font-semibold text-slate-700 dark:text-neutral-300 uppercase">
                        Deals Closed
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={formData.dealsClosed}
                        onChange={e => setFormData({ ...formData, dealsClosed: parseInt(e.target.value) || 0 })}
                        className="w-full mt-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs font-mono font-bold text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-700 dark:text-neutral-300 uppercase">
                        Sales Revenue
                      </label>
                      <input
                        type="text"
                        value={formData.salesRevenue}
                        onChange={e => setFormData({ ...formData, salesRevenue: e.target.value })}
                        className="w-full mt-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs font-mono font-bold text-emerald-600 dark:text-[#32D74B]"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-700 dark:text-neutral-300 uppercase">
                        Conversion Rate
                      </label>
                      <input
                        type="text"
                        value={formData.conversionRate}
                        onChange={e => setFormData({ ...formData, conversionRate: e.target.value })}
                        className="w-full mt-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs font-mono font-bold text-sky-600 dark:text-[#00E5FF]"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-700 dark:text-neutral-300 uppercase">
                        Avg Response Time
                      </label>
                      <input
                        type="text"
                        value={formData.avgResponseTime}
                        onChange={e => setFormData({ ...formData, avgResponseTime: e.target.value })}
                        className="w-full mt-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs text-slate-900 dark:text-white"
                      />
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Footer Navigation Controls matching Project Creation Layout */}
          <div className="pt-4 border-t border-slate-200 dark:border-[#1F1F22] flex items-center justify-between gap-3">
            <div>
              {wizardStep > 1 ? (
                <button
                  type="button"
                  onClick={() => setWizardStep(s => (s - 1) as 1 | 2 | 3)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-[#1F1F22] text-slate-700 dark:text-white text-xs font-semibold hover:bg-slate-100 dark:hover:bg-[#141414] transition flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Previous
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveView('directory')}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-[#1F1F22] text-slate-600 dark:text-neutral-400 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-[#141414] transition cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>

            <div className="flex items-center gap-3">
              {wizardStep < 3 ? (
                <>
                  {formMode === 'edit' && (
                    <button
                      type="button"
                      onClick={() => {
                        setWizardStep(3);
                      }}
                      className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] text-xs font-semibold text-slate-600 dark:text-neutral-300 flex items-center gap-1.5 cursor-pointer"
                    >
                      <Layers className="w-3.5 h-3.5" /> Review &amp; Save
                    </button>
                  )}
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl bg-sky-600 dark:bg-[#00E5FF] text-white dark:text-black text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Next Step</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </>
              ) : (
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 dark:bg-[#32D74B] text-white dark:text-black text-xs font-bold flex items-center gap-2 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>{formMode === 'edit' ? 'Save Role & Changes' : 'Save & Add Executive'}</span>
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    );
  }

  // ============================================================================
  // DIRECTORY VIEW
  // ============================================================================
  return (
    <div className="p-4 sm:p-6 space-y-6 w-full bg-slate-50 dark:bg-black text-slate-900 dark:text-white animate-in fade-in duration-200">
      {/* Top Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] p-5 sm:p-6 rounded-[16px] shadow-sm">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl flex items-center justify-center border bg-sky-50 dark:bg-[#00E5FF]/10 border-sky-200 dark:border-[#00E5FF]/30 text-sky-600 dark:text-[#00E5FF]">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-sky-50 dark:bg-[#00E5FF]/10 text-sky-700 dark:text-[#00E5FF] border border-sky-200 dark:border-[#00E5FF]/30">
                Builder Team Hub
              </span>
              <span className="text-xs text-slate-500 dark:text-neutral-400">• Multi-Tenant Access</span>
            </div>
            <h1 className="text-[22px] font-semibold text-slate-900 dark:text-white tracking-tight mt-0.5">
              Sales Executives &amp; Roles Manager
            </h1>
            <p className="text-xs text-slate-500 dark:text-neutral-400">
              Add team members, assign operational roles, manage permissions, and track sales performance.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-black border border-slate-200 dark:border-[#1F1F22]">
            <button
              type="button"
              onClick={() => setDirectoryViewMode('cards')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                directoryViewMode === 'cards'
                  ? 'bg-white dark:bg-[#141414] text-sky-600 dark:text-[#00E5FF] shadow-sm border border-slate-200 dark:border-[#2C2C2E]'
                  : 'text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" /> Cards
            </button>
            <button
              type="button"
              onClick={() => setDirectoryViewMode('structured')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                directoryViewMode === 'structured'
                  ? 'bg-white dark:bg-[#141414] text-sky-600 dark:text-[#00E5FF] shadow-sm border border-slate-200 dark:border-[#2C2C2E]'
                  : 'text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <List className="w-3.5 h-3.5" /> Structured
            </button>
          </div>

          <button
            type="button"
            onClick={() => openInlineCreate(1)}
            className="px-4 py-2.5 bg-sky-600 dark:bg-[#00E5FF] hover:opacity-90 text-white dark:text-black font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition cursor-pointer shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add Executive &amp; Assign Role</span>
          </button>
        </div>
      </div>

      {savedBannerMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 dark:bg-[#05180B] border border-emerald-200 dark:border-[#32D74B]/40 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-emerald-700 dark:text-[#32D74B] font-semibold">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{savedBannerMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setSavedBannerMsg(null)}
            className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Metric Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#0A0A0A] p-5 rounded-[16px] border border-slate-200 dark:border-[#1F1F22] shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
              Total Team Members
            </p>
            <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1 watt-mono">{totalExecs}</h3>
            <p className="text-[11px] text-emerald-600 dark:text-[#32D74B] font-semibold mt-1 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> {activeCount} Active Now
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-sky-50 dark:bg-[#00E5FF]/10 border border-sky-200 dark:border-[#00E5FF]/20 flex items-center justify-center text-sky-600 dark:text-[#00E5FF]">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-[#0A0A0A] p-5 rounded-[16px] border border-slate-200 dark:border-[#1F1F22] shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
              Deals Closed
            </p>
            <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1 watt-mono">
              {totalDeals} Units
            </h3>
            <p className="text-[11px] text-sky-600 dark:text-[#00E5FF] font-semibold mt-1">Across active projects</p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-[#32D74B]/10 border border-emerald-200 dark:border-[#32D74B]/20 flex items-center justify-center text-emerald-600 dark:text-[#32D74B]">
            <Briefcase className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-[#0A0A0A] p-5 rounded-[16px] border border-slate-200 dark:border-[#1F1F22] shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
              Sales Revenue
            </p>
            <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1 watt-mono">
              ₹{totalRevenueCr} Cr
            </h3>
            <p className="text-[11px] text-purple-600 dark:text-purple-400 font-semibold mt-1">Total revenue driven</p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-purple-50 dark:bg-purple-500/10 border border-purple-200 dark:border-purple-500/20 flex items-center justify-center text-purple-600 dark:text-purple-400">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-[#0A0A0A] p-5 rounded-[16px] border border-slate-200 dark:border-[#1F1F22] shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
              Role Structure
            </p>
            <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1 watt-mono">4 Tiers</h3>
            <p className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold mt-1">Manager to Specialist</p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 flex items-center justify-center text-amber-600 dark:text-amber-400">
            <Shield className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter and Search Controls */}
      <div className="bg-white dark:bg-[#0A0A0A] p-4 rounded-[16px] border border-slate-200 dark:border-[#1F1F22] shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name, email, phone or project..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22] rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-sky-500 dark:focus:border-[#00E5FF] transition"
          />
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-500 dark:text-neutral-400 font-medium">Role:</span>
            <select
              value={roleFilter}
              onChange={e => setRoleFilter(e.target.value)}
              className="bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22] rounded-xl px-3 py-1.5 text-xs text-slate-900 dark:text-white font-medium focus:outline-none"
            >
              <option value="All">All Roles</option>
              <option value="Sales Manager">Sales Manager</option>
              <option value="Senior Executive">Senior Executive</option>
              <option value="Junior Executive">Junior Executive</option>
              <option value="Lead Specialist">Lead Specialist</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-500 dark:text-neutral-400 font-medium">Status:</span>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22] rounded-xl px-3 py-1.5 text-xs text-slate-900 dark:text-white font-medium focus:outline-none"
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="On Leave">On Leave</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        </div>
      </div>

      {/* Sales Executives Directory: Cards Grid or Structured Table */}
      {directoryViewMode === 'cards' ? (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredExecutives.map(exec => (
          <div
            key={exec.id}
            className="bg-white dark:bg-[#0A0A0A] rounded-[16px] border border-slate-200 dark:border-[#1F1F22] hover:border-sky-400 dark:hover:border-[#00E5FF]/50 p-5 shadow-sm transition duration-200 flex flex-col justify-between space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {exec.avatar ? (
                  <img
                    src={resolveCdnAssetUrl(exec.avatar)}
                    alt={exec.name}
                    className="w-12 h-12 rounded-2xl object-cover border border-slate-200 dark:border-[#1F1F22] shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-2xl bg-sky-500/15 border border-sky-500/30 text-sky-600 dark:text-[#00E5FF] flex items-center justify-center font-black text-sm shrink-0">
                    {getInitials(exec.name)}
                  </div>
                )}
                <div className="min-w-0">
                  <h4 className="font-bold text-slate-900 dark:text-white text-sm truncate flex items-center gap-1.5">
                    {exec.name}
                    {exec.badge && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/20 shrink-0">
                        {exec.badge}
                      </span>
                    )}
                  </h4>

                  <div className="flex items-center gap-2 mt-1">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                        exec.role === 'Sales Manager'
                          ? 'bg-purple-50 text-purple-700 dark:bg-purple-500/10 dark:text-purple-300 border border-purple-200 dark:border-purple-500/20'
                          : exec.role === 'Senior Executive'
                            ? 'bg-sky-50 text-sky-700 dark:bg-[#00E5FF]/10 dark:text-[#00E5FF] border border-sky-200 dark:border-[#00E5FF]/20'
                            : exec.role === 'Lead Specialist'
                              ? 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300 border border-amber-200 dark:border-amber-500/20'
                              : 'bg-slate-100 text-slate-700 dark:bg-[#141414] dark:text-neutral-300'
                      }`}
                    >
                      {exec.role}
                    </span>

                    <span
                      className={`w-2 h-2 rounded-full ${
                        exec.status === 'Active'
                          ? 'bg-emerald-500'
                          : exec.status === 'On Leave'
                            ? 'bg-amber-500'
                            : 'bg-slate-400'
                      }`}
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => openInlineEdit(exec, 2)}
                  title="Assign Role & Permissions"
                  className="p-1.5 text-slate-400 hover:text-sky-500 dark:hover:text-[#00E5FF] hover:bg-slate-100 dark:hover:bg-[#141414] rounded-lg transition cursor-pointer"
                >
                  <Shield className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => openInlineEdit(exec, 1)}
                  title="Edit Member Details"
                  className="p-1.5 text-slate-400 hover:text-sky-500 dark:hover:text-[#00E5FF] hover:bg-slate-100 dark:hover:bg-[#141414] rounded-lg transition cursor-pointer"
                >
                  <Edit className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setDeletingExec(exec)}
                  title="Remove Sales Executive"
                  className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-[#1A0808] rounded-lg transition cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="space-y-1.5 text-xs text-slate-600 dark:text-neutral-400 pt-2 border-t border-slate-100 dark:border-[#1F1F22]">
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">{exec.email}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{exec.phone}</span>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <div className="flex flex-wrap gap-1">
                  {exec.assignedProjects.map((p, idx) => (
                    <span
                      key={idx}
                      className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-black border border-slate-200 dark:border-[#1F1F22] text-[10px] text-slate-700 dark:text-neutral-300 font-medium"
                    >
                      {p}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 dark:border-[#1F1F22] text-center bg-slate-50 dark:bg-black p-2.5 rounded-xl">
              <div>
                <span className="text-[10px] text-slate-400 font-semibold block uppercase">Deals</span>
                <span className="text-xs font-extrabold text-slate-900 dark:text-white watt-mono">
                  {exec.dealsClosed}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 font-semibold block uppercase">Revenue</span>
                <span className="text-xs font-extrabold text-emerald-600 dark:text-[#32D74B] watt-mono">
                  {exec.salesRevenue}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 font-semibold block uppercase">Conv. Rate</span>
                <span className="text-xs font-extrabold text-sky-600 dark:text-[#00E5FF] watt-mono">
                  {exec.conversionRate}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-[#1F1F22]">
              <button
                type="button"
                onClick={() => openInlineEdit(exec, 2)}
                className="flex-1 py-2.5 px-3 rounded-xl bg-sky-600 dark:bg-[#00E5FF] hover:opacity-90 text-white dark:text-black text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Shield className="w-3.5 h-3.5" /> Assign Role
              </button>
              <button
                type="button"
                onClick={() => toggleExecDashboardAccess(exec.id, !exec.canViewAdminDashboard)}
                title="Allow or revoke Builder Admin Metrics Dashboard visibility for this executive"
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                  exec.canViewAdminDashboard || exec.systemRole === 'builder_admin'
                    ? 'bg-emerald-50 dark:bg-[#32D74B]/10 border-emerald-300 dark:border-[#32D74B]/40 text-emerald-700 dark:text-[#32D74B]'
                    : 'bg-slate-50 dark:bg-black border-slate-200 dark:border-[#1F1F22] text-slate-600 dark:text-neutral-400 hover:border-sky-400'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                {exec.systemRole === 'builder_admin'
                  ? 'Full Metrics'
                  : exec.canViewAdminDashboard
                    ? 'Metrics: Allowed'
                    : 'Allow Metrics'}
              </button>
              <button
                type="button"
                onClick={() => openInlineEdit(exec, 1)}
                title="Edit Member Details"
                className="p-2.5 rounded-xl bg-slate-100 dark:bg-black border border-slate-200 dark:border-[#1F1F22] hover:border-sky-500 dark:hover:border-[#00E5FF] text-slate-700 dark:text-neutral-200 cursor-pointer"
              >
                <Edit className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setDeletingExec(exec)}
                title="Remove Sales Executive"
                className="p-2.5 rounded-xl bg-rose-50 dark:bg-[#1A0808] border border-rose-200 dark:border-rose-500/30 hover:bg-rose-100 dark:hover:bg-rose-950/60 text-rose-600 dark:text-[#FF453A] cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}

        {filteredExecutives.length === 0 && (
          <div className="col-span-full p-12 text-center bg-white dark:bg-[#0A0A0A] rounded-[16px] border border-slate-200 dark:border-[#1F1F22] space-y-3">
            <Users className="w-10 h-10 text-slate-400 mx-auto" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">No Sales Executives Found</h3>
            <p className="text-xs text-slate-500 dark:text-neutral-400">
              No team members matched your filters, or add a new executive and assign their role.
            </p>
            <button
              type="button"
              onClick={() => openInlineCreate(1)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-600 dark:bg-[#00E5FF] text-white dark:text-black text-xs font-bold cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              Add Executive &amp; Assign Role
            </button>
          </div>
        )}
      </div>
      ) : (
        <div className="bg-white dark:bg-[#0A0A0A] rounded-[16px] border border-slate-200 dark:border-[#1F1F22] shadow-sm overflow-x-auto p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Structured Sales Executives &amp; Role Assignments ({filteredExecutives.length})
            </h2>
            <span className="text-xs text-slate-400">Manage roles, projects, and targets in table layout</span>
          </div>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#1F1F22] text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-slate-50 dark:bg-black">
                <th className="p-3">Executive</th>
                <th className="p-3">Contact</th>
                <th className="p-3">Operational Role</th>
                <th className="p-3">Assigned Projects</th>
                <th className="p-3">Performance</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-[#1F1F22]">
              {filteredExecutives.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-500 italic">
                    No sales executives match your filters.
                  </td>
                </tr>
              ) : (
                filteredExecutives.map(exec => (
                  <tr key={exec.id} className="hover:bg-slate-50 dark:hover:bg-[#141414] transition">
                    <td className="p-3">
                      <div className="flex items-center gap-2.5">
                        {exec.avatar ? (
                          <img
                            src={resolveCdnAssetUrl(exec.avatar)}
                            alt={exec.name}
                            className="w-9 h-9 rounded-xl object-cover border border-slate-200 dark:border-[#1F1F22] shrink-0"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-600 dark:text-[#00E5FF] flex items-center justify-center font-black text-xs shrink-0">
                            {getInitials(exec.name)}
                          </div>
                        )}
                        <div>
                          <div className="font-bold text-slate-900 dark:text-white">{exec.name}</div>
                          {exec.badge && <div className="text-[10px] text-amber-600 dark:text-amber-400">{exec.badge}</div>}
                        </div>
                      </div>
                    </td>
                    <td className="p-3">
                      <div className="text-slate-800 dark:text-neutral-200 font-medium">{exec.email}</div>
                      <div className="text-[11px] font-mono text-slate-400">{exec.phone}</div>
                    </td>
                    <td className="p-3">
                      <div className="font-bold text-sky-600 dark:text-[#00E5FF]">{exec.role}</div>
                      <div className="text-[10px] text-slate-400 uppercase">{exec.systemRole === 'builder_admin' ? 'Builder Admin' : 'Sales Exec'}</div>
                    </td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-1 max-w-[200px]">
                        {exec.assignedProjects.map((p, i) => (
                          <span key={i} className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-black border border-slate-200 dark:border-[#1F1F22] text-[10px]">
                            {p}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="p-3 font-mono">
                      <span className="font-bold text-slate-900 dark:text-white">{exec.dealsClosed} deals</span>
                      <span className="block text-[10px] text-emerald-600 dark:text-[#32D74B]">{exec.salesRevenue} • {exec.conversionRate}</span>
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          exec.status === 'Active'
                            ? 'bg-emerald-50 dark:bg-[#052E16] text-emerald-700 dark:text-[#32D74B]'
                            : exec.status === 'On Leave'
                              ? 'bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-300'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                        }`}
                      >
                        {exec.status}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => toggleExecDashboardAccess(exec.id, !exec.canViewAdminDashboard)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer border ${
                            exec.canViewAdminDashboard || exec.systemRole === 'builder_admin'
                              ? 'bg-emerald-50 dark:bg-[#052E16] border-emerald-300 dark:border-[#32D74B]/40 text-emerald-700 dark:text-[#32D74B]'
                              : 'bg-slate-100 dark:bg-black border-slate-200 dark:border-[#1F1F22] text-slate-600 dark:text-neutral-400'
                          }`}
                          title="Toggle Builder Admin Metrics Dashboard Access"
                        >
                          {exec.systemRole === 'builder_admin'
                            ? 'Admin'
                            : exec.canViewAdminDashboard
                              ? 'Metrics ON'
                              : 'Metrics OFF'}
                        </button>
                        <button
                          type="button"
                          onClick={() => openInlineEdit(exec, 2)}
                          className="px-2.5 py-1 rounded-lg bg-sky-50 dark:bg-[#082F49] text-sky-700 dark:text-[#00E5FF] font-bold hover:opacity-80 cursor-pointer"
                        >
                          Role
                        </button>
                        <button
                          type="button"
                          onClick={() => openInlineEdit(exec, 1)}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-black border border-slate-200 dark:border-[#1F1F22] text-slate-700 dark:text-white font-bold cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingExec(exec)}
                          className="p-1.5 rounded-lg bg-rose-50 dark:bg-[#1A0808] text-rose-600 dark:text-[#FF453A] cursor-pointer"
                          title="Delete Executive"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Sales Team Member Added / Updated Confirmation Pop-Up */}
      {execSuccessPopup &&
        createPortal(
          <div className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-150">
            <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0A0A0A] border border-emerald-200 dark:border-[#32D74B]/40 shadow-2xl p-6 space-y-5 text-slate-900 dark:text-white">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-600 dark:bg-[#32D74B] text-white dark:text-black flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div>
                    <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wider mb-1 ${
                      execSuccessPopup.mode === 'edit'
                        ? 'bg-sky-50 dark:bg-[#082F49] text-sky-700 dark:text-[#00E5FF] border border-sky-200 dark:border-[#00E5FF]/30'
                        : 'bg-emerald-50 dark:bg-[#052E16] text-emerald-700 dark:text-[#32D74B] border border-emerald-200 dark:border-[#32D74B]/30'
                    }`}>
                      {execSuccessPopup.mode === 'edit' ? 'UPDATED' : 'CREATED'}
                    </span>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                      {execSuccessPopup.mode === 'edit'
                        ? 'Sales Member Updated!'
                        : 'Sales Team Member Added!'}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-neutral-400">
                      {execSuccessPopup.mode === 'edit'
                        ? 'Role, permissions & project assignments saved.'
                        : 'Executive is now active in your sales team directory.'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setExecSuccessPopup(null)}
                  aria-label="Close popup"
                  title="Close"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#141414] transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22] space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 dark:text-neutral-400">Member Name</span>
                  <span className="font-bold text-slate-900 dark:text-white">{execSuccessPopup.name}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 dark:text-neutral-400">Email</span>
                  <span className="text-slate-700 dark:text-neutral-300 truncate">{execSuccessPopup.email}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 dark:text-neutral-400">Assigned Role</span>
                  <span className="font-semibold text-sky-600 dark:text-[#00E5FF]">{execSuccessPopup.role}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 dark:text-neutral-400">Assigned Projects</span>
                  <span className="font-bold watt-mono text-emerald-600 dark:text-[#32D74B]">
                    {execSuccessPopup.projectsCount} project(s)
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-[#1F1F22]">
                <button
                  type="button"
                  onClick={() => {
                    setExecSuccessPopup(null);
                    openInlineCreate(1);
                  }}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black hover:border-sky-500 dark:hover:border-[#00E5FF] text-slate-700 dark:text-[#00E5FF] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Add Another Member
                </button>
                <button
                  type="button"
                  onClick={() => {
                    dispatchCrudToast({
                      actionType: execSuccessPopup.mode === 'edit' ? 'updated' : 'created',
                      title: execSuccessPopup.mode === 'edit' ? 'Sales Member Updated!' : 'Sales Team Member Added!',
                      subtitle: `${execSuccessPopup.name} • ${execSuccessPopup.role}`,
                    });
                    setExecSuccessPopup(null);
                  }}
                  className="px-5 py-2 rounded-xl bg-emerald-600 dark:bg-[#32D74B] text-white dark:text-black text-xs font-bold cursor-pointer"
                >
                  Okay
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Confirm Delete Modal (destructive action only) */}
      {deletingExec && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] rounded-2xl max-w-sm w-full p-6 shadow-2xl space-y-4 animate-in fade-in duration-150">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-[#1A0808] border border-rose-200 dark:border-[#FF453A]/30 text-rose-600 dark:text-[#FF453A] flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="font-extrabold text-slate-900 dark:text-white text-base">Remove Executive?</h3>
              <p className="text-xs text-slate-500 dark:text-neutral-400">
                Are you sure you want to remove{' '}
                <span className="font-bold text-slate-900 dark:text-white">{deletingExec.name}</span> from the sales team? Active assigned leads will remain in the builder pool.
              </p>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingExec(null)}
                className="w-1/2 py-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-neutral-300 bg-slate-100 dark:bg-black border border-slate-200 dark:border-[#1F1F22] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="w-1/2 py-2.5 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 cursor-pointer"
              >
                Yes, Remove
              </button>
            </div>
          </div>
        </div>
      )}

      <ActionFeedbackModal
        feedback={deleteFeedback}
        onClose={() => setDeleteFeedback(null)}
      />
    </div>
  );
};
