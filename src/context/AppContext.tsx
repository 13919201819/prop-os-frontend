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
  SiteVisitBooking,
  LeadStatus,
  ProjectDocument,
  WidgetConfig
} from '../types';
import { SubscriptionPlanId, PaymentTransaction, PaymentRegion } from '../types/payment';
import {
  mockTenants,
  mockUsers,
  mockProjects,
  mockFlats,
  mockLeads,
  mockBookings
} from '../data/mockData';
import { supabase } from '../lib/supabase';
import { apiService, getActiveTenantUUID } from '../lib/api';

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
  
  // Actions
  addNewLead: (newLead: Partial<Lead>) => Promise<Lead> | Lead;
  createSiteVisitBooking: (booking: Partial<SiteVisitBooking>) => Promise<SiteVisitBooking> | SiteVisitBooking;
  rescheduleSiteVisitBooking: (bookingId: string, newDate: string, newTime: string) => Promise<void>;
  cancelSiteVisitBooking: (bookingId: string, reason?: string) => Promise<void>;
  assignSalesExecToBooking: (bookingId: string, execName: string, execId?: string) => void;
  updateLeadStatus: (leadId: string, status: LeadStatus) => void;
  assignSalesExec: (leadId: string, salesExecId: string, salesExecName: string) => void;
  addSalesNote: (leadId: string, noteText: string, authorName: string) => void;
  addDocumentToProject: (projectId: string, doc: Partial<ProjectDocument>) => void;
  addNewProject: (projectData: Partial<Project>) => Promise<Project> | Project;
  addFlat: (flatData: Partial<Flat>) => Promise<Flat> | Flat;
  updateFlat: (flatId: string, updatedData: Partial<Flat>) => void;
  deleteFlat: (flatId: string) => void;
  widgetConfig: WidgetConfig;
  updateWidgetConfig: (config: Partial<WidgetConfig>) => void;
  notificationCount: number;
  clearNotifications: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [darkMode, setDarkMode] = useState<boolean>(true);
  const [activeRole, setActiveRole] = useState<UserRole>('builder_admin');
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [activeTenant, setActiveTenantState] = useState<Tenant>(mockTenants[0]);
  
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProject, setActiveProject] = useState<Project>(mockProjects[0]);
  const [flats, setFlats] = useState<Flat[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [bookings, setBookings] = useState<SiteVisitBooking[]>([]);
  const [salesExecutives, setSalesExecutives] = useState<SalesExecutive[]>([]);
  const [notificationCount, setNotificationCount] = useState<number>(3);

  // Fetch data via clean RPC endpoints (No URL query params in network inspect tab)
  useEffect(() => {
    async function loadTenantScopedData(tenantId: string) {
      try {
        // 1. Fetch Tenant details via RPC
        const dbTenants = await apiService.getTenantDetails(tenantId);
        if (dbTenants && dbTenants.length > 0) {
          const formattedTenants: Tenant[] = dbTenants.map((t: any) => ({
            id: t.id,
            name: t.name,
            logo: t.logo_url || 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=300&q=80',
            plan: t.plan || 'Growth',
            status: t.status || 'Active',
            totalProjects: t.total_projects || 0,
            totalLeads: t.total_leads || 0,
            monthlyConversations: t.monthly_conversations || 0,
            maxConversations: t.max_conversations || 5000,
            memberCount: t.member_count || 1,
            joinedDate: t.joined_date ? new Date(t.joined_date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]
          }));
          setTenants(formattedTenants);
          setActiveTenantState(formattedTenants[0]);
        } else {
          // Construct dynamic tenant object from signed-in session user metadata
          const { data: { session } } = await supabase.auth.getSession();
          const meta = session?.user?.user_metadata;
          const userTenantName = meta?.tenant_name || (meta?.name ? `${meta.name}'s Workspace` : 'My Builder Workspace');
          const userTenant: Tenant = {
            id: tenantId,
            name: userTenantName,
            logo: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=300&q=80',
            plan: 'Growth',
            status: 'Active',
            totalProjects: 0,
            totalLeads: 0,
            monthlyConversations: 0,
            maxConversations: 5000,
            memberCount: 1,
            joinedDate: new Date().toISOString().split('T')[0]
          };
          setTenants([userTenant]);
          setActiveTenantState(userTenant);
        }

        // 2. Fetch Projects via RPC
        const dbProjects = await apiService.getProjects(tenantId);
        if (dbProjects && dbProjects.length > 0) {
          const formattedProjects: Project[] = dbProjects.map((p: any) => ({
            id: p.id,
            tenantId: p.tenant_id,
            name: p.name,
            tagline: p.tagline || '',
            location: p.location,
            city: p.city,
            reraId: p.rera_id || '',
            status: p.status,
            totalUnits: p.total_units || 0,
            availableUnits: p.available_units || 0,
            priceRange: p.price_range_str || `₹${p.min_price_lakhs}L - ₹${p.max_price_lakhs}L`,
            minPriceLakhs: Number(p.min_price_lakhs),
            maxPriceLakhs: Number(p.max_price_lakhs),
            possessionDate: p.possession_date ? new Date(p.possession_date).toISOString().split('T')[0] : '2026-12-31',
            amenities: typeof p.amenities === 'string' ? JSON.parse(p.amenities) : p.amenities || [],
            nearbyHighlights: typeof p.nearby_highlights === 'string' ? JSON.parse(p.nearby_highlights) : p.nearby_highlights || { schools: [], hospitals: [], metro: [] },
            galleryImages: (() => {
              const parsed = typeof p.gallery_images === 'string' ? JSON.parse(p.gallery_images) : p.gallery_images;
              return (Array.isArray(parsed) && parsed.length > 0)
                ? parsed
                : [
                    'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&q=80&w=1600',
                    'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&q=80&w=1600'
                  ];
            })(),
            banks: (() => {
              try {
                if (typeof p.banks === 'string') return JSON.parse(p.banks);
                if (Array.isArray(p.banks)) return p.banks;
              } catch {}
              return ['HDFC Bank', 'ICICI Bank', 'State Bank of India', 'Axis Bank', 'Kotak Mahindra'];
            })(),
            documents: Array.isArray(p.documents) ? p.documents : [],
            faqs: typeof p.faqs === 'string' ? JSON.parse(p.faqs) : Array.isArray(p.faqs) ? p.faqs : []
          }));
          setProjects(formattedProjects);
          setActiveProject(formattedProjects[0]);
        } else {
          setProjects([]);
          setActiveProject({
            id: 'proj-default',
            tenantId: tenantId,
            name: 'My Builder Project',
            tagline: '24×7 Digital Real Estate Sales OS',
            location: 'Prime Location',
            city: 'Main City',
            status: 'Under Construction',
            totalUnits: 0,
            availableUnits: 0,
            priceRange: '₹0.00 Cr',
            minPriceLakhs: 0,
            maxPriceLakhs: 0,
            possessionDate: '2026-12-31',
            amenities: [],
            reraId: '',
            documents: [],
            nearbyHighlights: { schools: [], hospitals: [], metro: [] },
            banks: [],
            galleryImages: [],
            faqs: []
          });
        }

        // 3. Fetch Flats via API/DB
        const dbFlats = await apiService.getFlats(tenantId);
        if (dbFlats && dbFlats.length > 0) {
          const formattedFlats: Flat[] = dbFlats.map((f: any) => ({
            id: f.id,
            projectId: f.project_id,
            projectName: 'Project Unit',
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
            floorPlanUrl: f.floor_plan_url || 'https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=800&q=80'
          }));
          setFlats(formattedFlats);
        } else {
          setFlats([]);
        }

        // 4. Fetch Leads via API/DB
        const dbLeads = await apiService.getLeads(tenantId);
        if (dbLeads && dbLeads.length > 0) {
          const formattedLeads: Lead[] = dbLeads.map((l: any) => ({
            id: l.id,
            tenantId: l.tenant_id,
            projectId: l.project_id || '',
            projectName: 'Prestige Falcon City',
            name: l.name,
            phone: l.phone,
            email: l.email || '',
            budget: l.budget_range_str || '₹1.20Cr - ₹1.50Cr',
            budgetLakhs: l.budget_lakhs ? Number(l.budget_lakhs) : 120,
            preferredConfig: l.preferred_config || '3 BHK',
            timeline: l.timeline || 'Immediate',
            loanRequired: l.loan_required ?? true,
            useType: l.use_type || 'Self Use',
            leadScore: l.lead_score || 'HOT',
            scoreReason: l.score_reason || '',
            source: l.source || 'AI Web Widget',
            status: l.status,
            assignedSalesExecName: l.assigned_sales_exec_name || l.assigned_sales_exec || '',
            conversationSummary: l.conversation_summary || '',
            chatHistory: [],
            voiceTranscripts: [],
            timelineEvents: [],
            notes: [],
            createdAt: l.created_at
          }));
          setLeads(formattedLeads);
        } else {
          setLeads([]);
        }

        // 5. Fetch Sales Executives via API/DB
        let dbExecs = await apiService.getExecutiveLeaderboard(tenantId);
        if (!dbExecs || dbExecs.length === 0) {
          dbExecs = await apiService.getSalesExecutives(tenantId);
        }

        let formattedExecs: SalesExecutive[] = [];
        if (dbExecs && dbExecs.length > 0) {
          formattedExecs = dbExecs.map((e: any) => ({
            id: e.id,
            tenantId: e.tenant_id || tenantId,
            name: e.name,
            email: e.email || `${e.name.toLowerCase().replace(/\s+/g, '.')}@prestige.com`,
            phone: e.phone || '+91 98765 43210',
            role: e.role || 'Sales Executive',
            systemRole: 'sales_exec',
            avatar: e.avatar_url || e.avatar || 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=120',
            status: 'Active',
            assignedProjects: ['Prestige Grand Pinnacle'],
            dealsClosed: Number(e.deals_closed || e.dealsClosed || 0),
            salesRevenue: typeof e.sales_revenue_cr === 'number' 
              ? `₹${e.sales_revenue_cr.toFixed(2)} Cr` 
              : (e.salesRevenue || '₹0.00 Cr'),
            conversionRate: e.conversion_rate || e.conversionRate || '0%',
            avgResponseTime: e.avg_response_time || e.avgResponseTime || '2 mins',
            badge: e.badge || '🏆 Top Executive'
          }));
          setSalesExecutives(formattedExecs);
        } else {
          setSalesExecutives([]);
        }

        // 6. Fetch Site Visit Bookings via API/DB
        const dbBookings = await apiService.getSiteVisitBookings(tenantId);
        if (dbBookings && dbBookings.length > 0) {
          const formattedBookings: SiteVisitBooking[] = dbBookings.map((b: any) => {
            const execId = b.assigned_sales_exec_id || b.assigned_sales_exec;
            const matchedExec = formattedExecs.find(e => e.id === execId || e.name === execId);
            const resolvedExecName = matchedExec 
              ? matchedExec.name 
              : (b.assigned_sales_exec && b.assigned_sales_exec !== 'Sales Executive' ? b.assigned_sales_exec : 'mistrAI');

            return {
              id: b.id,
              tenantId: b.tenant_id,
              leadId: b.lead_id,
              projectId: b.project_id,
              projectName: 'Prestige Falcon City',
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

        // Fetch Tenant Widget Branding Config from Supabase DB
        const dbWidgetConfig = await apiService.getWidgetConfig(tenantId);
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
      } catch (err) {
        console.warn('Tenant RPC fetch error:', err);
      }
    }

    // Always fetch tenant data from Supabase API on mount dynamically
    getActiveTenantUUID().then((tenantId: string) => {
      loadTenantScopedData(tenantId);
    });

    // Listen to authentication changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      const tenantId = session?.user?.user_metadata?.tenant_id || await getActiveTenantUUID();
      loadTenantScopedData(tenantId);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);


  // Payment & Subscription State
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState<boolean>(false);
  const [selectedPlanForPayment, setSelectedPlanForPayment] = useState<SubscriptionPlanId>('starter');
  const [activeSubscription, setActiveSubscription] = useState<{
    planId: SubscriptionPlanId;
    planName: string;
    status: string;
    validUntil: string;
    region: PaymentRegion;
  }>({
    planId: 'starter',
    planName: 'Starter Growth Plan',
    status: 'ACTIVE',
    validUntil: '2026-09-02',
    region: 'india'
  });

  const [transactions, setTransactions] = useState<PaymentTransaction[]>([
    {
      id: 'tx-1001',
      invoiceNo: 'INV-2026-0801',
      planId: 'starter',
      planName: 'Starter Plan',
      region: 'india',
      amount: 29498.82,
      currency: 'INR',
      paymentMethod: 'upi',
      paymentMethodLabel: 'UPI / PhonePe',
      status: 'SUCCESS',
      date: '2026-08-01',
      customerName: 'Rajesh Sharma',
      customerEmail: 'rajesh@developergroup.com',
      companyName: 'Apex Realty Developers',
      gstin: '36AAAAA0000A1Z5',
      baseAmount: 24999,
      taxAmount: 4499.82
    }
  ]);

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
    setActiveSubscription({
      planId: tx.planId,
      planName: tx.planName,
      status: 'ACTIVE',
      validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      region: tx.region
    });
    setNotificationCount(n => n + 1);
  };

  const [widgetConfig, setWidgetConfig] = useState<WidgetConfig>(() => {
    try {
      if (typeof window !== 'undefined') {
        const stored = localStorage.getItem('propsales_widget_config_global');
        if (stored) return JSON.parse(stored);
      }
    } catch {}
    return {
      themeColor: 'brand',
      position: 'bottom-right',
      agentName: 'PropSales AI Assistant',
      greetingText: 'Hi 👋 I\'m your AI Property Consultant. How can I help you today?',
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

  // Cross-tab synchronization listener
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'propsales_widget_config_global' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          setWidgetConfig(parsed);
        } catch {}
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const updateWidgetConfig = (newCfg: Partial<WidgetConfig>) => {
    setWidgetConfig(prev => {
      const updated = { ...prev, ...newCfg };
      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem('propsales_widget_config_global', JSON.stringify(updated));
          localStorage.setItem(`propsales_widget_config_${activeTenant.id}`, JSON.stringify(updated));
          localStorage.setItem('propsales_widget_config_saved', JSON.stringify(updated));
        }
      } catch {}
      
      apiService.updateWidgetConfig(updated, activeTenant.id).then(dbData => {
        if (dbData && typeof dbData === 'object' && dbData.themeColor) {
          setWidgetConfig(dbData);
        }
      }).catch(err => {
        console.warn('DB update error:', err);
      });

      return updated;
    });
  };

  const addNewProject = (projectData: Partial<Project>): Project => {
    const newProj: Project = {
      id: `proj-${Date.now()}`,
      tenantId: activeTenant.id,
      name: projectData.name || 'New Landmark Project',
      tagline: projectData.tagline || 'Modern luxury living at its finest.',
      location: projectData.location || 'Central Corridor',
      city: projectData.city || 'Metropolis',
      reraId: projectData.reraId || `PRM/KA/RERA/${Date.now().toString().slice(-6)}`,
      status: projectData.status || 'Newly Launched',
      totalUnits: projectData.totalUnits || 120,
      availableUnits: projectData.availableUnits || 95,
      priceRange: projectData.priceRange || '₹85L - ₹1.80Cr',
      minPriceLakhs: projectData.minPriceLakhs || 85,
      maxPriceLakhs: projectData.maxPriceLakhs || 180,
      possessionDate: projectData.possessionDate || 'Dec 2028',
      amenities: projectData.amenities || ['Clubhouse', 'Swimming Pool', 'EV Charging', 'Gym'],
      nearbyHighlights: projectData.nearbyHighlights || { schools: ['National School'], hospitals: ['City Hospital'], metro: ['Phase 2 Metro'] },
      banks: projectData.banks || ['HDFC', 'SBI', 'ICICI'],
      galleryImages: projectData.galleryImages || [
        'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&q=80&w=1000'
      ],
      documents: projectData.documents || [
        {
          id: `doc-${Date.now()}`,
          projectId: `proj-${Date.now()}`,
          name: `${projectData.name || 'Project'}_Brochure.pdf`,
          category: 'Brochure',
          fileSize: '4.8 MB',
          uploadDate: new Date().toISOString().split('T')[0],
          status: 'Indexed',
          vectorChunks: 342
        }
      ],
      faqs: projectData.faqs || [
        { question: 'What is the possession date?', answer: 'December 2028 registered under RERA.' }
      ]
    };

    setProjects(prev => [newProj, ...prev]);
    setActiveProject(newProj);

    // Persist via clean RPC API to Supabase (inspectable in Network Tab)
    apiService.createProject({
      tenantId: activeTenant.id || '11111111-1111-1111-1111-111111111111',
      name: newProj.name,
      tagline: newProj.tagline,
      location: newProj.location,
      city: newProj.city,
      reraId: newProj.reraId,
      status: newProj.status,
      totalUnits: newProj.totalUnits,
      availableUnits: newProj.availableUnits,
      priceRangeStr: newProj.priceRange,
      minPriceLakhs: newProj.minPriceLakhs,
      maxPriceLakhs: newProj.maxPriceLakhs
    }).then(createdDbRow => {
      if (createdDbRow && createdDbRow.id) {
        setProjects(prev => prev.map(p => p.id === newProj.id ? { ...p, id: createdDbRow.id } : p));
        setActiveProject(prev => prev.id === newProj.id ? { ...prev, id: createdDbRow.id } : prev);
      }
    }).catch(err => {
      console.warn('RPC createProject notice:', err.message);
    });

    return newProj;
  };

  // Sync dark class on <html>
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  const toggleDarkMode = () => setDarkMode(prev => !prev);

  const setActiveTenant = (tenant: Tenant) => {
    setActiveTenantState(tenant);
    const tenantProjects = projects.filter(p => p.tenantId === tenant.id);
    if (tenantProjects.length > 0) {
      setActiveProject(tenantProjects[0]);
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
    setNotificationCount(n => n + 1);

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
      conversationSummary: newLead.conversationSummary
    }).then(createdLead => {
      if (createdLead && createdLead.id) {
        setLeads(prev => prev.map(l => l.id === newLead.id ? { ...l, id: createdLead.id } : l));
      }
    }).catch(err => {
      console.warn('Supabase lead insert notice:', err.message);
    });

    return newLead;
  };

  const createSiteVisitBooking = (bookingData: any): SiteVisitBooking => {
    const rawExecId = bookingData.assignedSalesExecId || bookingData.assigned_sales_exec_id;
    const rawExecName = bookingData.assignedSalesExec || bookingData.assigned_sales_exec;
    
    const matchedExec = salesExecutives.find(e => e.id === rawExecId || e.name === rawExecName);
    const resolvedExecId = rawExecId || (matchedExec ? matchedExec.id : 'b1111111-1111-4111-a111-111111111111');
    const resolvedExecName = rawExecName || (matchedExec ? matchedExec.name : 'mistrAI');

    const newBooking: SiteVisitBooking = {
      id: `bk-${Math.floor(Math.random() * 900) + 100}`,
      tenantId: activeTenant.id,
      leadId: bookingData.leadId || bookingData.lead_id || 'lead-new',
      projectId: activeProject.id,
      projectName: activeProject.name,
      buyerName: bookingData.buyerName || bookingData.buyer_name || 'Valued Buyer',
      buyerPhone: bookingData.buyerPhone || bookingData.buyer_phone || '+91 98765 43210',
      buyerEmail: bookingData.buyerEmail || bookingData.buyer_email || 'buyer@example.com',
      visitDate: bookingData.visitDate || bookingData.visit_date || '2026-08-05',
      visitTime: bookingData.visitTime || bookingData.visit_time || '03:00 PM',
      visitorsCount: bookingData.visitorsCount || bookingData.visitors_count || 2,
      preferredConfig: bookingData.preferredConfig || bookingData.preferred_config || '3 BHK',
      status: 'Confirmed',
      assignedSalesExec: resolvedExecName,
      assignedSalesExecId: resolvedExecId,
      bookingType: bookingData.bookingType || bookingData.booking_type || 'Manual',
      notes: bookingData.notes || 'Scheduled via PropSales AI Assistant',
      createdAt: new Date().toISOString()
    };

    setBookings(prev => [newBooking, ...prev]);
    setNotificationCount(n => n + 1);

    // Persist to Supabase via clean apiService
    apiService.createSiteVisit({
      tenantId: activeTenant.id,
      projectId: activeProject.id,
      leadId: newBooking.leadId,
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
    }).catch(err => {
      console.warn('Supabase site visit insert notice:', err.message);
    });

    // Also update or add lead status
    setLeads(prev => prev.map(l => {
      if (l.phone === newBooking.buyerPhone || l.id === newBooking.leadId) {
        return {
          ...l,
          status: 'Site Visit Booked',
          visitDate: `${newBooking.visitDate} ${newBooking.visitTime}`,
          timelineEvents: [
            {
              id: `evt-${Date.now()}`,
              title: 'Site Visit Scheduled',
              description: `Date: ${newBooking.visitDate} at ${newBooking.visitTime}`,
              timestamp: 'Just now',
              type: 'visit_booked'
            },
            ...l.timelineEvents
          ]
        };
      }
      return l;
    }));

    return newBooking;
  };

  const rescheduleSiteVisitBooking = async (bookingId: string, newDate: string, newTime: string) => {
    setBookings(prev => prev.map(b => b.id === bookingId ? { ...b, visitDate: newDate, visitTime: newTime, status: 'Rescheduled' } : b));
    try {
      await apiService.rescheduleSiteVisit(bookingId, newDate, newTime);
    } catch (e) {
      console.warn('rescheduleSiteVisit error:', e);
    }
  };

  const cancelSiteVisitBooking = async (bookingId: string, reason?: string) => {
    setBookings(prev => prev.map(b => b.id === bookingId ? { ...b, status: 'Cancelled' } : b));
    try {
      await apiService.cancelSiteVisit(bookingId, reason || 'Cancelled by User');
    } catch (e) {
      console.warn('cancelSiteVisit error:', e);
    }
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
      supabase.from('leads').update({ status }).eq('id', leadId).then(({ error }) => {
        if (error) console.warn('Supabase lead status update notice:', error.message);
      });
    }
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
      const validExecId = (salesExecId && salesExecId.includes('-')) ? salesExecId : null;
      supabase.from('leads').update({ assigned_sales_exec_id: validExecId }).eq('id', leadId).then(({ error }) => {
        if (error) console.warn('Supabase lead assign executive notice:', error.message);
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
      id: `doc-${Date.now()}`,
      projectId,
      name: docData.name || 'Project_Document.pdf',
      category: docData.category || 'Brochure',
      fileSize: docData.fileSize || '3.5 MB',
      uploadDate: new Date().toISOString().split('T')[0],
      status: 'Indexed',
      vectorChunks: Math.floor(Math.random() * 200) + 100
    };

    setProjects(prev => prev.map(p => {
      if (p.id === projectId) {
        const updated = {
          ...p,
          documents: [newDoc, ...(p.documents || [])]
        };
        if (activeProject && activeProject.id === projectId) {
          setActiveProject(updated);
        }
        return updated;
      }
      return p;
    }));
  };

  const addFlat = (flatData: Partial<Flat>): Flat => {
    const newFlat: Flat = {
      id: `flat-${Date.now()}`,
      projectId: activeProject.id,
      projectName: activeProject.name,
      unitNumber: flatData.unitNumber || 'A-101',
      tower: flatData.tower || 'Tower A - Solitaire',
      floor: flatData.floor || 1,
      config: flatData.config || '2 BHK',
      areaSqFt: flatData.areaSqFt || 1200,
      priceLakhs: flatData.priceLakhs || 85,
      facing: flatData.facing || 'East',
      balconies: flatData.balconies || 2,
      parkingSpots: flatData.parkingSpots || 1,
      view: flatData.view || 'Garden View',
      possessionDate: flatData.possessionDate || 'Dec 2028',
      status: flatData.status || 'Available',
      floorPlanUrl: flatData.floorPlanUrl || 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&q=80&w=600'
    };

    setFlats(prev => [newFlat, ...prev]);

    // Persist via clean RPC API
    apiService.createFlat({
      tenantId: activeTenant.id || '11111111-1111-1111-1111-111111111111',
      projectId: activeProject.id && !activeProject.id.includes('proj-') ? activeProject.id : '44444444-4444-4444-4444-444444444444',
      unitNumber: newFlat.unitNumber,
      tower: newFlat.tower,
      floor: newFlat.floor,
      config: newFlat.config,
      areaSqFt: newFlat.areaSqFt,
      priceLakhs: newFlat.priceLakhs,
      facing: newFlat.facing,
      balconies: newFlat.balconies,
      parkingSpots: newFlat.parkingSpots,
      viewType: newFlat.view,
      status: newFlat.status
    }).catch(err => {
      console.warn('RPC createFlat notice:', err.message);
    });

    return newFlat;
  };

  const updateFlat = (flatId: string, updatedData: Partial<Flat>) => {
    setFlats(prev => prev.map(f => {
      if (f.id === flatId) {
        return { ...f, ...updatedData };
      }
      return f;
    }));

    if (!flatId.includes('flat-')) {
      supabase.from('flats').update({
        status: updatedData.status,
        price_lakhs: updatedData.priceLakhs
      }).eq('id', flatId).then(({ error }) => {
        if (error) console.warn('Supabase flat update notice:', error.message);
      });
    }
  };

  const deleteFlat = (flatId: string) => {
    setFlats(prev => prev.filter(f => f.id !== flatId));
    if (!flatId.includes('flat-')) {
      supabase.from('flats').delete().eq('id', flatId).then(({ error }) => {
        if (error) console.warn('Supabase flat delete notice:', error.message);
      });
    }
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
      avatar: execData.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=120',
      status: execData.status || 'Active',
      assignedProjects: execData.assignedProjects && execData.assignedProjects.length > 0 ? execData.assignedProjects : [activeProject.name],
      dealsClosed: execData.dealsClosed || 0,
      salesRevenue: execData.salesRevenue || '₹0.00 Cr',
      conversionRate: execData.conversionRate || '85%',
      avgResponseTime: execData.avgResponseTime || '3 mins',
      badge: execData.badge || '✨ New Executive',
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
      avatar: newExec.avatar,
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

    apiService.updateSalesExecutive(execId, updatedData).catch(err => console.warn('Supabase updateSalesExecutive notice:', err));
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

  const clearNotifications = () => setNotificationCount(0);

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
        createSiteVisitBooking,
        rescheduleSiteVisitBooking,
        cancelSiteVisitBooking,
        assignSalesExecToBooking,
        updateLeadStatus,

        assignSalesExec,
        addSalesNote,
        addDocumentToProject,
        addNewProject,
        addFlat,
        updateFlat,
        deleteFlat,
        widgetConfig,
        updateWidgetConfig,
        notificationCount,
        clearNotifications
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
