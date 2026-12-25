export type UserRole = 'super_admin' | 'builder_admin' | 'sales_exec' | 'buyer';

export type SalesExecutiveRole = 'Sales Manager' | 'Senior Executive' | 'Junior Executive' | 'Lead Specialist';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  tenantId: string;
  tenantName: string;
  avatar: string;
}

export interface SalesExecutive {
  id: string;
  tenantId: string;
  name: string;
  email: string;
  phone: string;
  role: SalesExecutiveRole;
  systemRole: UserRole;
  avatar: string;
  status: 'Active' | 'On Leave' | 'Inactive';
  assignedProjects: string[];
  dealsClosed: number;
  salesRevenue: string;
  conversionRate: string;
  avgResponseTime: string;
  badge?: string;
  joinedDate: string;
  canViewAdminDashboard?: boolean;
}

export type SubscriptionTier = 'Starter' | 'Growth' | 'Enterprise';

export interface Tenant {
  id: string;
  name: string;
  logo: string;
  plan: SubscriptionTier;
  status: 'Active' | 'Trialing' | 'Suspended';
  totalProjects: number;
  totalLeads: number;
  monthlyConversations: number;
  maxConversations: number;
  memberCount: number;
  joinedDate: string;
  address?: string;
  contactPhone?: string;
  contactEmail?: string;
  reraNumber?: string;
  gstin?: string;
}

export type PropertyType =
  | 'Flats / Apartments'
  | 'Bungalows / Villas'
  | 'Tenements / Row Houses'
  | 'Shops / Commercial Complex'
  | 'Mixed-Use Complex'
  | 'Plots / Land';

export interface ProjectCharacteristics {
  unitTypes?: string[];
  totalFloorsOrBlocks?: string;
  areaRangeSqFt?: string;
  parkingDetails?: string;
  facingOptions?: string[];
  furnishingStatus?: string;
  highlights?: string[];
}

export interface Project {
  id: string;
  tenantId: string;
  name: string;
  tagline: string;
  propertyType?: PropertyType | string;
  characteristics?: ProjectCharacteristics;
  location: string;
  city: string;
  pincode?: string;
  reraId: string;
  status: 'Under Construction' | 'Ready to Move' | 'Newly Launched';
  totalUnits: number;
  availableUnits: number;
  priceRange: string; // e.g. "₹75L - ₹1.85Cr"
  minPriceLakhs: number;
  maxPriceLakhs: number;
  possessionDate: string;
  amenities: string[];
  nearbyHighlights: {
    schools: string[];
    hospitals: string[];
    metro: string[];
    propertyType?: string;
    characteristics?: ProjectCharacteristics;
    possessionLabel?: string;
  };
  banks: string[];
  galleryImages: string[];
  documents: ProjectDocument[];
  faqs: { question: string; answer: string }[];
}

export interface ProjectDocument {
  id: string;
  projectId: string;
  name: string;
  category: 'Brochure' | 'Price Sheet' | 'Floor Plan' | 'RERA Doc' | 'Payment Plan' | 'Legal';
  fileSize: string;
  uploadDate: string;
  status: 'Indexed' | 'Processing' | 'Failed';
  vectorChunks: number;
}

export type FlatConfig =
  | '1 BHK'
  | '2 BHK'
  | '3 BHK'
  | '4 BHK'
  | 'Penthouse'
  | 'Bungalow'
  | 'Tenement'
  | 'Shop'
  | 'Complex Unit'
  | string;
export type FlatStatus = 'Available' | 'Reserved' | 'Sold';

export interface Flat {
  id: string;
  projectId: string;
  projectName: string;
  unitNumber: string;
  tower: string;
  floor: number;
  config: FlatConfig;
  areaSqFt: number;
  priceLakhs: number;
  facing: string;
  balconies: number;
  parkingSpots: number;
  view: string;
  possessionDate: string;
  status: FlatStatus;
  floorPlanUrl: string;
  images?: string[];
}

export type LeadScoreCategory = 'HOT' | 'WARM' | 'COLD';
export type LeadStatus =
  | 'New'
  | 'Contacted'
  | 'Site Visit Booked'
  | 'Quote Sent'
  | 'Negotiation'
  | 'Closed Won'
  | 'Lost';

export interface LeadTimelineEvent {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  type: 'ai_chat' | 'voice_call' | 'visit_booked' | 'quote_created' | 'buyer_converted' | 'sales_note' | 'status_change';
}

export interface LeadQuote {
  id: string;
  leadId: string;
  projectId?: string;
  quoteRef: string;
  unitId?: string;
  unitNumber?: string;
  config: string;
  quotedPriceLakhs: number;
  discountLakhs: number;
  finalPriceLakhs: number;
  tokenAmountLakhs?: number;
  paymentPlan?: string;
  validUntil?: string;
  notes?: string;
  status: 'Sent' | 'Negotiating' | 'Accepted' | 'Superseded' | 'Expired';
  createdBy?: string;
  createdAt: string;
  sharedCount?: number;
  lastSharedChannel?: string;
  lastSharedAt?: string;
}

export interface BuilderAdminTimelineBucket {
  label: string;
  leadsCount: number;
  hotLeadsCount: number;
  siteBookingsCount: number;
  quotesSentCount: number;
  buyersConvertedCount: number;
  estimatedRevenueLakhs: number;
  realizedRevenueLakhs: number;
}

export interface BuilderAdminDashboardData {
  rangeDays: number;
  projectId: string | null;
  kpis: {
    totalLeads: number;
    hotLeads: number;
    warmLeads: number;
    coldLeads: number;
    totalBookings: number;
    confirmedBookings: number;
    completedBookings: number;
    rescheduledBookings: number;
    cancelledBookings: number;
    bookingCompletionRate: number;
    totalQuotesSent: number;
    totalQuotedValueLakhs: number;
    avgQuoteValueLakhs: number;
    negotiatingDeals: number;
    buyersConverted: number;
    lostLeads: number;
    leadToVisitRate: number;
    visitToQuoteRate: number;
    quoteToBuyerRate: number;
    overallLeadToBuyerRate: number;
    avgDaysToConvert: number;
    realizedRevenueLakhs: number;
    quotedPipelineLakhs: number;
    weightedEstimatedRevenueLakhs: number;
    estimatedTotalRevenueLakhs: number;
    availableInventoryValueLakhs: number;
    totalUnits: number;
    availableUnits: number;
    reservedUnits: number;
    soldUnits: number;
    sellThroughPct: number;
  };
  timelineBars: BuilderAdminTimelineBucket[];
  stageFunnel: {
    stage: string;
    count: number;
    pctOfLeads: number;
    stageValueLakhs: number;
  }[];
  projectBreakdown: {
    projectId: string;
    projectName: string;
    leads: number;
    bookings: number;
    quotes: number;
    buyersWon: number;
    soldUnits: number;
    totalUnits: number;
    realizedRevenueLakhs: number;
    estimatedRevenueLakhs: number;
  }[];
  sourceBreakdown: {
    source: string;
    leads: number;
    quotes: number;
    buyersWon: number;
    conversionRate: number;
    estimatedRevenueLakhs: number;
  }[];
  executivePerformance: {
    id: string;
    name: string;
    role: string;
    assignedLeads: number;
    bookingsCount: number;
    quotesSent: number;
    buyersClosed: number;
    realizedRevenueLakhs: number;
    estimatedPipelineLakhs: number;
    conversionRate: number;
  }[];
  bookingStatusBreakdown: { status: string; count: number }[];
  bookingSourceBreakdown: { source: string; count: number }[];
  inventoryConfigBreakdown: {
    config: string;
    totalUnits: number;
    soldUnits: number;
    availableUnits: number;
    inventoryValueLakhs: number;
    realizedValueLakhs: number;
  }[];
}

export interface Lead {
  id: string;
  tenantId: string;
  projectId: string;
  projectName: string;
  name: string;
  phone: string;
  email: string;
  budget: string;
  budgetLakhs: number;
  preferredConfig: FlatConfig;
  timeline: string; // e.g. "Immediate", "Within 3 Months", "6+ Months"
  loanRequired: boolean;
  useType: 'Self Use' | 'Investment';
  visitDate?: string;
  leadScore: LeadScoreCategory;
  scoreReason: string;
  source: 'AI Web Widget' | 'WhatsApp Bot' | 'ElevenLabs Voice AI' | 'Direct Referral' | 'Walk-in / Office' | 'Manual Builder Entry' | 'Channel Partner';
  status: LeadStatus;
  assignedSalesExecId?: string;
  assignedSalesExecName?: string;
  conversationSummary: string;
  chatHistory: { sender: 'user' | 'ai'; message: string; timestamp: string }[];
  voiceTranscripts?: { speaker: 'Buyer' | 'PropSales Voice AI'; text: string; timestamp: string }[];
  timelineEvents: LeadTimelineEvent[];
  notes: { id: string; author: string; text: string; date: string }[];
  createdAt: string;
}

export interface SiteVisitBooking {
  id: string;
  tenantId: string;
  leadId: string;
  projectId: string;
  projectName: string;
  buyerName: string;
  buyerPhone: string;
  buyerEmail: string;
  visitDate: string;
  visitTime: string;
  visitorsCount: number;
  preferredConfig: string;
  status: 'Confirmed' | 'Completed' | 'Rescheduled' | 'Cancelled';
  assignedSalesExec: string;
  assignedSalesExecId?: string;
  bookingType?: 'Manual' | 'Chatbot' | 'WhatsApp';
  source?: string;
  notes?: string;
  createdAt: string;
}




export interface AIAnalyticsData {
  mostRequestedFlat: string;
  avgBuyerBudgetLakhs: number;
  topObjections: { objection: string; percentage: number }[];
  peakEnquiryHours: { hour: string; count: number }[];
  bhkDemand: { config: string; count: number; percentage: number }[];
  conversionFunnel: { stage: string; count: number; rate: number }[];
}

export interface SubscriptionPlan {
  id: string;
  name: SubscriptionTier;
  monthlyPrice: number;
  maxProjects: number | 'Unlimited';
  maxConversations: number | 'Unlimited';
  maxTeamMembers: number;
  features: string[];
  popular?: boolean;
}

export type WidgetThemeColor = 'brand' | 'gold' | 'emerald' | 'obsidian' | 'rose' | 'violet' | 'custom' | (string & {});
export type WidgetPosition = 'bottom-right' | 'bottom-left';

export interface WidgetConfig {
  themeColor: WidgetThemeColor;
  position: WidgetPosition;
  agentName: string;
  greetingText: string;
  avatarUrl?: string;
  builderLogo?: string;
  primaryHex: string;
  widgetMode?: 'ai_only' | 'whatsapp' | 'dual_combined';
  enabledFeatures: {
    chat: boolean;
    voice: boolean;
    recommend: boolean;
    compare: boolean;
    booking: boolean;
  };
}

export type NotificationType =
  | 'booking_created'
  | 'booking_completed'
  | 'lead_added'
  | 'inventory_added'
  | 'project_added'
  | 'system_auth'
  | (string & {});

export interface AppNotification {
  id: string;
  tenantId?: string;
  title: string;
  message: string;
  type: NotificationType;
  read: boolean;
  targetId?: string;
  linkPath?: string;
  createdAt: string;
}

export interface WhatsAppPrebuiltMessage {
  id: string;
  label: string;
  icon: string;
  category: string;
  message_text: string;
}

