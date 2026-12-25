'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  UserRole,
  SalesExecutiveRole,
  SalesExecutive,
  Tenant,
  User,
  Project,
  Flat,
  Lead,
  LeadScoreCategory,
  LeadQuote,
  SiteVisitBooking,
  LeadStatus,
  ProjectDocument,
  WidgetConfig,
  FlatConfig,
  AppNotification
} from '../types';
import { SubscriptionPlanId, PaymentTransaction, PaymentRegion } from '../types/payment';
import { supabase } from '../lib/supabase';
import { apiService, getActiveTenantUUID, clearApiCache, resolveCdnAssetUrl, toStoredCdnPath } from '../lib/api';
import { logStep } from '../lib/logger';

interface AppContextType {
  darkMode: boolean;
  toggleDarkMode: () => void;
  activeRole: UserRole;
  setActiveRole: (role: UserRole) => void;
  activeTenant: Tenant;
  setActiveTenant: (tenant: Tenant) => void;
  tenants: Tenant[];
  activeProject: Project;
  setActiveProject: (project: Project) => void;
  projects: Project[];
  flats: Flat[];
  leads: Lead[];
  leadQuotes: LeadQuote[];
  bookings: SiteVisitBooking[];
  salesExecutives: SalesExecutive[];
  addSalesExecutive: (execData: Partial<SalesExecutive>) => Promise<SalesExecutive> | SalesExecutive;
  updateSalesExecutive: (execId: string, updatedData: Partial<SalesExecutive>) => void;
  removeSalesExecutive: (execId: string) => void;
  assignSalesExecRole: (execId: string, role: SalesExecutiveRole, systemRole?: UserRole) => void;

  // Payment & Subscription State
  isPaymentModalOpen: boolean;
  selectedPlanForPayment: SubscriptionPlanId;
  openPaymentModal: (plan?: SubscriptionPlanId) => void;
  closePaymentModal: () => void;
  activeSubscription: {
    planId: SubscriptionPlanId;
    planName: string;
    status: string;
    validUntil: string;
    region: PaymentRegion;
  };
  transactions: PaymentTransaction[];
  addTransaction: (tx: PaymentTransaction) => void;
  
  // 1-Month Free Trial, 7-Day Grace Export & Upgrade Paywall State
  trialDaysRemaining: number;
  graceDaysRemaining: number;
  trialPhase: 'paid' | 'active' | 'grace_export' | 'revoked';
  isTrialActive: boolean;
  isTrialExpired: boolean;
  isPaidSubscriber: boolean;
  simulatedTrialDays: number | null;
  setSimulatedTrialDays: (days: number | null) => void;
  canViewAdminDashboard: boolean;
  toggleExecDashboardAccess: (execId: string, allowed: boolean) => Promise<void>;
  markLeadContacted: (leadId: string, payload?: { channel?: string; note?: string }) => Promise<void>;
  logQuoteShared: (leadId: string, payload: { quoteId?: string; quoteRef?: string; channel: string }) => Promise<void>;
  exportWorkspaceData: () => Promise<any>;
  sendTrialReminderEmail: () => Promise<any>;
  
  // Actions
  addNewLead: (newLead: Partial<Lead>) => Promise<Lead> | Lead;
  bulkUploadLeads: (file: File) => Promise<{
    uploaded_count: number;
    inserted_count: number;
    updated_count: number;
    skipped_count: number;
    errors: { row: number; name: string; reason: string }[];
  }>;
  createSiteVisitBooking: (booking: Partial<SiteVisitBooking>) => Promise<SiteVisitBooking> | SiteVisitBooking;
  updateSiteVisitBooking: (bookingId: string, updates: Partial<SiteVisitBooking>) => Promise<void>;
  rescheduleSiteVisitBooking: (bookingId: string, newDate: string, newTime: string) => Promise<void>;
  cancelSiteVisitBooking: (bookingId: string, reason?: string) => Promise<void>;
  deleteSiteVisitBooking: (bookingId: string) => void;
  assignSalesExecToBooking: (bookingId: string, execName: string, execId?: string) => void;
  updateLeadStatus: (leadId: string, status: LeadStatus) => void;
  updateLeadDetails: (leadId: string, updates: Partial<Lead>) => Promise<void>;
  deleteLead: (leadId: string) => void;
  createLeadQuote: (
    leadId: string,
    payload: {
      projectId?: string;
      unitId?: string;
      unitNumber?: string;
      config?: string;
      quotedPriceLakhs: number;
      discountLakhs?: number;
      tokenAmountLakhs?: number;
      paymentPlan?: string;
      validUntil?: string;
      notes?: string;
      reserveUnit?: boolean;
      nextStatus?: LeadStatus;
    }
  ) => Promise<LeadQuote | null>;
  convertLeadToBuyer: (
    leadId: string,
    payload: {
      dealValueLakhs?: number;
      unitId?: string;
      unitNumber?: string;
      tokenAmountLakhs?: number;
      paymentMode?: string;
      closingNotes?: string;
      markUnitSold?: boolean;
    }
  ) => Promise<boolean>;
  assignSalesExec: (leadId: string, salesExecId: string, salesExecName: string) => void;
  addSalesNote: (leadId: string, noteText: string, authorName: string) => void;
  addDocumentToProject: (projectId: string, doc: Partial<ProjectDocument>) => void;
  removeDocumentFromProject: (projectId: string, docId: string) => void;
  addNewProject: (projectData: Partial<Project>) => Promise<Project> | Project;
  updateProject: (projectId: string, updatedData: Partial<Project>) => void;
  deleteProject: (projectId: string) => void;
  addFlat: (flatData: Partial<Flat>) => Promise<Flat> | Flat;
  bulkUploadFlats: (file: File) => Promise<{
    uploaded_count: number;
    inserted_count: number;
    updated_count: number;
    skipped_count: number;
    errors: { row: number; unit: string; reason: string }[];
  }>;
  updateFlat: (flatId: string, updatedData: Partial<Flat>) => Promise<void>;
  deleteFlat: (flatId: string) => void;
  widgetConfig: WidgetConfig;
  updateWidgetConfig: (config: Partial<WidgetConfig>) => Promise<WidgetConfig>;
  isAuthenticated: boolean;
  isAuthChecking: boolean;
  logout: () => void;
  notifications: AppNotification[];
  addNotification: (notifData: Partial<AppNotification>) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  notificationCount: number;
  clearNotifications: () => void;
  reloadTenantData: () => Promise<void>;
  fetchInitialData: () => Promise<void>;
  currentUser: User | null;
  isLeadsLoading: boolean;
  isBookingsLoading: boolean;
  isWorkspaceTransitioning: boolean;
  setIsWorkspaceTransitioning: (val: boolean) => void;
  triggerWorkspaceTransition: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const defaultEmptyProject: Project = {
  id: '',
  tenantId: '',
  name: 'No Active Project',
  tagline: 'Create a project to start adding inventory & managing sales.',
  location: '',
  city: '',
  reraId: 'N/A',
  status: 'Under Construction',
  totalUnits: 0,
  availableUnits: 0,
  priceRange: '₹0.00 Cr',
  minPriceLakhs: 0,
  maxPriceLakhs: 0,
  possessionDate: '',
  amenities: [],
  nearbyHighlights: { schools: [], hospitals: [], metro: [] },
  banks: [],
  galleryImages: [],
  documents: [],
  faqs: []
};

const formatDbFlat = (f: any, projectName = 'Project Unit'): Flat => ({
  id: f.id,
  projectId: f.project_id,
  projectName,
  unitNumber: f.unit_number,
  tower: f.tower,
  floor: f.floor,
  config: f.config,
  areaSqFt: Number(f.area_sq_ft),
  priceLakhs: Number(f.price_lakhs),
  facing: f.facing,
  balconies: f.balconies,
  parkingSpots: f.parking_spots,
  view: f.view_type || 'Garden View',
  possessionDate: f.possession_date ? new Date(f.possession_date).toISOString().split('T')[0] : 'Dec 2026',
  status: f.status,
  images: Array.isArray(f.images) && f.images.length > 0 ? f.images.map((u: string) => resolveCdnAssetUrl(u)) : [],
  floorPlanUrl: resolveCdnAssetUrl(f.floor_plan_url) || 'https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=800&q=80',
});

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('propsales_theme') !== 'light';
    }
    return true;
  });
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const savedProfile = localStorage.getItem('propsales_user_profile');
      const storedTenantId = localStorage.getItem('propsales_active_tenant_id');
      if (savedProfile || storedTenantId) {
        return true;
      }
    }
    return false;
  });
  const [isAuthChecking, setIsAuthChecking] = useState<boolean>(true);
  const [activeRole, setActiveRoleState] = useState<UserRole>(() => {
    if (typeof window !== 'undefined') {
      const sessionSaved = sessionStorage.getItem('propsales_active_role');
      if (sessionSaved && ['builder_admin', 'sales_exec', 'super_admin', 'buyer'].includes(sessionSaved)) {
        return sessionSaved as UserRole;
      }
      const saved = localStorage.getItem('propsales_active_role');
      if (saved && ['builder_admin', 'sales_exec', 'super_admin', 'buyer'].includes(saved)) {
        return saved as UserRole;
      }
    }
    return 'builder_admin';
  });

  const setActiveRole = (role: UserRole) => {
    setActiveRoleState(role);
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('propsales_active_role', role);
      localStorage.setItem('propsales_active_role', role);
      localStorage.setItem('propsales_last_active_time', String(Date.now()));
    }
  };
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [activeTenant, setActiveTenantState] = useState<Tenant>(() => {
    if (typeof window !== 'undefined') {
      const savedProfile = localStorage.getItem('propsales_user_profile');
      const storedTenantId = localStorage.getItem('propsales_active_tenant_id');
      if (savedProfile) {
        try {
          const p = JSON.parse(savedProfile);
          let rawName = p.tenant_name || p.companyName;
          if (!rawName || rawName.includes("'s Workspace")) {
            rawName = 'Builder Workspace';
          }
          if (p.tenant_id || storedTenantId) {
            return {
              id: p.tenant_id || storedTenantId,
              name: rawName,
              logo: '',
              plan: 'Starter',
              status: 'Trialing',
              totalProjects: 0,
              totalLeads: 0,
              monthlyConversations: 0,
              maxConversations: 5000,
              memberCount: 1,
              joinedDate: new Date().toISOString().split('T')[0]
            };
          }
        } catch {}
      }
    }
    return {
      id: '',
      name: 'Builder Workspace',
      logo: '',
      plan: 'Starter',
      status: 'Trialing',
      totalProjects: 0,
      totalLeads: 0,
      monthlyConversations: 0,
      maxConversations: 5000,
      memberCount: 1,
      joinedDate: new Date().toISOString().split('T')[0]
    };
  });
  
  const [projects, setProjects] = useState<Project[]>([]);
  const loadedProjectsRef = React.useRef<Project[]>([]);
  const [activeProject, setActiveProjectState] = useState<Project>(defaultEmptyProject);

  const setActiveProject: React.Dispatch<React.SetStateAction<Project>> = (value) => {
    setActiveProjectState(prev => {
      const next = typeof value === 'function' ? (value as (p: Project) => Project)(prev) : value;
      if (typeof window !== 'undefined' && next?.id && next.id !== 'none') {
        localStorage.setItem('propsales_active_project_id', next.id);
      }
      return next;
    });
  };
  const [flats, setFlats] = useState<Flat[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [leadQuotes, setLeadQuotes] = useState<LeadQuote[]>([]);
  const [isLeadsLoading, setIsLeadsLoading] = useState<boolean>(true);
  const [isBookingsLoading, setIsBookingsLoading] = useState<boolean>(true);
  const [bookings, setBookings] = useState<SiteVisitBooking[]>([]);
  const [salesExecutives, setSalesExecutives] = useState<SalesExecutive[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const unreadCount = notifications.filter(n => !n.read).length;

  const addNotification = (notifData: Partial<AppNotification>) => {
    const newNotif: AppNotification = {
      id: notifData.id || `notif-${Date.now()}`,
      tenantId: activeTenant?.id,
      title: notifData.title || 'System Event',
      message: notifData.message || '',
      type: notifData.type || 'system_auth',
      read: false,
      targetId: notifData.targetId,
      linkPath: notifData.linkPath,
      createdAt: notifData.createdAt || new Date().toISOString()
    };
    setNotifications(prev => [newNotif, ...prev]);
    apiService.createNotification(newNotif, activeTenant?.id).catch(() => null);
  };

  const markNotificationRead = (id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    apiService.markNotificationRead(id).catch(() => null);
  };

  const markAllNotificationsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    apiService.markAllNotificationsRead(activeTenant?.id).catch(() => null);
  };

  const clearNotifications = () => {
    markAllNotificationsRead();
  };


  const [widgetConfig, setWidgetConfig] = useState<WidgetConfig>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('propsales_widget_config') || 
                    localStorage.getItem('propsales_widget_config_global') || 
                    localStorage.getItem('propsales_widget_config_saved');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch (e) {}
      }
    }
    return {
      themeColor: 'brand',
      position: 'bottom-right',
      agentName: 'PropOS',
      greetingText: 'Hello! Looking for your dream property?',
      primaryHex: '#0284c7',
      enabledFeatures: {
        chat: true,
        voice: true,
        recommend: true,
        compare: true,
        booking: true
      }
    };
  });

  // --------------------------------------------------------------------------
  // ENTERPRISE STAGED DATA LOADING PIPELINE
  // Phase 1: Essential Dashboard & Widget Data (Non-blocking overlay phase)
  // Phase 2: Lazy Secondary Page Hydration (Background async load)
  // --------------------------------------------------------------------------

  const clearSessionAndData = (clearStorage: boolean = true, preserveBuyerShowcase: boolean = false) => {
    if (typeof window !== 'undefined' && clearStorage) {
      const localKeys = [
        'propsales_auth_token',
        'propsales_user_profile',
        'propsales_active_tenant_id',
        'propsales_active_role',
        'propsales_active_tab',
        'propsales_show_landing',
        'propsales_last_active_time',
        'propsales_simulated_trial_days',
        'propsales_is_paid_subscriber',
        'propsales_is_paid',
      ];
      localKeys.forEach((k) => localStorage.removeItem(k));
      sessionStorage.removeItem('propsales_show_landing');
      sessionStorage.removeItem('propsales_active_role');
      sessionStorage.removeItem('propsales_active_tab');
    }
    clearApiCache();
    setTenants([]);
    setActiveTenantState({
      id: '',
      name: '',
      logo: '',
      plan: 'Starter',
      status: 'Trialing',
      totalProjects: 0,
      totalLeads: 0,
      monthlyConversations: 0,
      maxConversations: 0,
      memberCount: 0,
      joinedDate: ''
    });
    setProjects([]);
    setActiveProject(defaultEmptyProject);
    setFlats([]);
    setLeads([]);
    setLeadQuotes([]);
    setBookings([]);
    setSalesExecutives([]);
    setNotifications([]);
    setTransactions([]);
    setIsPaidState(false);
    setSimulatedTrialDaysState(null);
    if (!preserveBuyerShowcase) {
      setActiveRoleState('builder_admin');
    }
    setIsLeadsLoading(false);
    setIsBookingsLoading(false);
    setIsAuthenticated(false);
    setIsWorkspaceTransitioning(false);
  };

  const logout = () => {
    logStep('auth.logout_state_reset');
    clearSessionAndData(true, false);
  };

  const loadPhase1EssentialData = async (tenantId: string): Promise<boolean> => {
    try {
      const savedProfileStr = typeof window !== 'undefined' ? localStorage.getItem('propsales_user_profile') : null;
      const authToken = typeof window !== 'undefined' ? localStorage.getItem('propsales_auth_token') : null;
      let savedProfile: any = null;
      try { if (savedProfileStr) savedProfile = JSON.parse(savedProfileStr); } catch {}

      const { data: { session } } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
      const hasSession = Boolean(session?.user || savedProfile || authToken);
      const isBuyerQuery = typeof window !== 'undefined' && window.location.search.includes('role=buyer');

      if (!hasSession || !tenantId) {
        logStep('session.no_active_auth_skip_data', { hasSession, hasTenantId: Boolean(tenantId), isBuyerQuery });
        if (isBuyerQuery) {
          apiService
            .getWidgetConfig(tenantId || undefined)
            .then(dbCfg => {
              if (dbCfg && typeof dbCfg === 'object' && dbCfg.themeColor) {
                setWidgetConfig(prev => ({ ...prev, ...dbCfg }));
              }
            })
            .catch(() => {});
        }
        clearSessionAndData(true, isBuyerQuery);
        return false;
      }

      logStep('session.load_phase1_start', { tenantId });

      // Execute Phase 1 essential calls concurrently in parallel
      const [dbTenants, dbProjects, dbWidgetConfig, , serverTrial] = await Promise.all([
        apiService.getTenantDetails(tenantId).catch(() => null),
        apiService.getProjects(tenantId).catch(() => null),
        apiService.getWidgetConfig(tenantId).catch(() => null),
        apiService.getDashboardMetrics(tenantId).catch(() => null),
        apiService.getTrialStatus(tenantId, savedProfile?.email).catch(() => null)
      ]);

      if (dbTenants && dbTenants.length > 0) {
        const formattedTenants: Tenant[] = dbTenants.map((t: any) => {
          let resolvedName = t.name || savedProfile?.tenant_name || 'Builder Workspace';
          if (resolvedName.includes("'s Workspace")) resolvedName = 'Builder Workspace';
          return {
            id: t.id,
            name: resolvedName,
            logo: resolveCdnAssetUrl(t.logo_url) || '',
            plan: t.plan || 'Starter',
            status: serverTrial?.status || t.status || 'Trialing',
            totalProjects: t.total_projects || 0,
            totalLeads: t.total_leads || 0,
            monthlyConversations: t.monthly_conversations || 0,
            maxConversations: t.max_conversations || 5000,
            memberCount: t.member_count || 1,
            joinedDate: t.joined_date ? new Date(t.joined_date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
            address: t.address || '',
            contactPhone: t.contact_phone || t.contactPhone || '',
            contactEmail: t.contact_email || t.contactEmail || '',
            gstin: t.gstin || '',
            trial_days_remaining: serverTrial?.trial_days_remaining ?? t.trial_days_remaining ?? 30,
            trial_status: serverTrial?.trial_phase || t.trial_status || 'active',
            grace_days_remaining: serverTrial?.grace_days_remaining ?? 7,
            is_paid_server: Boolean(serverTrial?.is_paid)
          };
        });
        setTenants(formattedTenants);
        setActiveTenantState(formattedTenants[0]);
        if (serverTrial?.is_paid) {
          setIsPaidState(true);
        }
        setIsAuthenticated(true);
      } else if (session?.user || savedProfile) {
        let userTenantName = session?.user?.user_metadata?.tenant_name || savedProfile?.tenant_name || savedProfile?.companyName || 'Builder Workspace';
        const userTenant: Tenant = {
          id: tenantId || session?.user?.user_metadata?.tenant_id || savedProfile?.tenant_id || crypto.randomUUID(),
          name: userTenantName,
          logo: '',
          plan: 'Starter',
          status: 'Trialing',
          totalProjects: 0,
          totalLeads: 0,
          monthlyConversations: 0,
          maxConversations: 5000,
          memberCount: 1,
          joinedDate: new Date().toISOString().split('T')[0]
        };
        setTenants([userTenant]);
        setActiveTenantState(userTenant);
        setIsAuthenticated(true);
      } else {
        clearSessionAndData(true);
        return false;
      }

      if (dbProjects && dbProjects.length > 0) {
        const formattedProjects: Project[] = dbProjects.map((p: any) => {
          const parsedHighlights = (() => {
            try {
              if (typeof p.nearby_highlights === 'string') return JSON.parse(p.nearby_highlights);
              if (p.nearby_highlights && typeof p.nearby_highlights === 'object') return p.nearby_highlights;
            } catch {}
            return { schools: [], hospitals: [], metro: [] };
          })();
          return {
            id: p.id,
            tenantId: p.tenant_id,
            name: p.name,
            propertyType: parsedHighlights.propertyType || 'Flats / Apartments',
            characteristics: parsedHighlights.characteristics || undefined,
            tagline: p.tagline || '',
            location: p.location,
            city: p.city,
            pincode: p.pincode || '',
            reraId: p.rera_id || '',
            status: p.status,
            totalUnits: p.total_units || 0,
            availableUnits: p.available_units || 0,
            priceRange: p.price_range_str || (Number(p.min_price_lakhs) > 0 || Number(p.max_price_lakhs) > 0 ? `₹${p.min_price_lakhs}L - ₹${p.max_price_lakhs}L` : ''),
            minPriceLakhs: Number(p.min_price_lakhs || 0),
            maxPriceLakhs: Number(p.max_price_lakhs || 0),
            possessionDate: p.possession_date ? new Date(p.possession_date).toISOString().split('T')[0] : (parsedHighlights.possessionLabel || ''),
            amenities: typeof p.amenities === 'string' ? JSON.parse(p.amenities) : p.amenities || [],
            nearbyHighlights: {
              schools: parsedHighlights.schools || [],
              hospitals: parsedHighlights.hospitals || [],
              metro: parsedHighlights.metro || [],
              ...parsedHighlights,
            },
            galleryImages: (() => {
              const parsed = typeof p.gallery_images === 'string' ? JSON.parse(p.gallery_images) : p.gallery_images;
              return Array.isArray(parsed) && parsed.length > 0
                ? parsed.map((img: string) => resolveCdnAssetUrl(img)).filter(Boolean)
                : [];
            })(),
            banks: (() => {
              try {
                if (typeof p.banks === 'string') return JSON.parse(p.banks);
                if (Array.isArray(p.banks)) return p.banks;
              } catch {}
              return [];
            })(),
            documents: [],
            faqs: typeof p.faqs === 'string' ? JSON.parse(p.faqs) : Array.isArray(p.faqs) ? p.faqs : []
          };
        });
        loadedProjectsRef.current = formattedProjects;
        setProjects(formattedProjects);
        const savedProjId = typeof window !== 'undefined' ? localStorage.getItem('propsales_active_project_id') : null;
        const restoredProj = (savedProjId && formattedProjects.find(p => String(p.id) === String(savedProjId))) || formattedProjects[0];
        setActiveProjectState(restoredProj);
        if (typeof window !== 'undefined' && restoredProj?.id) {
          localStorage.setItem('propsales_active_project_id', restoredProj.id);
        }
      } else {
        loadedProjectsRef.current = [];
        setProjects([]);
        setActiveProjectState(defaultEmptyProject);
      }

      if (dbWidgetConfig && typeof dbWidgetConfig === 'object' && dbWidgetConfig.themeColor) {
        setWidgetConfig(prev => {
          const merged = { ...prev, ...dbWidgetConfig };
          try {
            if (typeof window !== 'undefined') {
              localStorage.setItem('propsales_widget_config_global', JSON.stringify(merged));
              localStorage.setItem(`propsales_widget_config_${tenantId}`, JSON.stringify(merged));
            }
          } catch {}
          return merged;
        });
      }
      logStep('session.load_phase1_complete', { tenantId, projectCount: dbProjects?.length || 0 });
      return true;
    } catch (err) {
      logStep('session.load_phase1_error', { error: String(err) }, 'ERROR');
      clearSessionAndData(false);
      return false;
    } finally {
      setIsAuthChecking(false);
    }
  };

  const loadPhase2SecondaryData = async (tenantId: string) => {
    logStep('session.load_phase2_start', { tenantId });
    setIsLeadsLoading(true);
    setIsBookingsLoading(true);

    // Fire leads & quotes hydration asynchronously & independently for instant rendering
    Promise.all([
      apiService.getLeads(tenantId).catch(() => null),
      apiService.getLeadQuotes(tenantId).catch(() => ({ quotes: [], timelineByLead: {} })),
    ]).then(([dbLeads, quoteData]) => {
      logStep('session.load_phase2_leads', { tenantId, count: dbLeads?.length || 0, quotes: quoteData?.quotes?.length || 0 });
      const fetchedQuotes: LeadQuote[] = Array.isArray(quoteData?.quotes) ? quoteData.quotes : [];
      const timelineByLead: Record<string, any[]> = quoteData?.timelineByLead || {};
      setLeadQuotes(fetchedQuotes);

      const parseBudgetLakhsLocal = (rawVal: any, strVal?: string): number => {
        if (rawVal !== undefined && rawVal !== null && !Number.isNaN(Number(rawVal)) && Number(rawVal) > 0) {
          return Number(rawVal);
        }
        const text = String(strVal || '').trim();
        const match = text.replace(/,/g, '').match(/[\d]+(?:\.\d+)?/);
        if (match) {
          const num = parseFloat(match[0]);
          if (text.toLowerCase().includes('cr')) return Math.round(num * 100 * 100) / 100;
          return num;
        }
        return 120;
      };

      if (dbLeads && dbLeads.length > 0) {
        const formattedLeads: Lead[] = dbLeads.map((l: any) => {
          const matchedProj = projects.find(p => String(p.id) === String(l.project_id) || p.name === l.project_name);
          const resolvedProjName = l.project_name || (matchedProj ? matchedProj.name : (activeProject?.name && activeProject.name !== 'No Active Project' ? activeProject.name : 'Main Project'));
          return {
            id: l.id,
            tenantId: l.tenant_id,
            projectId: l.project_id || (matchedProj ? matchedProj.id : ''),
            projectName: resolvedProjName,
            name: l.name,
            phone: l.phone,
            email: l.email || '',
            budget: l.budget_range_str || '₹1.20Cr - ₹1.50Cr',
            budgetLakhs: parseBudgetLakhsLocal(l.budget_lakhs, l.budget_range_str),
            preferredConfig: l.preferred_config || '3 BHK',
            timeline: l.timeline || 'Immediate',
            loanRequired: l.loan_required ?? true,
            useType: l.use_type || 'Self Use',
            leadScore: l.lead_score || 'HOT',
            scoreReason: l.score_reason || '',
            source: l.source || 'AI Web Widget',
            status: l.status,
            assignedSalesExecId: l.assigned_sales_exec_id || l.assigned_sales_exec_id || '',
            assignedSalesExecName: l.assigned_sales_exec_name || l.assigned_sales_exec || '',
            visitDate: l.visit_date || '',
            conversationSummary: l.conversation_summary || '',
            chatHistory: [],
            voiceTranscripts: [],
            timelineEvents: timelineByLead[l.id] || [],
            notes: [],
            createdAt: l.created_at
          };
        });
        setLeads(formattedLeads);
      } else {
        setLeads([]);
      }
      setIsLeadsLoading(false);
    }).catch(err => {
      console.warn('Lead async fetch notice:', err);
      setIsLeadsLoading(false);
    });

    try {
      // Execute remaining Phase 2 secondary page data concurrently in parallel
      const [dbDocs, dbFlats, dbExecsLeader, dbExecsList, dbBookings, dbNotifications] = await Promise.all([
        apiService.getProjectDocuments(tenantId).catch(() => null),
        apiService.getFlats(tenantId).catch(() => null),
        apiService.getExecutiveLeaderboard(tenantId).catch(() => null),
        apiService.getSalesExecutives(tenantId).catch(() => null),
        apiService.getSiteVisitBookings(tenantId).catch(() => null),
        apiService.getNotifications(tenantId).catch(() => null),
        apiService.getLeadChannelAnalytics(tenantId).catch(() => null)
      ]);

      // Hydrate Project Documents
      if (dbDocs && dbDocs.length > 0) {
        setProjects(prevProjects => {
          const updatedProjects = prevProjects.map(p => {
            const pDocs = dbDocs.filter((d: any) => !d.project_id || String(d.project_id) === String(p.id));
            const docList: ProjectDocument[] = pDocs.map((d: any) => ({
              id: d.id,
              projectId: d.project_id || p.id,
              name: d.title || d.name || d.filename,
              category: d.category || 'Brochure',
              fileSize:
                d.file_size_str ||
                (typeof d.file_size === 'number' && d.file_size > 0
                  ? `${(d.file_size / (1024 * 1024)).toFixed(2)} MB`
                  : '0.10 MB'),
              uploadDate: d.updated_at
                ? new Date(d.updated_at).toISOString().split('T')[0]
                : d.created_at
                ? new Date(d.created_at).toISOString().split('T')[0]
                : new Date().toISOString().split('T')[0],
              status: d.status || 'Indexed',
              vectorChunks: d.chunk_count ?? d.vector_chunks_count ?? 0,
            }));
            return { ...p, documents: docList };
          });
          setActiveProject(curr => updatedProjects.find(u => u.id === curr?.id) || curr);
          return updatedProjects;
        });
      }

      // Hydrate Inventory Flats
      if (dbFlats && dbFlats.length > 0) {
        const formattedFlats: Flat[] = dbFlats.map((f: any) => formatDbFlat(f));
        setFlats(formattedFlats);
      } else {
        setFlats([]);
      }



      // Hydrate Sales Executives
      const rawExecs = (dbExecsLeader && dbExecsLeader.length > 0) ? dbExecsLeader : dbExecsList;
      let formattedExecs: SalesExecutive[] = [];
      if (rawExecs && rawExecs.length > 0) {
        formattedExecs = rawExecs.map((e: any) => ({
          id: e.id,
          tenantId: e.tenant_id || tenantId,
          name: e.name,
          email: e.email || `${e.name.toLowerCase().replace(/\s+/g, '.')}@prestige.com`,
          phone: e.phone || '+91 98765 43210',
          role: e.role || 'Sales Executive',
          systemRole: e.systemRole || e.system_role || 'sales_exec',
          avatar: resolveCdnAssetUrl(e.avatar_url || e.avatar) || '',
          status: e.status || 'Active',
          assignedProjects: ['Prestige Grand Pinnacle'],
          dealsClosed: Number(e.deals_closed || e.dealsClosed || 0),
          salesRevenue: typeof e.sales_revenue_cr === 'number' 
            ? `₹${e.sales_revenue_cr.toFixed(2)} Cr` 
            : (e.salesRevenue || '₹0.00 Cr'),
          conversionRate: e.conversion_rate || e.conversionRate || '0%',
          avgResponseTime: e.avg_response_time || e.avgResponseTime || '-',
          badge: e.badge || '',
          canViewAdminDashboard: Boolean(e.canViewAdminDashboard)
        }));
        setSalesExecutives(formattedExecs);
      } else {
        setSalesExecutives([]);
      }

      // Hydrate Bookings
      if (dbBookings && dbBookings.length > 0) {
        const knownProjects = loadedProjectsRef.current.length > 0 ? loadedProjectsRef.current : projects;
        const formattedBookings: SiteVisitBooking[] = dbBookings.map((b: any) => {
          const execId = b.assigned_sales_exec_id || b.assigned_sales_exec;
          const matchedExec = formattedExecs.find(e => e.id === execId || e.name === execId);
          const resolvedExecName = matchedExec
            ? matchedExec.name
            : (b.assigned_sales_exec && b.assigned_sales_exec !== 'Sales Executive' ? b.assigned_sales_exec : 'Sales Executive');
          const matchedProj = knownProjects.find(p => String(p.id) === String(b.project_id));
          const resolvedProjName = b.project_name || matchedProj?.name || knownProjects[0]?.name || 'Active Project';

          return {
            id: b.id,
            tenantId: b.tenant_id,
            leadId: b.lead_id,
            projectId: b.project_id,
            projectName: resolvedProjName,
            buyerName: b.buyer_name,
            buyerPhone: b.buyer_phone,
            buyerEmail: b.buyer_email || '',
            visitDate: b.visit_date,
            visitTime: b.visit_time,
            visitorsCount: b.visitors_count || 1,
            preferredConfig: b.preferred_config || '3 BHK',
            status: b.status,
            bookingType: b.booking_type || 'Manual',
            assignedSalesExec: resolvedExecName,
            assignedSalesExecId: b.assigned_sales_exec_id || (matchedExec ? matchedExec.id : undefined),
            notes: b.notes || '',
            createdAt: b.created_at
          };
        });
        setBookings(formattedBookings);
      } else {
        setBookings([]);
      }

      // Hydrate Notifications
      if (dbNotifications && dbNotifications.length > 0) {
        const formattedNotifications: AppNotification[] = dbNotifications.map((n: any) => ({
          id: n.id,
          tenantId: n.tenant_id,
          title: n.title,
          message: n.message,
          type: n.type || 'system_auth',
          read: !!n.read,
          targetId: n.target_id || '',
          linkPath: n.link_path || '',
          createdAt: n.created_at || new Date().toISOString()
        }));
        setNotifications(formattedNotifications);
      } else {
        setNotifications([]);
      }
      logStep('session.load_phase2_complete', {
        tenantId,
        docsCount: dbDocs?.length || 0,
        flatsCount: dbFlats?.length || 0,
        bookingsCount: dbBookings?.length || 0,
        notificationsCount: dbNotifications?.length || 0,
      });
    } catch (err) {
      logStep('session.load_phase2_error', { tenantId, error: String(err) }, 'WARN');
      console.warn('Phase 2 background load error:', err);
    } finally {
      setIsBookingsLoading(false);
    }
  };

  const loadTenantScopedData = async (tenantId: string) => {
    const authenticated = await loadPhase1EssentialData(tenantId);
    if (!authenticated || !tenantId) {
      return;
    }
    loadPhase2SecondaryData(tenantId).catch(err => console.warn('Phase 2 background load notice:', err));
  };

  useEffect(() => {
    // Safety fallback timer: Ensure loading screen never hangs beyond 1.5 seconds!
    const safetyTimeout = setTimeout(() => {
      setIsAuthChecking(false);
    }, 1500);

    getActiveTenantUUID().then((tenantId: string) => {
      loadTenantScopedData(tenantId).finally(() => {
        clearTimeout(safetyTimeout);
        setIsAuthChecking(false);
      });
    }).catch(() => {
      clearTimeout(safetyTimeout);
      setIsAuthChecking(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      logStep('session.auth_state_changed', { event, hasSession: Boolean(session?.user) });
      if (event === 'SIGNED_OUT') {
        logout();
        setIsAuthChecking(false);
        return;
      }
      const tenantId = session?.user?.user_metadata?.tenant_id || await getActiveTenantUUID();
      loadTenantScopedData(tenantId).finally(() => {
        setIsAuthChecking(false);
      });
    });

    return () => {
      clearTimeout(safetyTimeout);
      subscription.unsubscribe();
    };
  }, []);


  // Payment & Subscription State
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState<boolean>(false);
  const [selectedPlanForPayment, setSelectedPlanForPayment] = useState<SubscriptionPlanId>('starter');
  const [isPaidState, setIsPaidState] = useState<boolean>(false);

  const [simulatedTrialDays, setSimulatedTrialDaysState] = useState<number | null>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('propsales_simulated_trial_days');
      if (stored !== null && stored !== undefined && stored !== '') {
        const val = Number(stored);
        if (!isNaN(val)) return val;
      }
    }
    return null;
  });

  const setSimulatedTrialDays = (days: number | null) => {
    setSimulatedTrialDaysState(days);
    if (typeof window !== 'undefined') {
      if (days === null) {
        localStorage.removeItem('propsales_simulated_trial_days');
      } else {
        localStorage.setItem('propsales_simulated_trial_days', String(days));
      }
    }
  };

  const [activeSubscription, setActiveSubscription] = useState<{
    planId: SubscriptionPlanId;
    planName: string;
    status: string;
    validUntil: string;
    region: PaymentRegion;
  }>({
    planId: 'free_trial' as any,
    planName: 'Free Trial',
    status: 'TRIAL',
    validUntil: '30 Days',
    region: 'india'
  });

  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);

  // Calculate 30-Day Free Trial + 7-Day Data-Export Grace + Permanent Revocation
  const isPaidSubscriber =
    Boolean((activeTenant as any)?.is_paid_server) ||
    (isPaidState && transactions.length > 0 && (activeTenant?.plan as string) !== 'Free Trial' && (activeTenant?.plan as string) !== 'Free Plan');

  const computedTrial = (() => {
    if (isPaidSubscriber) {
      return { phase: 'paid' as const, trialDays: 0, graceDays: 0 };
    }
    if (simulatedTrialDays !== null) {
      if (simulatedTrialDays <= -8) return { phase: 'revoked' as const, trialDays: 0, graceDays: 0 };
      if (simulatedTrialDays <= 0) return { phase: 'grace_export' as const, trialDays: 0, graceDays: Math.max(1, 7 + simulatedTrialDays) };
      return { phase: 'active' as const, trialDays: Math.min(30, simulatedTrialDays), graceDays: 7 };
    }

    const serverPhase = (activeTenant as any)?.trial_status;
    if (serverPhase === 'paid') return { phase: 'paid' as const, trialDays: 0, graceDays: 0 };
    if (serverPhase === 'revoked' || activeTenant?.status === 'Suspended') return { phase: 'revoked' as const, trialDays: 0, graceDays: 0 };
    if (serverPhase === 'grace_export') {
      return { phase: 'grace_export' as const, trialDays: 0, graceDays: (activeTenant as any)?.grace_days_remaining ?? 7 };
    }

    try {
      const joinedStr = activeTenant?.joinedDate || (activeTenant as any)?.joined_date;
      if (!joinedStr) return { phase: 'active' as const, trialDays: 30, graceDays: 7 };
      const joinedDate = new Date(joinedStr);
      const diffMs = Date.now() - joinedDate.getTime();
      const daysPassed = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      if (isNaN(daysPassed) || daysPassed < 0) return { phase: 'active' as const, trialDays: 30, graceDays: 7 };
      if (daysPassed > 37) return { phase: 'revoked' as const, trialDays: 0, graceDays: 0 };
      if (daysPassed >= 30) return { phase: 'grace_export' as const, trialDays: 0, graceDays: Math.max(1, 37 - daysPassed) };
      return { phase: 'active' as const, trialDays: Math.min(30, Math.max(1, 30 - daysPassed)), graceDays: 7 };
    } catch {
      return { phase: 'active' as const, trialDays: 30, graceDays: 7 };
    }
  })();

  const trialPhase = computedTrial.phase;
  const trialDaysRemaining = computedTrial.trialDays;
  const graceDaysRemaining = computedTrial.graceDays;
  const isTrialActive = trialPhase === 'active';
  const isTrialExpired = trialPhase === 'grace_export' || trialPhase === 'revoked';

  const canViewAdminDashboard = (() => {
    if (activeRole === 'builder_admin' || activeRole === 'super_admin') return true;
    if (activeRole !== 'sales_exec') return false;
    try {
      const savedProf = typeof window !== 'undefined' ? localStorage.getItem('propsales_user_profile') : null;
      const prof = savedProf ? JSON.parse(savedProf) : null;
      const match = salesExecutives.find(
        (ex) =>
          (prof?.id && ex.id === prof.id) ||
          (prof?.email && ex.email?.toLowerCase() === String(prof.email).toLowerCase())
      );
      return Boolean(match?.canViewAdminDashboard);
    } catch {
      return false;
    }
  })();

  const openPaymentModal = (planId?: SubscriptionPlanId) => {
    if (planId) {
      setSelectedPlanForPayment(planId);
    }
    setIsPaymentModalOpen(true);
  };

  const closePaymentModal = () => {
    setIsPaymentModalOpen(false);
  };

  const addTransaction = (tx: PaymentTransaction) => {
    setTransactions(prev => [tx, ...prev]);
    setIsPaidState(true);
    if (typeof window !== 'undefined') {
      localStorage.setItem('propsales_is_paid', 'true');
      localStorage.removeItem('propsales_simulated_trial_days');
    }
    setSimulatedTrialDaysState(null);
    const planCap =
      tx.planId === 'enterprise' ? 'Enterprise' : tx.planId === 'growth' ? 'Growth' : 'Starter';
    setActiveSubscription({
      planId: tx.planId,
      planName: tx.planName,
      status: 'ACTIVE',
      validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      region: tx.region
    });
    setActiveTenantState(prev => ({
      ...prev,
      status: 'Active',
      plan: planCap,
      ...( { is_paid_server: true, trial_status: 'paid' } as any),
    }));
    if (activeTenant?.id && !tx.gatewayPaymentId) {
      apiService.activateSubscriptionAfterTrial({
        tenant_id: activeTenant.id,
        email: tx.customerEmail,
        plan_id: tx.planId,
        plan_name: tx.planName,
        amount: tx.amount,
        currency: tx.currency,
        payment_method: tx.paymentMethod,
      }).catch(() => {});
    }
    addNotification({
      title: '💳 Plan Subscription Activated',
      message: `Successfully upgraded workspace plan to ${tx.planName}.`,
      type: 'system_auth',
      linkPath: 'b_subscription'
    });
  };



  const addNewProject = async (projectData: Partial<Project>): Promise<Project> => {
    const minP = projectData.minPriceLakhs ?? 0;
    const maxP = projectData.maxPriceLakhs ?? 0;
    const pRange = projectData.priceRange || (minP > 0 || maxP > 0 ? `₹${minP}L - ₹${maxP}L` : '');
    const mergedHighlights = {
      ...(projectData.nearbyHighlights || { schools: [], hospitals: [], metro: [] }),
      ...(projectData.propertyType ? { propertyType: projectData.propertyType } : {}),
      ...(projectData.characteristics ? { characteristics: projectData.characteristics } : {}),
    };

    const tempId = `proj-${Date.now()}`;
    const newProj: Project = {
      id: tempId,
      tenantId: activeTenant.id,
      name: projectData.name || '',
      propertyType: projectData.propertyType || 'Flats / Apartments',
      characteristics: projectData.characteristics,
      tagline: projectData.tagline || '',
      location: projectData.location || '',
      city: projectData.city || '',
      reraId: projectData.reraId || '',
      status: projectData.status || 'Under Construction',
      totalUnits: projectData.totalUnits ?? 0,
      availableUnits: projectData.availableUnits ?? 0,
      priceRange: pRange,
      minPriceLakhs: minP,
      maxPriceLakhs: maxP,
      possessionDate: projectData.possessionDate || '',
      amenities: projectData.amenities || [],
      nearbyHighlights: mergedHighlights,
      banks: projectData.banks || [],
      galleryImages: projectData.galleryImages || [],
      documents: projectData.documents || [],
      faqs: projectData.faqs || []
    };

    setProjects(prev => [newProj, ...prev]);
    setActiveProject(newProj);

    if (!activeTenant?.id) {
      logStep('project.create_skipped_no_tenant', { name: newProj.name }, 'WARN');
      return newProj;
    }
    try {
      logStep('project.create_submit', { tenantId: activeTenant.id, name: newProj.name, propertyType: newProj.propertyType });
      const createdDbRow = await apiService.createProject({
        tenantId: activeTenant.id,
        name: newProj.name,
        propertyType: newProj.propertyType,
        characteristics: newProj.characteristics,
        tagline: newProj.tagline,
        location: newProj.location,
        city: newProj.city,
        reraId: newProj.reraId,
        status: newProj.status,
        totalUnits: newProj.totalUnits,
        availableUnits: newProj.availableUnits,
        priceRangeStr: newProj.priceRange,
        minPriceLakhs: newProj.minPriceLakhs,
        maxPriceLakhs: newProj.maxPriceLakhs,
        possessionDate: newProj.possessionDate,
        amenities: newProj.amenities,
        nearbyHighlights: mergedHighlights,
        banks: newProj.banks,
        galleryImages: newProj.galleryImages,
      });
      if (createdDbRow && createdDbRow.id) {
        const persistedProj: Project = {
          ...newProj,
          id: createdDbRow.id,
          reraId: createdDbRow.rera_id || newProj.reraId,
        };
        setProjects(prev => prev.map(p => (p.id === tempId ? persistedProj : p)));
        setActiveProject(prev => (prev.id === tempId ? persistedProj : prev));
        logStep('project.create_persisted', { projectId: createdDbRow.id, name: newProj.name });
        return persistedProj;
      }
    } catch (err: any) {
      logStep('project.create_error', { name: newProj.name, error: err?.message || String(err) }, 'WARN');
      console.warn('RPC createProject notice:', err?.message || err);
    }

    return newProj;
  };

  const updateProject = (projectId: string, updatedData: Partial<Project>) => {
    if (!projectId || projectId === '' || projectId.startsWith('proj-')) {
      console.info('[AppContext] Project ID missing or unsaved mock ID; calling addNewProject (POST).');
      addNewProject(updatedData);
      return;
    }

    setProjects(prev => prev.map(p => {
      if (p.id === projectId) {
        const mergedHighlights = {
          ...(p.nearbyHighlights || { schools: [], hospitals: [], metro: [] }),
          ...(updatedData.nearbyHighlights || {}),
          ...(updatedData.propertyType !== undefined ? { propertyType: updatedData.propertyType } : {}),
          ...(updatedData.characteristics !== undefined ? { characteristics: updatedData.characteristics } : {}),
        };
        const updated = { ...p, ...updatedData, nearbyHighlights: mergedHighlights };
        if (activeProject && activeProject.id === projectId) {
          setActiveProject(updated);
        }
        return updated;
      }
      return p;
    }));

    logStep('project.update_submit', { projectId, keys: Object.keys(updatedData) });
    apiService.updateProject(projectId, updatedData).catch(err => {
      console.warn('apiService updateProject notice:', err);
    });
  };

  const deleteProject = (projectId: string) => {
    const targetIdStr = String(projectId).toLowerCase().trim();
    setProjects(prev => {
      const filtered = prev.filter(p => String(p.id).toLowerCase().trim() !== targetIdStr);
      if (activeProject && String(activeProject.id).toLowerCase().trim() === targetIdStr) {
        if (filtered.length > 0) {
          setActiveProject(filtered[0]);
        } else {
          setActiveProject(defaultEmptyProject);
        }
      }
      return filtered;
    });

    setFlats(prev => prev.filter(f => String(f.projectId).toLowerCase().trim() !== targetIdStr));

    apiService.deleteProject(projectId).catch(err => {
      console.warn('apiService deleteProject notice:', err);
    });
  };

  // Sync dark class & persist theme across reloads
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    if (typeof window !== 'undefined') {
      localStorage.setItem('propsales_theme', darkMode ? 'dark' : 'light');
    }
  }, [darkMode]);

  const toggleDarkMode = () => setDarkMode(prev => {
    const next = !prev;
    if (typeof window !== 'undefined') {
      localStorage.setItem('propsales_theme', next ? 'dark' : 'light');
    }
    return next;
  });

  const setActiveTenant = (tenant: Tenant) => {
    setActiveTenantState(tenant);
    if (typeof window !== 'undefined') {
      localStorage.setItem('propsales_active_tenant', JSON.stringify(tenant));
    }
    const tenantProjects = projects.filter(p => p.tenantId === tenant.id);
    if (tenantProjects.length > 0) {
      setActiveProject(tenantProjects[0]);
    }
    if (tenant?.id) {
      apiService.updateTenantDetails(tenant.id, {
        name: tenant.name,
        address: tenant.address,
        contactPhone: tenant.contactPhone,
        contactEmail: tenant.contactEmail,
        gstin: tenant.gstin
      }).catch(err => console.warn('updateTenantDetails notice:', err));
    }
  };

  const addNewLead = (leadData: Partial<Lead>): Lead => {
    const newId = `lead-${Date.now()}`;
    const newLead: Lead = {
      id: newId,
      tenantId: activeTenant.id,
      projectId: activeProject.id,
      projectName: activeProject.name,
      name: leadData.name || 'Anonymous Buyer',
      phone: leadData.phone || '+91 98000 00000',
      email: leadData.email || 'buyer@example.com',
      budget: leadData.budget || '₹90L - ₹1.20Cr',
      budgetLakhs: leadData.budgetLakhs || 105,
      preferredConfig: leadData.preferredConfig || '3 BHK',
      timeline: leadData.timeline || 'Immediate',
      loanRequired: leadData.loanRequired ?? true,
      useType: leadData.useType || 'Self Use',
      leadScore: leadData.leadScore || 'HOT',
      scoreReason: leadData.scoreReason || 'High budget match & active engagement with AI bot.',
      source: leadData.source || 'AI Web Widget',
      status: 'New',
      conversationSummary: leadData.conversationSummary || 'Interactive AI chat session on project pricing & site visit.',
      chatHistory: leadData.chatHistory || [],
      voiceTranscripts: leadData.voiceTranscripts || [],
      timelineEvents: [
        {
          id: `evt-${Date.now()}`,
          title: 'Lead Captured via AI Assistant',
          description: `Submitted enquiry for ${leadData.preferredConfig || '3 BHK'}`,
          timestamp: 'Just now',
          type: 'ai_chat'
        }
      ],
      notes: [],
      createdAt: new Date().toISOString()
    };

    setLeads(prev => [newLead, ...prev]);
    addNotification({
      title: '🔥 New Hot Lead Captured',
      message: `New lead ${newLead.name} (${newLead.preferredConfig || 'Apartment'}) added from ${newLead.source || 'AI Widget'}.`,
      type: 'lead_added',
      targetId: newLead.id,
      linkPath: 'b_leads'
    });

    // Persist to Supabase via clean apiService with UUID sanitization
    apiService.createLead({
      tenantId: activeTenant.id,
      projectId: activeProject.id,
      name: newLead.name,
      phone: newLead.phone,
      email: newLead.email,
      budget: newLead.budget,
      budgetLakhs: newLead.budgetLakhs,
      preferredConfig: newLead.preferredConfig,
      timeline: newLead.timeline,
      loanRequired: newLead.loanRequired,
      useType: newLead.useType,
      leadScore: newLead.leadScore,
      scoreReason: newLead.scoreReason,
      source: newLead.source,
      status: newLead.status,
      conversationSummary: newLead.conversationSummary,
      assignedSalesExecId: leadData.assignedSalesExecId,
      assignedSalesExecName: leadData.assignedSalesExecName
    }).then(createdLead => {
      if (createdLead && createdLead.id) {
        setLeads(prev => prev.map(l => {
          if (l.id === newLead.id) {
            const execId = createdLead.assigned_sales_exec_id || createdLead.assignedSalesExecId || l.assignedSalesExecId;
            const matchedExec = execId ? salesExecutives.find(se => se.id === execId) : null;
            const execName = matchedExec ? matchedExec.name : (createdLead.assigned_sales_exec_name || createdLead.assignedSalesExecName || l.assignedSalesExecName || 'Vikram Malhotra');
            return {
              ...l,
              id: createdLead.id,
              assignedSalesExecId: execId || 'b1111111-1111-4111-a111-111111111111',
              assignedSalesExecName: execName
            };
          }
          return l;
        }));
      }
    }).catch(err => {
      console.warn('Supabase lead insert notice:', err.message);
    });

    return newLead;
  };

  const bulkUploadLeads = async (file: File) => {
    const res = await apiService.bulkUploadLeads(file, {
      projectId: activeProject?.id && activeProject.id !== 'none' ? activeProject.id : undefined,
      tenantId: activeTenant?.id,
    });

    const uploadedLeads: Lead[] = Array.isArray(res?.leads)
      ? res.leads.map((l: any) => {
          const matchedProj = projects.find(p => String(p.id) === String(l.project_id));
          return {
            id: l.id,
            tenantId: l.tenant_id || activeTenant?.id,
            projectId: l.project_id || activeProject?.id || '',
            projectName: matchedProj?.name || activeProject?.name || 'Main Project',
            name: l.name,
            phone: l.phone,
            email: l.email || '',
            budget: l.budget_range_str || '₹1.00 Crore',
            budgetLakhs: 100,
            preferredConfig: (l.preferred_config || '3 BHK') as FlatConfig,
            timeline: l.timeline || 'Immediate',
            loanRequired: true,
            useType: 'Self Use',
            leadScore: (l.lead_score || 'WARM') as LeadScoreCategory,
            scoreReason: l.score_reason || '',
            source: (l.source || 'Walk-in / Office') as Lead['source'],
            status: (l.status || 'New') as LeadStatus,
            conversationSummary: l.conversation_summary || '',
            chatHistory: [],
            voiceTranscripts: [],
            timelineEvents: [],
            notes: [],
            createdAt: new Date().toISOString(),
          };
        })
      : [];

    if (uploadedLeads.length > 0) {
      const byId = new Map(uploadedLeads.map(u => [u.id, u]));
      setLeads(prev => {
        const remaining = prev.filter(p => !byId.has(p.id));
        return [...uploadedLeads, ...remaining];
      });
    }

    addNotification({
      title: '📊 Bulk Buyer Leads Imported',
      message: `Imported ${res?.uploaded_count ?? uploadedLeads.length} leads (${res?.inserted_count ?? 0} new, ${res?.updated_count ?? 0} updated) from ${file.name}.`,
      type: 'lead_added',
      linkPath: 'b_leads',
    });

    return {
      uploaded_count: res?.uploaded_count ?? uploadedLeads.length,
      inserted_count: res?.inserted_count ?? 0,
      updated_count: res?.updated_count ?? 0,
      skipped_count: res?.skipped_count ?? 0,
      errors: Array.isArray(res?.errors) ? res.errors : [],
    };
  };

  const createSiteVisitBooking = async (bookingData: any): Promise<SiteVisitBooking> => {
    const rawExecId = bookingData.assignedSalesExecId || bookingData.assigned_sales_exec_id;
    const rawExecName = bookingData.assignedSalesExec || bookingData.assigned_sales_exec;

    const matchedExec = salesExecutives.find(e => e.id === rawExecId || e.name === rawExecName);
    const resolvedExecId = rawExecId || (matchedExec ? matchedExec.id : undefined);
    const resolvedExecName = rawExecName || (matchedExec ? matchedExec.name : 'Sales Executive');

    const targetProjId = bookingData.projectId || bookingData.project_id || activeProject.id;
    const targetProjName = bookingData.projectName || bookingData.project_name || projects.find(p => p.id === targetProjId)?.name || activeProject.name;

    const cleanPhone = (bookingData.buyerPhone || bookingData.buyer_phone || '').replace(/\D/g, '');
    const cleanEmail = (bookingData.buyerEmail || bookingData.buyer_email || '').trim().toLowerCase();
    const cleanName = (bookingData.buyerName || bookingData.buyer_name || '').trim().toLowerCase();

    // Search for existing booking for the same buyer to enforce single ID per buyer
    const existingBooking = bookings.find(b => {
      const bPhone = (b.buyerPhone || '').replace(/\D/g, '');
      const bEmail = (b.buyerEmail || '').trim().toLowerCase();
      const bName = (b.buyerName || '').trim().toLowerCase();
      return (cleanPhone && bPhone && cleanPhone === bPhone) ||
             (cleanEmail && bEmail && cleanEmail === bEmail) ||
             (cleanName && bName && cleanName === bName);
    });

    if (existingBooking) {
      const updatePayload: Partial<SiteVisitBooking> = {
        visitDate: bookingData.visitDate || bookingData.visit_date || existingBooking.visitDate,
        visitTime: bookingData.visitTime || bookingData.visit_time || existingBooking.visitTime,
        visitorsCount: bookingData.visitorsCount || bookingData.visitors_count || existingBooking.visitorsCount,
        preferredConfig: bookingData.preferredConfig || bookingData.preferred_config || existingBooking.preferredConfig,
        assignedSalesExec: resolvedExecName,
        assignedSalesExecId: resolvedExecId,
        status: 'Confirmed',
        notes: bookingData.notes || existingBooking.notes
      };

      await updateSiteVisitBooking(existingBooking.id, updatePayload);
      return {
        ...existingBooking,
        ...updatePayload
      };
    }

    const tempId = `bk-${Math.floor(Math.random() * 900) + 100}`;
    const newBooking: SiteVisitBooking = {
      id: tempId,
      tenantId: activeTenant.id,
      leadId: bookingData.leadId || bookingData.lead_id || '',
      projectId: targetProjId,
      projectName: targetProjName,
      buyerName: bookingData.buyerName || bookingData.buyer_name || 'Valued Buyer',
      buyerPhone: bookingData.buyerPhone || bookingData.buyer_phone || '',
      buyerEmail: bookingData.buyerEmail || bookingData.buyer_email || '',
      visitDate: bookingData.visitDate || bookingData.visit_date || '2026-08-05',
      visitTime: bookingData.visitTime || bookingData.visit_time || '10:00 AM',
      visitorsCount: bookingData.visitorsCount || bookingData.visitors_count || 2,
      preferredConfig: bookingData.preferredConfig || bookingData.preferred_config || '3 BHK',
      status: 'Confirmed',
      assignedSalesExec: resolvedExecName,
      assignedSalesExecId: resolvedExecId,
      bookingType: bookingData.bookingType || bookingData.booking_type || 'Manual',
      notes: bookingData.notes || 'Scheduled via PropOS AI Assistant',
      createdAt: new Date().toISOString()
    };

    setBookings(prev => [newBooking, ...prev]);
    addNotification({
      title: '🗓️ New Site Visit Scheduled',
      message: `Site visit booked for ${newBooking.buyerName} on ${newBooking.visitDate} at ${newBooking.visitTime}.`,
      type: 'booking_created',
      targetId: newBooking.id,
      linkPath: 'b_bookings'
    });

    // Persist to Supabase via clean apiService and reconcile DB UUID immediately
    let persistedBooking = newBooking;
    try {
      const createdDb = await apiService.createSiteVisit({
        tenantId: activeTenant.id,
        projectId: targetProjId,
        leadId: newBooking.leadId || undefined,
        buyerName: newBooking.buyerName,
        buyerPhone: newBooking.buyerPhone,
        buyerEmail: newBooking.buyerEmail,
        visitDate: newBooking.visitDate,
        visitTime: newBooking.visitTime,
        visitorsCount: newBooking.visitorsCount,
        preferredConfig: newBooking.preferredConfig,
        status: newBooking.status,
        bookingType: newBooking.bookingType,
        assignedSalesExec: newBooking.assignedSalesExec,
        assignedSalesExecId: newBooking.assignedSalesExecId,
        source: (bookingData as any).source || (newBooking.bookingType === 'Manual' ? 'Manual Builder Entry' : 'AI Web Widget'),
        notes: newBooking.notes
      });
      if (createdDb && createdDb.id) {
        persistedBooking = {
          ...newBooking,
          id: createdDb.id,
          leadId: createdDb.lead_id || newBooking.leadId,
          projectId: createdDb.project_id || newBooking.projectId,
          assignedSalesExecId: createdDb.assigned_sales_exec_id || newBooking.assignedSalesExecId,
        };
        setBookings(prev => prev.map(b => (b.id === tempId ? persistedBooking : b)));
      }
    } catch (err: any) {
      console.warn('Supabase site visit insert notice:', err?.message || err);
    }

    // Also update or add lead status
    setLeads(prev => prev.map(l => {
      if (l.phone === persistedBooking.buyerPhone || (persistedBooking.leadId && l.id === persistedBooking.leadId)) {
        return {
          ...l,
          status: 'Site Visit Booked',
          visitDate: `${persistedBooking.visitDate} ${persistedBooking.visitTime}`,
          preferredConfig: (persistedBooking.preferredConfig as FlatConfig) || l.preferredConfig,
          assignedSalesExecId: persistedBooking.assignedSalesExecId || l.assignedSalesExecId,
          timelineEvents: [
            {
              id: `evt-${Date.now()}`,
              title: 'Site Visit Scheduled',
              description: `Date: ${persistedBooking.visitDate} at ${persistedBooking.visitTime}`,
              timestamp: 'Just now',
              type: 'visit_booked'
            },
            ...l.timelineEvents
          ]
        };
      }
      return l;
    }));

    return persistedBooking;
  };

  const updateSiteVisitBooking = async (bookingId: string, updates: Partial<SiteVisitBooking>) => {
    setBookings(prev => prev.map(b => b.id === bookingId ? { ...b, ...updates } : b));
    
    // Find target booking to update linked lead
    const targetBooking = bookings.find(b => b.id === bookingId);
    const leadIdToMatch = updates.leadId || (targetBooking ? targetBooking.leadId : null);
    const phoneToMatch = updates.buyerPhone || (targetBooking ? targetBooking.buyerPhone : null);

    setLeads(prev => prev.map(l => {
      if ((leadIdToMatch && l.id === leadIdToMatch) || (phoneToMatch && l.phone === phoneToMatch)) {
        return {
          ...l,
          visitDate: updates.visitDate && updates.visitTime ? `${updates.visitDate} ${updates.visitTime}` : (updates.visitDate || l.visitDate),
          preferredConfig: (updates.preferredConfig as FlatConfig) || l.preferredConfig,
          assignedSalesExecId: updates.assignedSalesExecId || l.assignedSalesExecId,
          status: 'Site Visit Booked'
        };
      }
      return l;
    }));

    try {
      if (updates.status && targetBooking) {
        addNotification({
          title: `🗓️ Site Visit ${updates.status}`,
          message: `Site visit for ${targetBooking.buyerName} has been marked as ${updates.status}.`,
          type: updates.status === 'Completed' ? 'booking_completed' : 'booking_created',
          linkPath: 'b_bookings'
        });
      }
      await apiService.updateSiteVisit(bookingId, updates);
    } catch (e) {
      console.warn('updateSiteVisit error:', e);
    }
  };

  const rescheduleSiteVisitBooking = async (bookingId: string, newDate: string, newTime: string) => {
    const targetBooking = bookings.find(b => b.id === bookingId);
    setBookings(prev => prev.map(b => b.id === bookingId ? { ...b, visitDate: newDate, visitTime: newTime, status: 'Rescheduled' } : b));

    if (targetBooking) {
      addNotification({
        title: '🗓️ Site Visit Rescheduled',
        message: `Site visit for ${targetBooking.buyerName} rescheduled to ${newDate} at ${newTime}.`,
        type: 'booking_created',
        linkPath: 'b_bookings'
      });
    }

    try {
      await apiService.rescheduleSiteVisit(bookingId, newDate, newTime);
    } catch (e) {
      console.warn('rescheduleSiteVisit error:', e);
    }
  };

  const cancelSiteVisitBooking = async (bookingId: string, reason?: string) => {
    const targetBooking = bookings.find(b => b.id === bookingId);
    setBookings(prev => prev.map(b => b.id === bookingId ? { ...b, status: 'Cancelled' } : b));

    if (targetBooking) {
      addNotification({
        title: '❌ Site Visit Cancelled',
        message: `Site visit for ${targetBooking.buyerName} was cancelled. Reason: ${reason || 'Cancelled by User'}.`,
        type: 'booking_created',
        linkPath: 'b_bookings'
      });
    }

    try {
      await apiService.cancelSiteVisit(bookingId, reason || 'Cancelled by User');
    } catch (e) {
      console.warn('cancelSiteVisit error:', e);
    }
  };

  const deleteSiteVisitBooking = (bookingId: string) => {
    setBookings(prev => prev.filter(b => b.id !== bookingId));
    apiService.deleteSiteVisit(bookingId).catch(err => {
      console.warn('deleteSiteVisit notice:', err);
    });
  };

  const assignSalesExecToBooking = async (bookingId: string, execName: string, execId?: string) => {
    setBookings(prev => prev.map(b => {
      if (b.id === bookingId) {
        return { ...b, assignedSalesExec: execName, assignedSalesExecId: execId || b.assignedSalesExecId };
      }
      return b;
    }));
    try {
      await apiService.assignSalesExecToBooking(bookingId, execName, execId);
    } catch (e) {
      console.warn('assignSalesExecToBooking error:', e);
    }
  };


  const updateLeadStatus = (leadId: string, status: LeadStatus) => {
    setLeads(prev => prev.map(l => {
      if (l.id === leadId) {
        return {
          ...l,
          status,
          timelineEvents: [
            {
              id: `evt-${Date.now()}`,
              title: `Status Changed to ${status}`,
              description: `Updated by ${activeRole === 'sales_exec' ? 'Sales Executive' : 'Builder Admin'}`,
              timestamp: 'Just now',
              type: 'status_change'
            },
            ...l.timelineEvents
          ]
        };
      }
      return l;
    }));

    if (!leadId.includes('lead-')) {
      apiService.updateLeadStatus(leadId, status).catch(err => {
        console.warn('updateLeadStatus notice:', err);
      });
    }
  };

  const updateLeadDetails = async (leadId: string, updates: Partial<Lead>) => {
    setLeads(prev => prev.map(l => {
      if (l.id === leadId) {
        const execName = updates.assignedSalesExecName || (updates.assignedSalesExecId ? salesExecutives.find(ev => ev.id === updates.assignedSalesExecId)?.name : l.assignedSalesExecName);
        return {
          ...l,
          ...updates,
          assignedSalesExecName: execName
        };
      }
      return l;
    }));

    try {
      await apiService.updateLead(leadId, updates);
    } catch (e) {
      console.warn('updateLead error:', e);
    }
  };

  const deleteLead = (leadId: string) => {
    setLeads(prev => prev.filter(l => l.id !== leadId));
    setLeadQuotes(prev => prev.filter(q => q.leadId !== leadId));
    if (!leadId.startsWith('lead-')) {
      apiService.deleteLead(leadId).catch(err => {
        console.warn('deleteLead notice:', err);
      });
    }
  };

  const createLeadQuote: AppContextType['createLeadQuote'] = async (leadId, payload) => {
    const res = await apiService.createLeadQuote(
      leadId,
      {
        ...payload,
        createdBy: activeRole === 'builder_admin' ? 'Builder Admin' : 'Sales Executive',
      },
      activeTenant?.id
    );
    const createdQuote: LeadQuote | null = res?.quote || null;
    if (createdQuote) {
      setLeadQuotes(prev => [createdQuote, ...prev]);
    }
    const nextStatus = (payload.nextStatus || 'Quote Sent') as LeadStatus;
    const netLakhs = createdQuote?.finalPriceLakhs ?? Math.max(0, payload.quotedPriceLakhs - (payload.discountLakhs || 0));
    const budgetStr = netLakhs >= 100 ? `₹${(netLakhs / 100).toFixed(2)} Cr` : `₹${netLakhs.toFixed(2)} L`;

    setLeads(prev =>
      prev.map(l => {
        if (l.id !== leadId) return l;
        return {
          ...l,
          status: nextStatus,
          budgetLakhs: netLakhs,
          budget: budgetStr,
          preferredConfig: payload.config || l.preferredConfig,
          timelineEvents: [
            {
              id: createdQuote?.id || `evt-${Date.now()}`,
              title: `Quote Issued (${createdQuote?.quoteRef || 'Quote'})`,
              description: `Net Quote ${budgetStr}${payload.unitNumber ? ` for Unit ${payload.unitNumber}` : ''}`,
              timestamp: new Date().toISOString(),
              type: 'quote_created',
            },
            ...l.timelineEvents,
          ],
        };
      })
    );

    if (payload.reserveUnit && payload.unitId) {
      setFlats(prev => prev.map(f => (f.id === payload.unitId ? { ...f, status: 'Reserved' } : f)));
    }

    addNotification({
      title: '📄 Official Quote Sent',
      message: `Issued quote ${createdQuote?.quoteRef || ''} (${budgetStr}) to buyer lead.`,
      type: 'lead_created',
      targetId: leadId,
      linkPath: 'b_conversion',
    });

    return createdQuote;
  };

  const convertLeadToBuyer: AppContextType['convertLeadToBuyer'] = async (leadId, payload) => {
    await apiService.convertLeadToBuyer(leadId, {
      ...payload,
      convertedBy: activeRole === 'builder_admin' ? 'Builder Admin' : 'Sales Executive',
    });

    const dealLakhs = payload.dealValueLakhs;
    const dealStr = dealLakhs && dealLakhs > 0 ? (dealLakhs >= 100 ? `₹${(dealLakhs / 100).toFixed(2)} Cr` : `₹${dealLakhs.toFixed(2)} L`) : undefined;

    setLeads(prev =>
      prev.map(l => {
        if (l.id !== leadId) return l;
        return {
          ...l,
          status: 'Closed Won',
          budgetLakhs: dealLakhs && dealLakhs > 0 ? dealLakhs : l.budgetLakhs,
          budget: dealStr || l.budget,
          timelineEvents: [
            {
              id: `evt-${Date.now()}`,
              title: 'Converted to Buyer (Closed Won)',
              description: `Lead converted to Buyer${payload.unitNumber ? ` for Unit ${payload.unitNumber}` : ''}${dealStr ? ` at ${dealStr}` : ''}.`,
              timestamp: new Date().toISOString(),
              type: 'buyer_converted',
            },
            ...l.timelineEvents,
          ],
        };
      })
    );

    setLeadQuotes(prev => prev.map(q => (q.leadId === leadId ? { ...q, status: 'Accepted' } : q)));

    if (payload.markUnitSold && payload.unitId) {
      setFlats(prev => prev.map(f => (f.id === payload.unitId ? { ...f, status: 'Sold' } : f)));
    }

    addNotification({
      title: '🎉 Lead Converted to Buyer!',
      message: `Deal closed won${payload.unitNumber ? ` for Unit ${payload.unitNumber}` : ''}${dealStr ? ` (${dealStr})` : ''}.`,
      type: 'booking_created',
      targetId: leadId,
      linkPath: 'b_conversion',
    });

    return true;
  };

  const assignSalesExec = (leadId: string, salesExecId: string, salesExecName: string) => {
    setLeads(prev => prev.map(l => {
      if (l.id === leadId) {
        return {
          ...l,
          assignedSalesExecId: salesExecId,
          assignedSalesExecName: salesExecName
        };
      }
      return l;
    }));

    if (!leadId.includes('lead-')) {
      apiService.assignSalesExecToLead(leadId, salesExecId, salesExecName).catch(err => {
        console.warn('assignSalesExec notice:', err);
      });
    }
  };

  const addSalesNote = (leadId: string, noteText: string, authorName: string) => {
    const newNote = {
      id: `note-${Date.now()}`,
      author: authorName,
      text: noteText,
      date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' today'
    };

    setLeads(prev => prev.map(l => {
      if (l.id === leadId) {
        return {
          ...l,
          notes: [newNote, ...l.notes],
          timelineEvents: [
            {
              id: `evt-${Date.now()}`,
              title: 'Sales Note Added',
              description: `"${noteText.substring(0, 40)}..."`,
              timestamp: 'Just now',
              type: 'sales_note'
            },
            ...l.timelineEvents
          ]
        };
      }
      return l;
    }));
  };

  const addDocumentToProject = (projectId: string, docData: Partial<ProjectDocument>) => {
    const newDoc: ProjectDocument = {
      id: docData.id || `doc-${Date.now()}`,
      projectId,
      name: docData.name || 'Project_Document.pdf',
      category: docData.category || 'Brochure',
      fileSize: docData.fileSize || '0.1 MB',
      uploadDate: docData.uploadDate || new Date().toISOString().split('T')[0],
      status: docData.status || 'Indexed',
      vectorChunks: docData.vectorChunks ?? 0
    };

    setProjects(prev => prev.map(p => {
      if (p.id === projectId) {
        const updated = {
          ...p,
          documents: [newDoc, ...(p.documents || []).filter(d => d.id !== newDoc.id)]
        };
        if (activeProject && activeProject.id === projectId) {
          setActiveProject(updated);
        }
        return updated;
      }
      return p;
    }));
  };

  const removeDocumentFromProject = (projectId: string, docId: string) => {
    setProjects(prev => prev.map(p => {
      if (p.id === projectId) {
        const updated = {
          ...p,
          documents: (p.documents || []).filter(d => d.id !== docId && d.name !== docId)
        };
        if (activeProject && activeProject.id === projectId) {
          setActiveProject(updated);
        }
        return updated;
      }
      return p;
    }));
  };

  const bulkUploadFlats = async (file: File) => {
    const res = await apiService.bulkUploadFlats(file, {
      projectId: activeProject?.id && activeProject.id !== 'none' ? activeProject.id : undefined,
      tenantId: activeTenant?.id,
    });

    const projLabel = activeProject?.name && activeProject.id !== 'none' ? activeProject.name : 'Project Unit';
    const uploadedFormatted: Flat[] = Array.isArray(res?.flats)
      ? res.flats.map((f: any) => formatDbFlat(f, projLabel))
      : [];
    if (uploadedFormatted.length > 0) {
      const byId = new Map(uploadedFormatted.map(u => [u.id, u]));
      setFlats(prev => {
        const remaining = prev.filter(p => !byId.has(p.id));
        return [...uploadedFormatted, ...remaining];
      });
    }

    addNotification({
      title: '📊 Bulk Unit Inventory Imported',
      message: `Imported ${res?.uploaded_count ?? uploadedFormatted.length} units (${res?.inserted_count ?? 0} new, ${res?.updated_count ?? 0} updated) from ${file.name}.`,
      type: 'inventory_added',
      linkPath: 'b_inventory',
    });

    return {
      uploaded_count: res?.uploaded_count ?? uploadedFormatted.length,
      inserted_count: res?.inserted_count ?? 0,
      updated_count: res?.updated_count ?? 0,
      skipped_count: res?.skipped_count ?? 0,
      errors: Array.isArray(res?.errors) ? res.errors : [],
    };
  };

  const addFlat = (flatData: Partial<Flat>): Flat => {
    const unitId = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `flat-${Date.now()}`;
    const newFlat: Flat = {
      id: unitId,
      projectId: activeProject.id,
      projectName: activeProject.name,
      unitNumber: flatData.unitNumber || 'A-101',
      tower: flatData.tower || 'Tower A - Solitaire',
      floor: flatData.floor ?? 1,
      config: flatData.config || '2 BHK',
      areaSqFt: flatData.areaSqFt || 1200,
      priceLakhs: flatData.priceLakhs || 85,
      facing: flatData.facing || 'East',
      balconies: flatData.balconies ?? 2,
      parkingSpots: flatData.parkingSpots ?? 1,
      view: flatData.view || 'Garden View',
      possessionDate: flatData.possessionDate || 'Dec 2028',
      status: flatData.status || 'Available',
      images: flatData.images && flatData.images.length > 0 ? flatData.images : [],
      floorPlanUrl: flatData.floorPlanUrl || 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&q=80&w=600'
    };

    setFlats(prev => [newFlat, ...prev]);

    addNotification({
      title: '🏢 New Unit Added to Inventory',
      message: `Unit ${newFlat.unitNumber} (${newFlat.config}, ${newFlat.tower}) added at ₹${newFlat.priceLakhs} Lakhs.`,
      type: 'inventory_added',
      linkPath: 'b_inventory'
    });

    // Persist via apiService
    apiService.createFlat({
      id: unitId,
      tenantId: activeTenant.id,
      projectId: activeProject.id,
      unitNumber: newFlat.unitNumber,
      tower: newFlat.tower,
      floor: newFlat.floor,
      config: newFlat.config,
      areaSqFt: newFlat.areaSqFt,
      priceLakhs: newFlat.priceLakhs,
      facing: newFlat.facing,
      balconies: newFlat.balconies,
      parkingSpots: newFlat.parkingSpots,
      view: newFlat.view,
      status: newFlat.status,
      images: newFlat.images,
      floorPlanUrl: newFlat.floorPlanUrl
    }, activeTenant.id).then(createdDbRow => {
      const realId = createdDbRow?.id || createdDbRow?.flat?.id;
      if (realId && realId !== unitId) {
        setFlats(prev => prev.map(f => f.id === unitId ? { ...f, id: realId } : f));
      }
    }).catch(err => {
      console.warn('apiService createFlat notice:', err?.message || err);
    });

    return newFlat;
  };

  const updateFlat = async (flatId: string, updatedData: Partial<Flat>): Promise<void> => {
    const existingFlat = flats.find(f => f.id === flatId);
    const mergedFlat: Flat | undefined = existingFlat ? { ...existingFlat, ...updatedData } : undefined;

    const payloadToSend = mergedFlat
      ? {
          ...mergedFlat,
          ...updatedData,
          tenantId: activeTenant?.id,
          projectId: mergedFlat.projectId || activeProject?.id,
          images: (updatedData.images || mergedFlat.images || []).map((u: string) => toStoredCdnPath(u)).filter(Boolean),
          floorPlanUrl: toStoredCdnPath(updatedData.floorPlanUrl ?? mergedFlat.floorPlanUrl ?? ''),
        }
      : { ...updatedData, tenantId: activeTenant?.id, projectId: activeProject?.id };

    setFlats(prev => prev.map(f => (f.id === flatId ? { ...f, ...updatedData } : f)));

    try {
      await apiService.updateFlat(flatId, payloadToSend);
      if (updatedData.status && mergedFlat) {
        addNotification({
          title: `🏢 Unit ${mergedFlat.unitNumber} Status Updated`,
          message: `Unit ${mergedFlat.unitNumber} (${mergedFlat.tower}) status saved as "${updatedData.status}".`,
          type: updatedData.status === 'Sold' ? 'booking_created' : 'inventory_added',
          linkPath: 'b_inventory',
        });
      }
    } catch (err) {
      if (existingFlat) {
        setFlats(prev => prev.map(f => (f.id === flatId ? existingFlat : f)));
      }
      throw err;
    }
  };

  const deleteFlat = (flatId: string) => {
    setFlats(prev => prev.filter(f => f.id !== flatId));

    apiService.deleteFlat(flatId).catch(err => {
      console.warn('apiService deleteFlat notice:', err?.message || err);
    });
  };

  const addSalesExecutive = (execData: Partial<SalesExecutive>): SalesExecutive => {
    const newExec: SalesExecutive = {
      id: crypto.randomUUID(),
      tenantId: activeTenant.id,
      name: execData.name || 'New Sales Executive',
      email: execData.email || 'executive@prestige.com',
      phone: execData.phone || '+91 98000 00000',
      role: execData.role || 'Junior Executive',
      systemRole: execData.systemRole || 'sales_exec',
      avatar: execData.avatar || '',
      status: execData.status || 'Active',
      assignedProjects: execData.assignedProjects && execData.assignedProjects.length > 0 ? execData.assignedProjects : [activeProject.name],
      dealsClosed: execData.dealsClosed || 0,
      salesRevenue: execData.salesRevenue || '₹0.00 Cr',
      conversionRate: execData.conversionRate !== undefined ? execData.conversionRate : '0%',
      avgResponseTime: execData.avgResponseTime || '-',
      badge: execData.badge !== undefined ? execData.badge : '',
      joinedDate: new Date().toISOString().split('T')[0]
    };

    setSalesExecutives(prev => [newExec, ...prev]);

    const salesRevenueNum = parseFloat(newExec.salesRevenue?.replace(/[^0-9.]/g, '') || '0');
    apiService.createSalesExecutive({
      id: newExec.id,
      tenantId: activeTenant.id,
      name: newExec.name,
      email: newExec.email,
      phone: newExec.phone,
      role: newExec.role,
      systemRole: newExec.systemRole,
      avatar: toStoredCdnPath(newExec.avatar),
      dealsClosed: newExec.dealsClosed,
      salesRevenueCr: salesRevenueNum,
      conversionRate: newExec.conversionRate,
      avgResponseTime: newExec.avgResponseTime,
      badge: newExec.badge
    }).then(created => {
      if (created && created.id) {
        setSalesExecutives(prev => prev.map(e => e.id === newExec.id ? { ...e, id: created.id } : e));
      }
    }).catch(err => console.warn('Supabase createSalesExecutive notice:', err));

    return newExec;
  };

  const updateSalesExecutive = (execId: string, updatedData: Partial<SalesExecutive>) => {
    setSalesExecutives(prev => prev.map(exec => {
      if (exec.id === execId) {
        return { ...exec, ...updatedData };
      }
      return exec;
    }));

    const cleanUpdate = updatedData.avatar !== undefined
      ? { ...updatedData, avatar: toStoredCdnPath(updatedData.avatar) }
      : updatedData;
    apiService.updateSalesExecutive(execId, cleanUpdate).catch(err => console.warn('Supabase updateSalesExecutive notice:', err));
  };

  const removeSalesExecutive = (execId: string) => {
    setSalesExecutives(prev => prev.filter(exec => exec.id !== execId));
    apiService.deleteSalesExecutive(execId).catch(err => console.warn('Supabase deleteSalesExecutive notice:', err));
  };

  const assignSalesExecRole = (execId: string, role: SalesExecutiveRole, systemRole?: UserRole) => {
    setSalesExecutives(prev => prev.map(exec => {
      if (exec.id === execId) {
        return {
          ...exec,
          role,
          systemRole: systemRole || exec.systemRole
        };
      }
      return exec;
    }));

    apiService.updateSalesExecutive(execId, { role, systemRole }).catch(err => console.warn('Supabase assignSalesExecRole notice:', err));
  };

  const updateWidgetConfig = async (newConfig: Partial<WidgetConfig>): Promise<WidgetConfig> => {
    const mergedDraft: WidgetConfig = { ...widgetConfig, ...newConfig };
    setWidgetConfig(mergedDraft);
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('propsales_widget_config', JSON.stringify(mergedDraft));
        localStorage.setItem('propsales_widget_config_global', JSON.stringify(mergedDraft));
        localStorage.setItem('propsales_widget_config_saved', JSON.stringify(mergedDraft));
        if (activeTenant?.id) {
          localStorage.setItem(`propsales_widget_config_${activeTenant.id}`, JSON.stringify(mergedDraft));
        }
      }
    } catch {}

    const validTenantId = activeTenant?.id || (typeof window !== 'undefined' ? localStorage.getItem('propsales_active_tenant_id') || undefined : undefined);
    const res = await apiService.updateWidgetConfig(mergedDraft, validTenantId);
    if (res && typeof res === 'object' && (res.themeColor || res.theme_color)) {
      const persisted: WidgetConfig = {
        themeColor: res.themeColor || res.theme_color || mergedDraft.themeColor,
        position: res.position || mergedDraft.position || 'bottom-right',
        agentName: res.agentName || res.agent_name || mergedDraft.agentName,
        greetingText: res.greetingText || res.greeting_text || mergedDraft.greetingText,
        primaryHex: res.primaryHex || res.primary_hex || mergedDraft.primaryHex,
        enabledFeatures: res.enabledFeatures || res.enabled_features || mergedDraft.enabledFeatures,
      };
      setWidgetConfig(persisted);
      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem('propsales_widget_config', JSON.stringify(persisted));
          localStorage.setItem('propsales_widget_config_global', JSON.stringify(persisted));
          localStorage.setItem('propsales_widget_config_saved', JSON.stringify(persisted));
          if (validTenantId) {
            localStorage.setItem(`propsales_widget_config_${validTenantId}`, JSON.stringify(persisted));
          }
        }
      } catch {}
      return persisted;
    }
    return mergedDraft;
  };

  const [isWorkspaceTransitioning, setIsWorkspaceTransitioning] = useState<boolean>(false);

  const triggerWorkspaceTransition = () => {
    setIsWorkspaceTransitioning(true);
    setIsAuthenticated(true);
    if (typeof window !== 'undefined') {
      localStorage.setItem('propsales_show_landing', 'false');
      sessionStorage.setItem('propsales_show_landing', 'false');
    }
  };

  const toggleExecDashboardAccess = async (execId: string, allowed: boolean) => {
    setSalesExecutives(prev => prev.map(ex => (ex.id === execId ? { ...ex, canViewAdminDashboard: allowed } : ex)));
    await apiService.setExecDashboardAccess(execId, allowed, activeTenant?.id);
  };

  const markLeadContacted: AppContextType['markLeadContacted'] = async (leadId, payload = {}) => {
    const channel = payload.channel || 'Phone Call';
    const note = payload.note || '';
    const contactedBy = activeRole === 'builder_admin' ? 'Builder Admin' : 'Sales Executive';
    setLeads(prev =>
      prev.map(l =>
        l.id === leadId
          ? {
              ...l,
              status: l.status === 'New' ? 'Contacted' : l.status,
              timelineEvents: [
                {
                  id: `evt-${Date.now()}`,
                  title: `Contacted via ${channel}`,
                  description: `Lead contacted via ${channel}${note ? ` — ${note}` : ''}`,
                  timestamp: new Date().toISOString(),
                  type: 'status_change',
                },
                ...l.timelineEvents,
              ],
            }
          : l
      )
    );
    await apiService.markLeadContacted(leadId, { channel, note, contactedBy });
  };

  const logQuoteShared: AppContextType['logQuoteShared'] = async (leadId, payload) => {
    const sharedBy = activeRole === 'builder_admin' ? 'Builder Admin' : 'Sales Executive';
    const nowIso = new Date().toISOString();
    setLeadQuotes(prev =>
      prev.map(q =>
        q.id === payload.quoteId || q.quoteRef === payload.quoteRef
          ? {
              ...q,
              sharedCount: (q.sharedCount || 0) + 1,
              lastSharedChannel: payload.channel,
              lastSharedAt: nowIso,
            }
          : q
      )
    );
    setLeads(prev =>
      prev.map(l =>
        l.id === leadId
          ? {
              ...l,
              timelineEvents: [
                {
                  id: `evt-${Date.now()}`,
                  title: `Quote Shared (${payload.quoteRef || 'Quote'})`,
                  description: `Shared via ${payload.channel} by ${sharedBy}`,
                  timestamp: nowIso,
                  type: 'status_change',
                },
                ...l.timelineEvents,
              ],
            }
          : l
      )
    );
    await apiService.logQuoteShared(leadId, { ...payload, sharedBy });
  };

  const exportWorkspaceData = async () => {
    return await apiService.exportWorkspaceData(activeTenant?.id);
  };

  const sendTrialReminderEmail = async () => {
    if (!activeTenant?.id) return null;
    let email = '';
    let name = '';
    try {
      const p = localStorage.getItem('propsales_user_profile');
      if (p) {
        const parsed = JSON.parse(p);
        email = parsed.email || '';
        name = parsed.name || '';
      }
    } catch {}
    if (!email) email = activeTenant.contactEmail || '';
    if (!email) throw new Error('No admin email found on workspace.');
    return await apiService.sendTrialReminder({
      tenant_id: activeTenant.id,
      email,
      name,
      phase: trialPhase,
      days_remaining: trialPhase === 'grace_export' ? graceDaysRemaining : trialDaysRemaining,
    });
  };

  const reloadTenantData = async () => {
    const tenantId = await getActiveTenantUUID();
    await loadTenantScopedData(tenantId);
  };

  return (
    <AppContext.Provider
      value={{
        darkMode,
        toggleDarkMode,
        activeRole,
        setActiveRole,
        activeTenant,
        setActiveTenant,
        tenants,
        activeProject,
        setActiveProject,
        projects,
        flats,
        leads,
        leadQuotes,
        bookings,
        salesExecutives,
        addSalesExecutive,
        updateSalesExecutive,
        removeSalesExecutive,
        assignSalesExecRole,
        isPaymentModalOpen,
        selectedPlanForPayment,
        openPaymentModal,
        closePaymentModal,
        activeSubscription,
        transactions,
        addTransaction,
        addNewLead,
        bulkUploadLeads,
        createSiteVisitBooking,
        updateSiteVisitBooking,
        rescheduleSiteVisitBooking,
        cancelSiteVisitBooking,
        deleteSiteVisitBooking,
        assignSalesExecToBooking,
        updateLeadStatus,
        updateLeadDetails,
        deleteLead,
        createLeadQuote,
        convertLeadToBuyer,

        assignSalesExec,
        addSalesNote,
        addDocumentToProject,
        removeDocumentFromProject,
        addNewProject,
        updateProject,
        deleteProject,
        addFlat,
        bulkUploadFlats,
        updateFlat,
        deleteFlat,
        widgetConfig,
        updateWidgetConfig,
        isAuthenticated,
        isAuthChecking,
        logout,
        notifications,
        addNotification,
        markNotificationRead,
        markAllNotificationsRead,
        notificationCount: unreadCount,
        clearNotifications,
        reloadTenantData,
        fetchInitialData: reloadTenantData,
        currentUser: (() => {
          try {
            const raw = typeof window !== 'undefined' ? localStorage.getItem('propsales_user_profile') : null;
            if (raw) {
              const p = JSON.parse(raw);
              return {
                id: p.id || 'user-current',
                name: p.name || activeTenant?.name || 'Workspace User',
                email: p.email || activeTenant?.contactEmail || '',
                role: activeRole,
                tenantId: activeTenant?.id || '',
                tenantName: activeTenant?.name || '',
                avatar: p.avatar || '',
              };
            }
          } catch { }
          return null;
        })(),
        isLeadsLoading,
        isBookingsLoading,
        isWorkspaceTransitioning,
        setIsWorkspaceTransitioning,
        triggerWorkspaceTransition,
        trialDaysRemaining,
        graceDaysRemaining,
        trialPhase,
        isTrialActive,
        isTrialExpired,
        isPaidSubscriber,
        simulatedTrialDays,
        setSimulatedTrialDays,
        canViewAdminDashboard,
        toggleExecDashboardAccess,
        markLeadContacted,
        logQuoteShared,
        exportWorkspaceData,
        sendTrialReminderEmail,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
