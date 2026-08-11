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
}

export interface Project {
  id: string;
  tenantId: string;
  name: string;
  tagline: string;
  location: string;
  city: string;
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

export type FlatConfig = '1 BHK' | '2 BHK' | '3 BHK' | '4 BHK' | 'Penthouse';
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
  facing: 'East' | 'North-East' | 'West' | 'North' | 'South';
  balconies: number;
  parkingSpots: number;
  view: 'Clubhouse View' | 'Garden View' | 'Cityscape' | 'Pool View';
  possessionDate: string;
  status: FlatStatus;
  floorPlanUrl: string;
  images?: string[];
}

export type LeadScoreCategory = 'HOT' | 'WARM' | 'COLD';
export type LeadStatus = 'New' | 'Contacted' | 'Site Visit Booked' | 'Negotiation' | 'Closed Won' | 'Lost';

export interface LeadTimelineEvent {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  type: 'ai_chat' | 'voice_call' | 'visit_booked' | 'sales_note' | 'status_change';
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

export type WidgetThemeColor = 'brand' | 'gold' | 'emerald' | 'obsidian' | 'rose' | 'violet';
export type WidgetPosition = 'bottom-right' | 'bottom-left';

export interface WidgetConfig {
  themeColor: WidgetThemeColor;
  position: WidgetPosition;
  agentName: string;
  greetingText: string;
  avatarUrl?: string;
  builderLogo?: string;
  primaryHex: string;
  enabledFeatures: {
    chat: boolean;
    voice: boolean;
    recommend: boolean;
    compare: boolean;
    booking: boolean;
  };
}

