import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Building2,
  User as UserIcon,
  Upload,
  Check,
  X,
  Phone,
  Mail,
  MapPin,
  FileText,
  ShieldCheck,
  Sparkles,
  Save,
  Camera,
  Briefcase
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Tenant } from '../../types';
import { apiService, resolveCdnAssetUrl } from '../../lib/api';
import { validateEmail, validatePhone, sanitizePhoneInput, blockNonPhoneKeyDown } from '../../lib/validators';

interface OrganizationSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const getInitials = (name?: string) => {
  const parts = String(name || 'US').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'US';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export const OrganizationSettingsModal: React.FC<OrganizationSettingsModalProps> = ({
  isOpen,
  onClose
}) => {
  const { activeTenant, setActiveTenant, activeRole, addNotification } = useApp();

  const [activeTab, setActiveTab] = useState<'org' | 'user'>('org');

  // Load existing profile or state
  const savedProfile = (() => {
    try {
      const stored = localStorage.getItem('propsales_user_profile');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  })();

  // Organization Form State (100% Dynamic from Active Tenant)
  const [orgName, setOrgName] = useState(activeTenant?.name || 'My Builder Workspace');
  const [orgLogo, setOrgLogo] = useState(activeTenant?.logo || '');
  const [orgAddress, setOrgAddress] = useState(activeTenant?.address || '');
  const [orgPhone, setOrgPhone] = useState(sanitizePhoneInput(activeTenant?.contactPhone || ''));
  const [orgEmail, setOrgEmail] = useState(activeTenant?.contactEmail || '');
  const [orgRera, setOrgRera] = useState(activeTenant?.reraNumber || '');
  const [orgGstin, setOrgGstin] = useState(activeTenant?.gstin || '');

  // User Profile Form State
  const [userName, setUserName] = useState(savedProfile?.name || 'Developer Admin');
  const [userEmail, setUserEmail] = useState(savedProfile?.email || 'admin@builder.com');
  const [userPhone, setUserPhone] = useState(sanitizePhoneInput(savedProfile?.phone || '9123456789'));
  const [userAvatar, setUserAvatar] = useState(savedProfile?.avatar || '');
  const [userAddress, setUserAddress] = useState(savedProfile?.address || 'Corporate Office, Sector 42, Gurugram');

  const [isSavedSuccess, setIsSavedSuccess] = useState(false);
  const [formValidationError, setFormValidationError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSaveOrganization = (e: React.FormEvent) => {
    e.preventDefault();
    setFormValidationError(null);

    const orgPhoneRes = validatePhone(orgPhone, { required: false, label: 'Corporate phone' });
    if (!orgPhoneRes.valid) {
      setFormValidationError(orgPhoneRes.error || 'Invalid corporate phone number.');
      return;
    }
    const orgEmailRes = validateEmail(orgEmail, { required: false, label: 'Official corporate email' });
    if (!orgEmailRes.valid) {
      setFormValidationError(orgEmailRes.error || 'Invalid corporate email.');
      return;
    }
    const userPhoneRes = validatePhone(userPhone, { required: false, label: 'Direct phone number' });
    if (!userPhoneRes.valid) {
      setFormValidationError(userPhoneRes.error || 'Invalid direct phone number.');
      return;
    }
    const userEmailRes = validateEmail(userEmail, { required: true, label: 'Account email' });
    if (!userEmailRes.valid) {
      setFormValidationError(userEmailRes.error || 'Invalid account email.');
      return;
    }

    // 1. Update Active Tenant in App Context
    const updatedTenant: Tenant = {
      ...activeTenant,
      name: orgName.trim() || activeTenant.name,
      logo: orgLogo,
      address: orgAddress,
      contactPhone: orgPhone,
      contactEmail: orgEmail,
      reraNumber: orgRera,
      gstin: orgGstin,
    };
    setActiveTenant(updatedTenant);

    // Persist to local storage
    localStorage.setItem('propsales_active_tenant', JSON.stringify(updatedTenant));

    // 2. Update User Profile in Local Storage
    const updatedProfile = {
      ...savedProfile,
      name: userName,
      email: userEmail,
      phone: userPhone,
      avatar: userAvatar,
      address: userAddress,
      tenant_name: orgName.trim()
    };
    localStorage.setItem('propsales_user_profile', JSON.stringify(updatedProfile));

    addNotification({
      title: 'Organization Profile Updated',
      message: `${orgName} details & logo updated successfully.`,
      type: 'system_auth'
    });

    setIsSavedSuccess(true);
    setTimeout(() => {
      setIsSavedSuccess(false);
      onClose();
    }, 1200);
  };

  return createPortal(
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-2xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200">

        {/* Modal Header */}
        <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-brand-600/10 text-brand-600 dark:text-brand-400 border border-brand-500/20 flex items-center justify-center font-bold shadow-inner">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white tracking-tight">
                Organization & User Profile
              </h3>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Manage builder organization branding, contact info & profile settings
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 dark:border-slate-800 bg-slate-100/50 dark:bg-slate-950/50 px-6 pt-3">
          <button
            onClick={() => setActiveTab('org')}
            className={`px-4 py-2.5 text-xs font-bold border-b-2 flex items-center gap-2 transition cursor-pointer ${activeTab === 'org'
                ? 'border-brand-600 text-brand-600 dark:text-brand-400 font-extrabold'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
          >
            <Building2 className="w-4 h-4" />
            <span>Organization Profile</span>
          </button>
          <button
            onClick={() => setActiveTab('user')}
            className={`px-4 py-2.5 text-xs font-bold border-b-2 flex items-center gap-2 transition cursor-pointer ${activeTab === 'user'
                ? 'border-brand-600 text-brand-600 dark:text-brand-400 font-extrabold'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
          >
            <UserIcon className="w-4 h-4" />
            <span>User Account & Role</span>
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSaveOrganization} className="flex-1 overflow-y-auto p-6 space-y-6">

          {formValidationError && (
            <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-bold">
              {formValidationError}
            </div>
          )}

          {isSavedSuccess && (
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center gap-3 animate-in fade-in">
              <Check className="w-5 h-5 stroke-[3] shrink-0" />
              <p className="text-xs font-bold">Organization & Profile changes saved successfully!</p>
            </div>
          )}

          {activeTab === 'org' ? (
            <>
              {/* Organization Logo Section */}
              <div className="space-y-3">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                  Organization Logo
                </label>

                <div className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                  <div className="w-16 h-16 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-1 flex items-center justify-center overflow-hidden shrink-0 shadow-sm">
                    {orgLogo ? (
                      <img src={orgLogo} alt="Org Logo" className="w-full h-full object-contain rounded-xl" />
                    ) : (
                      <Building2 className="w-8 h-8 text-brand-500" />
                    )}
                  </div>

                  <div className="flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="px-3 py-1.5 rounded-xl bg-brand-600 text-white text-xs font-bold cursor-pointer hover:bg-brand-500">
                        Upload Logo File
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            try {
                              const res = await apiService.uploadOrgLogo(file, activeTenant?.id);
                              if (res?.logo_url || res?.cdn_url) {
                                setOrgLogo(resolveCdnAssetUrl(res.logo_url || res.cdn_url));
                              }
                            } catch (err) {
                              console.error('Org logo upload failed:', err);
                              setFormValidationError('Failed to store logo image in database.');
                            }
                            e.target.value = '';
                          }}
                        />
                      </label>
                      {orgLogo && (
                        <button
                          type="button"
                          onClick={() => setOrgLogo('')}
                          className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-500 hover:text-rose-500 cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <input
                      type="url"
                      value={orgLogo}
                      onChange={(e) => setOrgLogo(e.target.value)}
                      placeholder="Upload file above or paste uploaded image URL..."
                      className="w-full px-3 py-2 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                </div>
              </div>

              {/* Organization Name & RERA */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-brand-500" />
                    Organization Name
                  </label>
                  <input
                    type="text"
                    required
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    placeholder="e.g. DLF Cybercity Developers"
                    className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold text-slate-900 dark:text-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-amber-500" />
                    RERA Registration No.
                  </label>
                  <input
                    type="text"
                    value={orgRera}
                    onChange={(e) => setOrgRera(e.target.value)}
                    placeholder="e.g. HRERA-PKL-GGM-1092-2024"
                    className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-medium text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Contact Phone & Official Email */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-emerald-500" />
                    Contact Phone Number (10 Digits)
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={orgPhone}
                    onKeyDown={blockNonPhoneKeyDown}
                    onChange={(e) => {
                      setFormValidationError(null);
                      setOrgPhone(sanitizePhoneInput(e.target.value));
                    }}
                    placeholder="9876543210"
                    className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-sky-500" />
                    Official Corporate Email
                  </label>
                  <input
                    type="email"
                    value={orgEmail}
                    onChange={(e) => {
                      setFormValidationError(null);
                      setOrgEmail(e.target.value);
                    }}
                    placeholder="e.g. contact@dlfcybercity.com"
                    className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Address & GSTIN */}
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-rose-500" />
                    Registered Corporate Address
                  </label>
                  <textarea
                    rows={2}
                    value={orgAddress}
                    onChange={(e) => setOrgAddress(e.target.value)}
                    placeholder="Full Corporate Head Office Address..."
                    className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-purple-500" />
                    GSTIN / Tax Registration Number
                  </label>
                  <input
                    type="text"
                    value={orgGstin}
                    onChange={(e) => setOrgGstin(e.target.value)}
                    placeholder="e.g. 07AAAAA0000A1Z5"
                    className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            </>
          ) : (
            <>
              {/* User Profile Tab */}
              <div className="space-y-4">

                {/* User Avatar */}
                <div className="space-y-3">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                    Profile Avatar
                  </label>

                  <div className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                    {userAvatar ? (
                      <img src={resolveCdnAssetUrl(userAvatar)} alt="User Avatar" className="w-14 h-14 rounded-2xl object-cover border border-slate-200 dark:border-slate-700 shadow-sm shrink-0" />
                    ) : (
                      <div className="w-14 h-14 rounded-2xl bg-brand-500/15 border border-brand-500/30 text-brand-600 dark:text-[#00E5FF] flex items-center justify-center font-black text-base shrink-0">
                        {getInitials(userName)}
                      </div>
                    )}

                    <div className="flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="px-3 py-1.5 rounded-xl bg-brand-600 text-white text-xs font-bold cursor-pointer hover:bg-brand-500">
                          Upload Profile Photo
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              try {
                                const res = await apiService.uploadImage(
                                  file,
                                  'user_avatar',
                                  undefined,
                                  activeTenant?.id
                                );
                                if (res?.cdn_url || res?.image_url) {
                                  setUserAvatar(resolveCdnAssetUrl(res.cdn_url || res.image_url));
                                }
                              } catch (err) {
                                console.error('User avatar upload failed:', err);
                                setFormValidationError('Failed to store avatar image in database.');
                              }
                              e.target.value = '';
                            }}
                          />
                        </label>
                        {userAvatar && (
                          <button
                            type="button"
                            onClick={() => setUserAvatar('')}
                            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-500 hover:text-rose-500 cursor-pointer"
                          >
                            Use Initials
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Name & Phone */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Full Name</label>
                    <input
                      type="text"
                      required
                      value={userName}
                      onChange={(e) => setUserName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold text-slate-900 dark:text-white"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Direct Phone Number (10 Digits)</label>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      value={userPhone}
                      onKeyDown={blockNonPhoneKeyDown}
                      onChange={(e) => {
                        setFormValidationError(null);
                        setUserPhone(sanitizePhoneInput(e.target.value));
                      }}
                      placeholder="9876543210"
                      className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                {/* Email & Role Badge */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Account Email</label>
                    <input
                      type="email"
                      value={userEmail}
                      onChange={(e) => {
                        setFormValidationError(null);
                        setUserEmail(e.target.value);
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">System Role</label>
                    <div className="px-3.5 py-2.5 rounded-xl bg-brand-50 dark:bg-brand-500/10 border border-brand-500/20 text-brand-600 dark:text-brand-400 text-xs font-bold flex items-center gap-2">
                      <Briefcase className="w-4 h-4" />
                      <span className="capitalize">{activeRole.replace('_', ' ')}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Office / Branch Address</label>
                  <input
                    type="text"
                    value={userAddress}
                    onChange={(e) => setUserAddress(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>

              </div>
            </>
          )}

          {/* Modal Footer Buttons */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-extrabold text-xs shadow-lg shadow-brand-500/30 flex items-center gap-2 transition cursor-pointer"
            >
              <Save className="w-4 h-4" />
              Save Changes
            </button>
          </div>

        </form>

      </div>
    </div>,
    document.body
  );
};
