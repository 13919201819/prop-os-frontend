import React, { useEffect, useState } from 'react';
import {
  Building2,
  Users,
  Plus,
  Search,
  Filter,
  Check,
  ShieldCheck,
  Phone,
  Mail,
  MapPin,
  FileText,
  Save,
  Briefcase,
  UserCheck,
  UserX,
  Edit2,
  Trash2,
  Camera,
  X,
  Sparkles,
  Shield,
  CreditCard,
  Zap,
  CheckCircle2,
  Award,
  Globe,
  QrCode,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Tenant, UserRole } from '../../types';
import { apiService, resolveCdnAssetUrl, authenticatedFetch } from '../../lib/api';
import { validateEmail, validatePhone, sanitizePhoneInput, blockNonPhoneKeyDown } from '../../lib/validators';
import { ActionFeedbackModal, ActionFeedbackData } from '../ui/ActionFeedbackModal';
import { CountryCode } from '../../types/payment';
import {
  COUNTRY_PRICING_OPTIONS,
  PLAN_CATALOG,
  computeOrderTotals,
  formatCountryAmount,
  getInitialBillingCountry,
  persistBillingCountry,
} from '../../lib/pricing';

const getMemberInitials = (name?: string) => {
  const parts = String(name || 'MB').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'MB';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};


interface TenantUserMember {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  avatar: string;
  status: 'Active' | 'Inactive';
  joinedDate: string;
}

const INITIAL_TENANT_USERS: TenantUserMember[] = [];

export const OrganizationPage: React.FC<{ initialTab?: 'profile' | 'users' | 'billing' }> = ({
  initialTab = 'profile',
}) => {
  const {
    activeTenant,
    setActiveTenant,
    addNotification,
    openPaymentModal,
    trialDaysRemaining,
    graceDaysRemaining,
    trialPhase,
    isTrialActive,
    isPaidSubscriber,
    activeSubscription,
    transactions,
    simulatedTrialDays,
    setSimulatedTrialDays,
    addTransaction,
    exportWorkspaceData,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'profile' | 'users' | 'billing'>(initialTab);
  const [billingCountry, setBillingCountry] = useState<CountryCode>(() => getInitialBillingCountry());
  const [preferredMethod, setPreferredMethod] = useState<string>(() => {
    try {
      return localStorage.getItem('propsales_preferred_pay_method') || 'razorpay';
    } catch {
      return 'razorpay';
    }
  });
  const [billingEmail, setBillingEmail] = useState(activeTenant?.contactEmail || '');
  const [autoRenew, setAutoRenew] = useState(true);
  const [dbTransactions, setDbTransactions] = useState<any[]>([]);

  useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (activeTab === 'billing' && activeTenant?.id) {
      authenticatedFetch(`/payments/?tenant_id=${encodeURIComponent(activeTenant.id)}`)
        .then((rows) => {
          if (Array.isArray(rows)) setDbTransactions(rows);
        })
        .catch(() => {});
    }
  }, [activeTab, activeTenant?.id, transactions.length]);

  // Organization Form State (100% Dynamic from Active Tenant)
  const [orgName, setOrgName] = useState(activeTenant?.name || 'My Builder Workspace');
  const [orgLogo, setOrgLogo] = useState(activeTenant?.logo || '');
  const [orgAddress, setOrgAddress] = useState(activeTenant?.address || '');
  const [orgPhone, setOrgPhone] = useState(sanitizePhoneInput(activeTenant?.contactPhone || ''));
  const [orgEmail, setOrgEmail] = useState(activeTenant?.contactEmail || '');
  const [orgRera, setOrgRera] = useState(activeTenant?.reraNumber || '');
  const [orgGstin, setOrgGstin] = useState(activeTenant?.gstin || '');

  // Tenant Users List State
  const [users, setUsers] = useState<TenantUserMember[]>(INITIAL_TENANT_USERS);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');

  // Add User Modal State
  const [isAddUserModalOpen, setIsAddUserModalOpen] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPhone, setNewUserPhone] = useState('');
  const [newUserRole, setNewUserRole] = useState<UserRole>('sales_exec');
  const [newUserAvatar, setNewUserAvatar] = useState('');

  // Edit User Modal State
  const [editingUser, setEditingUser] = useState<TenantUserMember | null>(null);

  const [saveSuccessMsg, setSaveSuccessMsg] = useState(false);
  const [orgActionFeedback, setOrgActionFeedback] = useState<ActionFeedbackData | null>(null);
  const [orgFormError, setOrgFormError] = useState<string | null>(null);
  const [addUserError, setAddUserError] = useState<string | null>(null);
  const [editUserError, setEditUserError] = useState<string | null>(null);

  const handleLogoFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setOrgFormError('Logo image must be under 5 MB.');
      return;
    }
    try {
      const res = await apiService.uploadOrgLogo(file, activeTenant?.id);
      if (res?.logo_url || res?.cdn_url || res?.image_url) {
        setOrgLogo(resolveCdnAssetUrl(res.logo_url || res.cdn_url || res.image_url));
      }
    } catch (err) {
      console.error('Logo upload error:', err);
      setOrgFormError('Failed to upload logo to database.');
    }
    e.target.value = '';
  };

  const handleSaveOrganization = async (e: React.FormEvent) => {
    e.preventDefault();
    setOrgFormError(null);

    const phoneRes = validatePhone(orgPhone, { required: false, label: 'Corporate contact phone' });
    if (!phoneRes.valid) {
      setOrgFormError(phoneRes.error || 'Invalid corporate phone number.');
      return;
    }
    const emailRes = validateEmail(orgEmail, { required: false, label: 'Official corporate email' });
    if (!emailRes.valid) {
      setOrgFormError(emailRes.error || 'Invalid corporate email address.');
      return;
    }

    let finalLogo = orgLogo;
    try {
      if (orgLogo && orgLogo.startsWith('data:')) {
        const upRes = await apiService.uploadOrgLogo(orgLogo, activeTenant?.id);
        if (upRes?.logo_url) finalLogo = resolveCdnAssetUrl(upRes.logo_url);
      }
    } catch { }

    const updatedTenant: Tenant = {
      ...activeTenant,
      name: orgName.trim() || activeTenant.name,
      logo: finalLogo,
      address: orgAddress,
      contactPhone: phoneRes.normalized,
      contactEmail: emailRes.normalized,
      reraNumber: orgRera,
      gstin: orgGstin,
    };
    setActiveTenant(updatedTenant);
    localStorage.setItem('propsales_active_tenant', JSON.stringify(updatedTenant));

    addNotification({
      title: 'Organization Details Saved',
      message: `${orgName} branding, RERA & corporate profile updated in database.`,
      type: 'system_auth'
    });

    setOrgActionFeedback({
      actionType: 'updated',
      title: 'Organization Profile Saved!',
      subtitle: 'Corporate details, branding, and contact settings updated.',
      details: [
        { label: 'Organization', value: updatedTenant.name },
        { label: 'Contact Phone', value: phoneRes.normalized || '—' },
        { label: 'Official Email', value: emailRes.normalized || '—' },
        { label: 'RERA No.', value: orgRera || '—' },
      ],
    });
  };

  const handleAddTenantUser = (e: React.FormEvent) => {
    e.preventDefault();
    setAddUserError(null);
    if (!newUserName.trim()) {
      setAddUserError('Full name is required.');
      return;
    }
    const emailRes = validateEmail(newUserEmail, { required: true, label: 'Corporate email' });
    if (!emailRes.valid) {
      setAddUserError(emailRes.error || 'Enter a valid email address.');
      return;
    }
    const phoneRes = validatePhone(newUserPhone, { required: false, label: 'Phone number' });
    if (!phoneRes.valid) {
      setAddUserError(phoneRes.error || 'Enter a valid 10-digit phone number.');
      return;
    }

    const newUser: TenantUserMember = {
      id: `usr_${Date.now()}`,
      name: newUserName.trim(),
      email: emailRes.normalized,
      phone: phoneRes.normalized || '9876500000',
      role: newUserRole,
      avatar: newUserAvatar,
      status: 'Active',
      joinedDate: new Date().toISOString().split('T')[0],
    };

    setUsers(prev => [newUser, ...prev]);
    setIsAddUserModalOpen(false);

    // Reset Form
    setNewUserName('');
    setNewUserEmail('');
    setNewUserPhone('');

    addNotification({
      title: 'New Member Added',
      message: `${newUser.name} assigned as ${newUser.role.replace('_', ' ')}`,
      type: 'system_auth'
    });
    setOrgActionFeedback({
      actionType: 'created',
      title: 'Tenant Member Added!',
      subtitle: `${newUser.name} now has access to the workspace.`,
      details: [
        { label: 'Member Name', value: newUser.name },
        { label: 'Email', value: newUser.email },
        { label: 'Phone', value: newUser.phone },
        { label: 'Role', value: newUser.role.replace('_', ' ') },
      ],
    });
  };

  const handleToggleUserStatus = (id: string) => {
    const target = users.find(u => u.id === id);
    const nextStatus = target?.status === 'Active' ? 'Inactive' : 'Active';
    setUsers(prev =>
      prev.map(u => (u.id === id ? { ...u, status: nextStatus } : u))
    );
    if (target) {
      setOrgActionFeedback({
        actionType: 'updated',
        title: 'Member Status Updated!',
        subtitle: `${target.name} is now ${nextStatus}.`,
        details: [
          { label: 'Member', value: target.name },
          { label: 'New Status', value: nextStatus },
        ],
      });
    }
  };

  const handleDeleteUser = (id: string) => {
    const target = users.find(u => u.id === id);
    setUsers(prev => prev.filter(u => u.id !== id));
    if (target) {
      setOrgActionFeedback({
        actionType: 'deleted',
        title: 'Member Removed!',
        subtitle: `${target.name} was removed from tenant access.`,
        details: [
          { label: 'Member', value: target.name },
          { label: 'Email', value: target.email },
        ],
      });
    }
  };

  const filteredUsers = users.filter(user => {
    const matchesSearch =
      user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.phone.includes(searchQuery);
    const matchesRole = roleFilter === 'all' || user.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  return (
    <div className="p-4 sm:p-6 space-y-6 w-full animate-in fade-in duration-300">

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-brand-600/10 text-brand-600 dark:text-brand-400 border border-brand-500/20 flex items-center justify-center font-bold shadow-inner shrink-0">
            <Building2 className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                Organization & User Management
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20">
                Tenant Portal
              </span>
            </div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-1">
              Configure corporate branding, RERA/GSTIN credentials, and tenant team members for <span className="text-slate-900 dark:text-white font-bold">{orgName}</span>
            </p>
          </div>
        </div>

      </div>

      {/* Main Tab Navigation */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 space-x-2">
        <button
          onClick={() => setActiveTab('profile')}
          className={`px-5 py-3 text-xs font-extrabold border-b-2 flex items-center gap-2 transition cursor-pointer ${activeTab === 'profile'
              ? 'border-brand-600 text-brand-600 dark:text-brand-400 font-extrabold'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Organization Branding & Credentials</span>
        </button>
        <button
          onClick={() => setActiveTab('users')}
          className={`px-5 py-3 text-xs font-extrabold border-b-2 flex items-center gap-2 transition cursor-pointer ${activeTab === 'users'
              ? 'border-brand-600 text-brand-600 dark:text-brand-400 font-extrabold'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
        >
          <Users className="w-4 h-4" />
          <span>Tenant Users & Team Roster ({users.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('billing')}
          className={`px-5 py-3 text-xs font-extrabold border-b-2 flex items-center gap-2 transition cursor-pointer ${activeTab === 'billing'
              ? 'border-brand-600 text-brand-600 dark:text-brand-400 font-extrabold'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
        >
          <CreditCard className="w-4 h-4" />
          <span>Subscription &amp; Payment Settings</span>
        </button>
      </div>

      {/* Save Success Banner */}
      {saveSuccessMsg && (
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center gap-3 animate-in fade-in">
          <Check className="w-5 h-5 stroke-[3] shrink-0" />
          <p className="text-xs font-bold">Organization & Corporate Profile saved successfully!</p>
        </div>
      )}

      {/* Tab 1: Organization Profile & Branding */}
      {activeTab === 'profile' && (
        <form onSubmit={handleSaveOrganization} className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-8 shadow-sm">

          {/* Logo Section */}
          <div className="space-y-4">
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
              <Camera className="w-4 h-4 text-brand-500" />
              Organization Logo & Branding
            </h3>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
              <div className="w-20 h-20 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-2 flex items-center justify-center overflow-hidden shrink-0 shadow-sm">
                {orgLogo ? (
                  <img src={orgLogo} alt="Org Logo" className="w-full h-full object-contain rounded-xl" />
                ) : (
                  <Building2 className="w-10 h-10 text-brand-500" />
                )}
              </div>

              <div className="flex-1 space-y-3 w-full">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                    <span>Upload Logo File to Database or Enter Image URL</span>
                    <label className="cursor-pointer text-brand-600 dark:text-brand-400 hover:underline flex items-center gap-1 font-extrabold text-[11px]">
                      <Camera className="w-3.5 h-3.5" />
                      Browse File
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleLogoFileUpload}
                        className="hidden"
                      />
                    </label>
                  </label>
                  <input
                    type="text"
                    value={orgLogo}
                    onChange={(e) => setOrgLogo(e.target.value)}
                    placeholder="Upload your organization logo above or enter uploaded URL"
                    className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 font-mono"
                  />
                </div>

                {orgLogo && (
                  <button
                    type="button"
                    onClick={() => setOrgLogo('')}
                    className="text-[11px] font-bold text-rose-500 hover:underline cursor-pointer"
                  >
                    Remove Custom Logo (Use Workspace Monogram)
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Legal Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-brand-500" />
                Organization Legal Name
              </label>
              <input
                type="text"
                required
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                placeholder="e.g. DLF Cybercity Developers"
                className="w-full px-4 py-3 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold text-slate-900 dark:text-white"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-amber-500" />
                RERA Registration Number
              </label>
              <input
                type="text"
                value={orgRera}
                onChange={(e) => setOrgRera(e.target.value)}
                placeholder="e.g. HRERA-PKL-GGM-1092-2024"
                className="w-full px-4 py-3 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-medium text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {/* Contact Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Phone className="w-4 h-4 text-emerald-500" />
                Corporate Contact Phone (10 Digits)
              </label>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={orgPhone}
                onKeyDown={blockNonPhoneKeyDown}
                onChange={(e) => {
                  setOrgFormError(null);
                  setOrgPhone(sanitizePhoneInput(e.target.value));
                }}
                placeholder="9876543210"
                className="w-full px-4 py-3 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Mail className="w-4 h-4 text-sky-500" />
                Official Corporate Email
              </label>
              <input
                type="email"
                value={orgEmail}
                onChange={(e) => {
                  setOrgFormError(null);
                  setOrgEmail(e.target.value);
                }}
                placeholder="e.g. contact@dlfcybercity.com"
                className="w-full px-4 py-3 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {/* Address & GSTIN */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-rose-500" />
                Registered Head Office Address
              </label>
              <textarea
                rows={2}
                value={orgAddress}
                onChange={(e) => setOrgAddress(e.target.value)}
                placeholder="Full Corporate Head Office Address..."
                className="w-full px-4 py-3 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-purple-500" />
                GSTIN / Tax ID Registration
              </label>
              <input
                type="text"
                value={orgGstin}
                onChange={(e) => setOrgGstin(e.target.value)}
                placeholder="e.g. 07AAAAA0000A1Z5"
                className="w-full px-4 py-3 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end">
            <button
              type="submit"
              className="px-6 py-3 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-extrabold text-xs shadow-lg shadow-brand-500/30 flex items-center gap-2 transition cursor-pointer"
            >
              <Save className="w-4 h-4" />
              Save Organization Details
            </button>
          </div>
        </form>
      )}

      {/* Tab 2: Tenant Users Roster Management */}
      {activeTab === 'users' && (
        <div className="space-y-6">

          {/* User Metrics Overview */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-[10px] font-extrabold uppercase text-slate-400">Total Members</span>
              <p className="text-xl font-black text-slate-900 dark:text-white mt-1">{users.length}</p>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-[10px] font-extrabold uppercase text-brand-500">Builder Admins</span>
              <p className="text-xl font-black text-brand-600 dark:text-brand-400 mt-1">
                {users.filter(u => u.role === 'builder_admin').length}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-[10px] font-extrabold uppercase text-amber-500">Sales Execs</span>
              <p className="text-xl font-black text-amber-600 dark:text-amber-400 mt-1">
                {users.filter(u => u.role === 'sales_exec').length}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-[10px] font-extrabold uppercase text-purple-500">Super Admins</span>
              <p className="text-xl font-black text-purple-600 dark:text-purple-400 mt-1">
                {users.filter(u => u.role === 'super_admin').length}
              </p>
            </div>
          </div>

          {/* Search & Filters */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search member by name, email, phone..."
                className="w-full pl-9 pr-4 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
                <Filter className="w-3.5 h-3.5" />
                <span>Role:</span>
              </div>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold text-slate-900 dark:text-white"
              >
                <option value="all">All Roles</option>
                <option value="builder_admin">Builder Admin</option>
                <option value="sales_exec">Sales Executive</option>
                <option value="super_admin">Super Admin</option>
              </select>
            </div>
          </div>

          {/* Tenant User Roster Table */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/80 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-slate-500 uppercase tracking-wider font-extrabold">
                  <tr>
                    <th className="px-6 py-4">User Member</th>
                    <th className="px-6 py-4">Contact Info</th>
                    <th className="px-6 py-4">Role Assignment</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Joined Date</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredUsers.map((user) => (
                    <tr key={user.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition">

                      {/* User Member */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          {user.avatar ? (
                            <img src={resolveCdnAssetUrl(user.avatar)} alt={user.name} className="w-10 h-10 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shadow-xs" />
                          ) : (
                            <div className="w-10 h-10 rounded-xl bg-brand-500/15 text-brand-600 dark:text-[#00E5FF] border border-brand-500/30 flex items-center justify-center font-black text-xs shrink-0">
                              {getMemberInitials(user.name)}
                            </div>
                          )}
                          <div>
                            <p className="font-extrabold text-slate-900 dark:text-white text-xs">{user.name}</p>
                            <p className="text-[10px] text-slate-400 font-mono">ID: {user.id}</p>
                          </div>
                        </div>
                      </td>

                      {/* Contact Info */}
                      <td className="px-6 py-4 space-y-0.5">
                        <p className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                          {user.email}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          {user.phone}
                        </p>
                      </td>

                      {/* Role Assignment */}
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold border ${user.role === 'builder_admin'
                              ? 'bg-brand-50 dark:bg-brand-500/10 border-brand-200 text-brand-600 dark:text-brand-400'
                              : user.role === 'sales_exec'
                                ? 'bg-amber-50 dark:bg-amber-500/10 border-amber-200 text-amber-600 dark:text-amber-400'
                                : 'bg-purple-50 dark:bg-purple-500/10 border-purple-200 text-purple-600 dark:text-purple-400'
                            }`}
                        >
                          {user.role === 'builder_admin' && <Briefcase className="w-3 h-3" />}
                          {user.role === 'sales_exec' && <Users className="w-3 h-3" />}
                          {user.role === 'super_admin' && <Shield className="w-3 h-3" />}
                          <span className="capitalize">{user.role.replace('_', ' ')}</span>
                        </span>
                      </td>

                      {/* Status */}
                      <td className="px-6 py-4">
                        <button
                          onClick={() => handleToggleUserStatus(user.id)}
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition cursor-pointer ${user.status === 'Active'
                              ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 border-emerald-300'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-400 border-slate-300'
                            }`}
                        >
                          {user.status}
                        </button>
                      </td>

                      {/* Joined Date */}
                      <td className="px-6 py-4 text-slate-500 font-mono text-[11px]">
                        {user.joinedDate}
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setEditingUser(user)}
                            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition cursor-pointer"
                            title="Edit Member Details"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteUser(user.id)}
                            className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-500/10 text-rose-500 transition cursor-pointer"
                            title="Remove Member"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>

                    </tr>
                  ))}

                  {filteredUsers.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-6 py-8 text-center text-slate-400 font-medium">
                        No tenant user members matching your search criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* Tab 3: Subscription & Payment Settings */}
      {activeTab === 'billing' && (
        <div className="space-y-6 animate-in fade-in duration-300">

          {/* 1. Current Subscription & Activation Banner */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 sm:p-8 border border-slate-800 text-white shadow-xl">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="space-y-2.5">
                {isPaidSubscriber ? (
                  <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    <CheckCircle2 className="w-4 h-4" /> PAID PLAN ACTIVE • COMMERCIAL LICENSE
                  </span>
                ) : trialPhase === 'grace_export' ? (
                  <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-extrabold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                    TRIAL EXPIRED • {graceDaysRemaining} DAYS LEFT TO EXPORT &amp; ACTIVATE
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-extrabold bg-amber-400/20 text-amber-300 border border-amber-400/30">
                    <Zap className="w-3.5 h-3.5" /> 30-DAY FREE TRIAL ({trialDaysRemaining} DAYS REMAINING)
                  </span>
                )}
                <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                  {isPaidSubscriber ? `${activeSubscription.planName} (${activeTenant?.plan || 'Active'})` : 'Activate Your Workspace Subscription'}
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
                  {isPaidSubscriber
                    ? `Active & verified license for ${activeTenant?.name}. Valid through ${activeSubscription.validUntil}.`
                    : 'Choose any plan below and complete payment via Razorpay, UPI, or Credit/Debit Card to permanently unlock your workspace beyond the 30-day free trial.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                {!isPaidSubscriber && (
                  <button
                    type="button"
                    onClick={() => openPaymentModal('growth')}
                    className="px-5 py-3 rounded-2xl text-xs font-black text-slate-950 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 transition shadow-lg flex items-center gap-2 cursor-pointer"
                  >
                    <Zap className="w-4 h-4 fill-slate-950" />
                    Pay &amp; Activate Plan Now
                  </button>
                )}
                {trialPhase === 'grace_export' && (
                  <button
                    type="button"
                    onClick={() => exportWorkspaceData()}
                    className="px-4 py-3 rounded-2xl text-xs font-bold bg-white/10 hover:bg-white/15 border border-white/20 text-white cursor-pointer"
                  >
                    Export Data (JSON)
                  </button>
                )}
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              <div className="flex items-center gap-2 text-slate-200 bg-white/5 p-2.5 rounded-xl border border-white/10">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>AI RAG Knowledge Base &amp; Multi-Doc Search</span>
              </div>
              <div className="flex items-center gap-2 text-slate-200 bg-white/5 p-2.5 rounded-xl border border-white/10">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>24/7 Multi-Lingual WhatsApp &amp; Web Assistant</span>
              </div>
              <div className="flex items-center gap-2 text-slate-200 bg-white/5 p-2.5 rounded-xl border border-white/10">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Lead → Quote → Buyer &amp; Unit Inventory</span>
              </div>
            </div>
          </div>

          {/* 2. Choose Plan & Complete Payment */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <Zap className="w-5 h-5 text-amber-500 fill-amber-500" />
                  Choose Subscription Plan &amp; Activate
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Prices shown in your billing region ({billingCountry}) match Razorpay checkout exactly.
                </p>
              </div>
              <select
                aria-label="Billing country for subscription plans"
                value={billingCountry}
                onChange={(e) => {
                  const nextC = e.target.value as CountryCode;
                  setBillingCountry(nextC);
                  persistBillingCountry(nextC);
                  setPreferredMethod(nextC === 'IN' ? 'razorpay' : 'card');
                }}
                className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
              >
                {COUNTRY_PRICING_OPTIONS.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.flag} {c.name} ({c.currency})
                  </option>
                ))}
              </select>
            </div>

            {(() => {
              const starterQ = computeOrderTotals(billingCountry, 'starter', 'monthly');
              const growthQ = computeOrderTotals(billingCountry, 'growth', 'monthly');
              const enterpriseQ = computeOrderTotals(billingCountry, 'enterprise', 'monthly');

              return (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Starter Plan */}
                  {(() => {
                    const isThisPaid = isPaidSubscriber && (activeSubscription.planId === 'starter' || activeTenant?.plan === 'Starter');
                    return (
                      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5 shadow-sm flex flex-col justify-between">
                        <div className="space-y-3">
                          <span className="px-3 py-1 rounded-full text-[10px] font-extrabold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                            {isThisPaid ? 'Active Paid Plan' : isTrialActive ? 'Available to Activate' : 'Starter License'}
                          </span>
                          <h4 className="text-lg font-extrabold text-slate-900 dark:text-white">{PLAN_CATALOG.starter.name}</h4>
                          <div>
                            <div className="flex items-baseline gap-1">
                              <span className="text-2xl font-black text-slate-900 dark:text-white">
                                {formatCountryAmount(billingCountry, starterQ.baseAmount)}
                              </span>
                              <span className="text-xs text-slate-400 font-semibold">/ month</span>
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              w/ {starterQ.profile.taxLabel}: {formatCountryAmount(billingCountry, starterQ.totalAmount)} (save 20% yearly)
                            </p>
                          </div>
                          <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800">
                            {PLAN_CATALOG.starter.features.slice(0, 4).map((f) => (
                              <li key={f} className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" /><span>{f}</span></li>
                            ))}
                          </ul>
                        </div>
                        {isThisPaid ? (
                          <div className="w-full py-2.5 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 font-bold text-xs text-center">
                            ✓ Current Paid Plan
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openPaymentModal('starter')}
                            className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs shadow-sm transition cursor-pointer"
                          >
                            Pay {formatCountryAmount(billingCountry, starterQ.totalAmount)} &amp; Activate
                          </button>
                        )}
                      </div>
                    );
                  })()}

                  {/* Growth Plan */}
                  {(() => {
                    const isThisPaid = isPaidSubscriber && (activeSubscription.planId === 'growth' || activeTenant?.plan === 'Growth');
                    return (
                      <div className="p-6 rounded-3xl bg-gradient-to-b from-brand-950/40 via-slate-900 to-slate-900 border-2 border-brand-500 space-y-5 shadow-xl flex flex-col justify-between relative overflow-hidden">
                        <div className="absolute top-0 right-0 bg-brand-500 text-white text-[10px] font-black uppercase px-3 py-1 rounded-bl-xl tracking-wider">
                          Most Popular
                        </div>
                        <div className="space-y-3">
                          <span className="px-3 py-1 rounded-full text-[10px] font-extrabold bg-brand-500/20 text-brand-300 border border-brand-500/30">
                            {isThisPaid ? 'Active Paid Plan' : '⭐ Recommended Plan'}
                          </span>
                          <h4 className="text-lg font-extrabold text-white">{PLAN_CATALOG.growth.name}</h4>
                          <div>
                            <div className="flex items-baseline gap-1">
                              <span className="text-2xl font-black text-white">
                                {formatCountryAmount(billingCountry, growthQ.baseAmount)}
                              </span>
                              <span className="text-xs text-slate-300 font-semibold">/ month</span>
                            </div>
                            <p className="text-[11px] text-slate-300">
                              w/ {growthQ.profile.taxLabel}: {formatCountryAmount(billingCountry, growthQ.totalAmount)} (save 20% yearly)
                            </p>
                          </div>
                          <ul className="space-y-2 text-xs text-slate-200 pt-2 border-t border-brand-500/30">
                            {PLAN_CATALOG.growth.features.slice(0, 4).map((f) => (
                              <li key={f} className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" /><span>{f}</span></li>
                            ))}
                          </ul>
                        </div>
                        <button
                          type="button"
                          onClick={() => openPaymentModal('growth')}
                          className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:from-amber-300 hover:to-amber-500 text-slate-950 font-black text-xs shadow-lg transition cursor-pointer flex items-center justify-center gap-2"
                        >
                          <Zap className="w-4 h-4 fill-slate-950" />
                          <span>{isThisPaid ? '✓ Active Plan (Renew / Change)' : `Pay ${formatCountryAmount(billingCountry, growthQ.totalAmount)} & Activate`}</span>
                        </button>
                      </div>
                    );
                  })()}

                  {/* Enterprise Plan */}
                  {(() => {
                    const isThisPaid = isPaidSubscriber && (activeSubscription.planId === 'enterprise' || activeTenant?.plan === 'Enterprise');
                    return (
                      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5 shadow-sm flex flex-col justify-between">
                        <div className="space-y-3">
                          <span className="px-3 py-1 rounded-full text-[10px] font-extrabold bg-purple-500/10 text-purple-500 border border-purple-500/20">
                            {isThisPaid ? 'Active Paid Plan' : '👑 Enterprise'}
                          </span>
                          <h4 className="text-lg font-extrabold text-slate-900 dark:text-white">{PLAN_CATALOG.enterprise.name}</h4>
                          <div>
                            <div className="flex items-baseline gap-1">
                              <span className="text-2xl font-black text-slate-900 dark:text-white">
                                {formatCountryAmount(billingCountry, enterpriseQ.baseAmount)}
                              </span>
                              <span className="text-xs text-slate-400 font-semibold">/ month</span>
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              w/ {enterpriseQ.profile.taxLabel}: {formatCountryAmount(billingCountry, enterpriseQ.totalAmount)} (save 20% yearly)
                            </p>
                          </div>
                          <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800">
                            {PLAN_CATALOG.enterprise.features.slice(0, 4).map((f) => (
                              <li key={f} className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-purple-500 shrink-0" /><span>{f}</span></li>
                            ))}
                          </ul>
                        </div>
                        <button
                          type="button"
                          onClick={() => openPaymentModal('enterprise')}
                          className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-extrabold text-xs shadow-md transition cursor-pointer"
                        >
                          {isThisPaid ? '✓ Current Paid Plan' : `Pay ${formatCountryAmount(billingCountry, enterpriseQ.totalAmount)} & Activate`}
                        </button>
                      </div>
                    );
                  })()}
                </div>
              );
            })()}
          </div>

          {/* 3. Payment Settings & Real Billing Invoices */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Payment Settings Form */}
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-brand-500" />
                  Payment &amp; Gateway Settings
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/10 text-sky-600 dark:text-sky-400">
                  {billingCountry === 'IN' ? 'INR • Razorpay / UPI / Card' : 'International • Card / Global'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="text-[11px] font-bold text-slate-500 block mb-1">Billing Country</label>
                  <select
                    value={billingCountry}
                    onChange={(e) => {
                      const nextC = e.target.value as CountryCode;
                      setBillingCountry(nextC);
                      persistBillingCountry(nextC);
                      setPreferredMethod(nextC === 'IN' ? 'razorpay' : 'card');
                    }}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  >
                    <option value="IN">🇮🇳 India (INR ₹ • GST 18%)</option>
                    <option value="US">🇺🇸 United States (USD $)</option>
                    <option value="AE">🇦🇪 UAE (AED • VAT 5%)</option>
                    <option value="GB">🇬🇧 United Kingdom (GBP £)</option>
                    <option value="SG">🇸🇬 Singapore (SGD S$)</option>
                    <option value="EU">🇪🇺 Europe (EUR €)</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-500 block mb-1">Default Payment Rail</label>
                  <select
                    value={preferredMethod}
                    onChange={(e) => setPreferredMethod(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  >
                    {billingCountry === 'IN' ? (
                      <>
                        <option value="razorpay">Razorpay (UPI, Cards, NetBanking)</option>
                        <option value="upi">Instant UPI QR / VPA</option>
                        <option value="card">Credit / Debit Card</option>
                        <option value="netbanking">Net Banking</option>
                      </>
                    ) : (
                      <>
                        <option value="card">Credit / Debit Card</option>
                        <option value="razorpay">Razorpay International</option>
                        <option value="paypal">PayPal Express</option>
                        <option value="applepay">Apple Pay / Google Pay</option>
                      </>
                    )}
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-500 block mb-1">Invoice Email</label>
                  <input
                    type="email"
                    value={billingEmail}
                    onChange={(e) => setBillingEmail(e.target.value)}
                    placeholder="accounts@builder.com"
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-medium"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-500 block mb-1">Tax ID / GSTIN</label>
                  <input
                    type="text"
                    value={orgGstin}
                    onChange={(e) => setOrgGstin(e.target.value)}
                    placeholder="e.g. 27AABCU9603R1ZM"
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono"
                  />
                </div>
              </div>

              <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs cursor-pointer">
                <span className="font-semibold">Auto-Renew Subscription &amp; Email Tax Invoices</span>
                <input
                  type="checkbox"
                  checked={autoRenew}
                  onChange={(e) => setAutoRenew(e.target.checked)}
                  className="w-4 h-4 accent-brand-600"
                />
              </label>

              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    if (typeof window !== 'undefined') {
                      localStorage.setItem('propsales_billing_country', billingCountry);
                      localStorage.setItem('propsales_preferred_pay_method', preferredMethod);
                    }
                    setActiveTenant({
                      ...activeTenant,
                      contactEmail: billingEmail || activeTenant.contactEmail,
                      gstin: orgGstin,
                    });
                    setOrgActionFeedback({
                      actionType: 'updated',
                      title: 'Payment Settings Saved!',
                      subtitle: `Saved ${billingCountry} billing preferences (${preferredMethod.toUpperCase()}).`,
                      details: [
                        { label: 'Country', value: billingCountry },
                        { label: 'Preferred Method', value: preferredMethod.toUpperCase() },
                        { label: 'GSTIN / Tax ID', value: orgGstin || '—' },
                      ],
                    });
                  }}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold text-xs cursor-pointer"
                >
                  Save Payment Settings
                </button>
                <button
                  type="button"
                  onClick={() => openPaymentModal('growth')}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs shadow-sm cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  {isPaidSubscriber ? 'Make a Payment / Upgrade' : 'Proceed to Checkout & Activate'}
                </button>
              </div>
            </div>

            {/* Real Payment History & Invoices */}
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <FileText className="w-4 h-4 text-brand-500" />
                Payment History &amp; Tax Invoices
              </h3>

              {(() => {
                const combined = [...transactions, ...dbTransactions.filter(d => !transactions.some(t => t.invoiceNo === d.invoice_no))];
                if (combined.length === 0) {
                  return (
                    <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-dashed border-slate-200 dark:border-slate-700 text-center space-y-2 text-xs">
                      <p className="font-bold text-slate-700 dark:text-slate-300">No payments completed yet</p>
                      <p className="text-slate-500 dark:text-slate-400">
                        You are currently in your 30-day free trial. Complete a payment via Razorpay, UPI, or Card to activate your plan and download invoices.
                      </p>
                    </div>
                  );
                }
                return (
                  <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1 text-xs">
                    {combined.map((tx: any) => {
                      const inv = tx.invoiceNo || tx.invoice_no || tx.id;
                      const plan = tx.planName || tx.plan_name || 'Subscription';
                      const amt = Number(tx.amount || 0);
                      const cur = tx.currency || 'INR';
                      const method = tx.paymentMethodLabel || tx.payment_method || 'Online';
                      const st = tx.status || 'SUCCESS';
                      const dt = tx.date || (tx.created_at ? String(tx.created_at).split('T')[0] : '');
                      return (
                        <div key={inv} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
                          <div>
                            <p className="font-extrabold text-slate-900 dark:text-white">{inv} • {plan}</p>
                            <p className="text-[10px] text-slate-400">
                              {dt} • {method} • {cur === 'INR' ? '₹' : `${cur} `}{amt.toLocaleString()}
                            </p>
                          </div>
                          <span className={`px-2 py-1 rounded-lg text-[10px] font-bold ${st === 'SUCCESS' ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-amber-500/15 text-amber-600'}`}>
                            {st}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          </div>

          {/* Collapsible Trial QA Testing Controls */}
          <details className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs">
            <summary className="font-bold text-slate-500 cursor-pointer">
              Developer Trial &amp; Paywall Simulation Controls (Testing Only)
            </summary>
            <div className="flex flex-wrap items-center gap-2 pt-3">
              <button type="button" onClick={() => setSimulatedTrialDays(30)} className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold cursor-pointer">30d Trial</button>
              <button type="button" onClick={() => setSimulatedTrialDays(0)} className="px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 font-bold cursor-pointer">Grace Export Window</button>
              <button type="button" onClick={() => setSimulatedTrialDays(-10)} className="px-3 py-1.5 rounded-xl bg-rose-500/15 text-rose-600 font-bold cursor-pointer">Revoked State</button>
              {simulatedTrialDays !== null && (
                <button type="button" onClick={() => setSimulatedTrialDays(null)} className="px-3 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-700 font-bold cursor-pointer">Reset</button>
              )}
            </div>
          </details>

        </div>
      )}

      {/* Edit Member Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-6 animate-in zoom-in-95">

            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-brand-500/10 text-brand-500 flex items-center justify-center font-bold">
                  <Edit2 className="w-5 h-5" />
                </div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Edit Member Account
                </h3>
              </div>
              <button onClick={() => setEditingUser(null)} className="p-1.5 rounded-lg text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setEditUserError(null);
                const emailRes = validateEmail(editingUser.email, { required: true, label: 'Corporate email' });
                if (!emailRes.valid) {
                  setEditUserError(emailRes.error || 'Enter a valid email address.');
                  return;
                }
                const phoneRes = validatePhone(editingUser.phone, { required: false, label: 'Phone number' });
                if (!phoneRes.valid) {
                  setEditUserError(phoneRes.error || 'Enter a valid phone number.');
                  return;
                }
                const cleanMember = {
                  ...editingUser,
                  email: emailRes.normalized,
                  phone: phoneRes.normalized || sanitizePhoneInput(editingUser.phone),
                };
                setUsers(prev => prev.map(u => (u.id === editingUser.id ? cleanMember : u)));
                setEditingUser(null);
                addNotification({
                  title: 'Member Details Updated',
                  message: `${editingUser.name}'s account details saved successfully.`,
                  type: 'system_auth'
                });
                setOrgActionFeedback({
                  actionType: 'updated',
                  title: 'Member Details Updated!',
                  subtitle: `Updated permissions and profile for ${cleanMember.name}.`,
                  details: [
                    { label: 'Member', value: cleanMember.name },
                    { label: 'Email', value: cleanMember.email },
                    { label: 'Phone', value: cleanMember.phone },
                  ],
                });
              }}
              className="space-y-4"
            >
              {editUserError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-bold">
                  {editUserError}
                </div>
              )}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Full Name</label>
                <input
                  type="text"
                  required
                  value={editingUser.name}
                  onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Corporate Email</label>
                <input
                  type="email"
                  required
                  value={editingUser.email}
                  onChange={(e) => {
                    setEditUserError(null);
                    setEditingUser({ ...editingUser, email: e.target.value });
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Phone Number (10 Digits)</label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={sanitizePhoneInput(editingUser.phone)}
                  onKeyDown={blockNonPhoneKeyDown}
                  onChange={(e) => {
                    setEditUserError(null);
                    setEditingUser({ ...editingUser, phone: sanitizePhoneInput(e.target.value) });
                  }}
                  placeholder="9876543210"
                  className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">System Role Assignment</label>
                <select
                  value={editingUser.role}
                  onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value as UserRole })}
                  className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold text-slate-900 dark:text-white"
                >
                  <option value="sales_exec">Sales Executive (Lead Management)</option>
                  <option value="builder_admin">Builder Admin (Full Workspace Access)</option>
                  <option value="super_admin">Super Admin (System Command)</option>
                </select>
              </div>

              <div className="pt-4 flex justify-end gap-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-500"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-extrabold text-xs shadow-lg shadow-brand-500/30"
                >
                  Save Member Changes
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* Add User Modal */}
      {isAddUserModalOpen && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-6 animate-in zoom-in-95">

            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-brand-500/10 text-brand-500 flex items-center justify-center font-bold">
                  <UserCheck className="w-5 h-5" />
                </div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Add New Tenant Member
                </h3>
              </div>
              <button onClick={() => setIsAddUserModalOpen(false)} className="p-1.5 rounded-lg text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddTenantUser} className="space-y-4">
              {addUserError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-bold">
                  {addUserError}
                </div>
              )}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Full Name</label>
                <input
                  type="text"
                  required
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  placeholder="e.g. Rahul Verma"
                  className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Corporate Email</label>
                <input
                  type="email"
                  required
                  value={newUserEmail}
                  onChange={(e) => {
                    setAddUserError(null);
                    setNewUserEmail(e.target.value);
                  }}
                  placeholder="rahul@builder.com"
                  className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Phone Number (10 Digits)</label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={newUserPhone}
                  onKeyDown={blockNonPhoneKeyDown}
                  onChange={(e) => {
                    setAddUserError(null);
                    setNewUserPhone(sanitizePhoneInput(e.target.value));
                  }}
                  placeholder="9876543210"
                  className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">System Role Assignment</label>
                <select
                  value={newUserRole}
                  onChange={(e) => setNewUserRole(e.target.value as UserRole)}
                  className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold text-slate-900 dark:text-white"
                >
                  <option value="sales_exec">Sales Executive (Lead Management)</option>
                  <option value="builder_admin">Builder Admin (Full Workspace Access)</option>
                  <option value="super_admin">Super Admin (System Command)</option>
                </select>
              </div>

              <div className="pt-4 flex justify-end gap-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddUserModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-500"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-extrabold text-xs shadow-lg shadow-brand-500/30"
                >
                  Add Member to Tenant
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

      <ActionFeedbackModal
        feedback={orgActionFeedback}
        onClose={() => setOrgActionFeedback(null)}
      />
    </div>
  );
};
