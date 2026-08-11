import {
  Tenant,
  User,
  Project,
  Flat,
  Lead,
  SiteVisitBooking,
  AIAnalyticsData,
  SubscriptionPlan
} from '../types';

export const mockTenants: Tenant[] = [
  {
    id: 'tenant-prestige',
    name: 'Prestige Group Builders',
    logo: '🏢',
    plan: 'Enterprise',
    status: 'Active',
    totalProjects: 4,
    totalLeads: 482,
    monthlyConversations: 8420,
    maxConversations: 25000,
    memberCount: 18,
    joinedDate: '2025-01-15',
  },
  {
    id: 'tenant-dlf',
    name: 'DLF Urban Developers',
    logo: '🏛️',
    plan: 'Growth',
    status: 'Active',
    totalProjects: 2,
    totalLeads: 215,
    monthlyConversations: 3100,
    maxConversations: 10000,
    memberCount: 8,
    joinedDate: '2025-03-10',
  },
  {
    id: 'tenant-apex',
    name: 'Apex Realty & Infrastructure',
    logo: '🏙️',
    plan: 'Starter',
    status: 'Active',
    totalProjects: 1,
    totalLeads: 94,
    monthlyConversations: 850,
    maxConversations: 1000,
    memberCount: 3,
    joinedDate: '2025-06-01',
  }
];

export const mockUsers: User[] = [
  {
    id: 'user-super-1',
    name: 'Alexandra Vance',
    email: 'alexandra@propsales.ai',
    role: 'super_admin',
    tenantId: 'tenant-prestige',
    tenantName: 'PropSales AI Platform HQ',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=120'
  },
  {
    id: 'user-builder-1',
    name: 'Vikramaditya Roy',
    email: 'vikram.roy@prestige.com',
    role: 'builder_admin',
    tenantId: 'tenant-prestige',
    tenantName: 'Prestige Group Builders',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=120'
  },
  {
    id: 'user-sales-1',
    name: 'Rohan Sharma',
    email: 'rohan.s@prestige.com',
    role: 'sales_exec',
    tenantId: 'tenant-prestige',
    tenantName: 'Prestige Group Builders',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=120'
  },
  {
    id: 'user-buyer-demo',
    name: 'Ananya Gupta',
    email: 'ananya.gupta@gmail.com',
    role: 'buyer',
    tenantId: 'tenant-prestige',
    tenantName: 'Home Buyer Portal',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=120'
  }
];

export const mockProjects: Project[] = [
  {
    id: 'proj-pinnacle',
    tenantId: 'tenant-prestige',
    name: 'Prestige Grand Pinnacle',
    tagline: 'Ultra-Luxury 2, 3 & 4 BHK Sky Residences Overlooking Central Park',
    location: 'Sector 62, Golf Course Ext. Road',
    city: 'Gurugram, NCR',
    reraId: 'PRM/KA/RERA/1251/310/PR/240120/006521',
    status: 'Under Construction',
    totalUnits: 320,
    availableUnits: 84,
    priceRange: '₹85L - ₹2.40Cr',
    minPriceLakhs: 85,
    maxPriceLakhs: 240,
    possessionDate: 'December 2027',
    amenities: [
      'Infinity Edge Swimming Pool',
      '50,000 sq.ft Clubhouse',
      'Automated Multi-tier Security',
      'Tennis & Pickleball Courts',
      'EV Charging Stations',
      'Private Theatre & Cigar Lounge',
      'Co-Working Lounge & Cafe'
    ],
    nearbyHighlights: {
      schools: ['The Heritage School (1.2 km)', 'DPS International (2.5 km)'],
      hospitals: ['Fortis Healthcare (3.0 km)', 'Medanta Medicity (6.0 km)'],
      metro: ['Sector 55 Metro Station (800m)', 'Cyber City Rapid (12 min drive)']
    },
    banks: ['HDFC Bank', 'ICICI Bank', 'State Bank of India', 'Axis Bank', 'Kotak Mahindra'],
    galleryImages: [
      'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&q=80&w=800',
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&q=80&w=800',
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&q=80&w=800',
      'https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&q=80&w=800'
    ],
    documents: [
      {
        id: 'doc-1',
        projectId: 'proj-pinnacle',
        name: 'Prestige_Grand_Pinnacle_Master_Brochure.pdf',
        category: 'Brochure',
        fileSize: '14.2 MB',
        uploadDate: '2026-07-10',
        status: 'Indexed',
        vectorChunks: 420
      },
      {
        id: 'doc-2',
        projectId: 'proj-pinnacle',
        name: 'Inventory_Price_Sheet_Q3_2026.xlsx',
        category: 'Price Sheet',
        fileSize: '2.8 MB',
        uploadDate: '2026-07-28',
        status: 'Indexed',
        vectorChunks: 180
      },
      {
        id: 'doc-3',
        projectId: 'proj-pinnacle',
        name: 'RERA_Approval_Certificates_Phase1.pdf',
        category: 'RERA Doc',
        fileSize: '5.1 MB',
        uploadDate: '2026-06-15',
        status: 'Indexed',
        vectorChunks: 95
      },
      {
        id: 'doc-4',
        projectId: 'proj-pinnacle',
        name: 'Flexi_Payment_Plan_Construction_Linked.pdf',
        category: 'Payment Plan',
        fileSize: '1.4 MB',
        uploadDate: '2026-07-20',
        status: 'Indexed',
        vectorChunks: 64
      }
    ],
    faqs: [
      {
        question: 'What is the possession date for Prestige Grand Pinnacle?',
        answer: 'Phase 1 possession is scheduled for December 2027 as per RERA registration.'
      },
      {
        question: 'What is the booking amount required?',
        answer: 'The initial booking amount is ₹5,000,000 for 2 BHK and ₹10,000,000 for 3/4 BHK, payable via RTGS/Cheque.'
      },
      {
        question: 'Are home loans approved by major nationalized banks?',
        answer: 'Yes! Approved by HDFC, SBI, ICICI, Axis Bank, and Kotak with special pre-sanctioned low interest rates.'
      }
    ]
  },
  {
    id: 'proj-verdant',
    tenantId: 'tenant-prestige',
    name: 'Prestige Verdant Palms',
    tagline: 'Eco-Friendly Smart Villas & Independent Floors',
    location: 'Sarjapur Main Road',
    city: 'Bengaluru',
    reraId: 'PRM/KA/RERA/1251/308/PR/230910/004200',
    status: 'Newly Launched',
    totalUnits: 140,
    availableUnits: 52,
    priceRange: '₹1.40Cr - ₹3.20Cr',
    minPriceLakhs: 140,
    maxPriceLakhs: 320,
    possessionDate: 'June 2028',
    amenities: [
      'Solar Powered Common Areas',
      'Private Terrace Gardens',
      'Olympic-sized Swimming Pool',
      'Organic Farm & Herbal Park'
    ],
    nearbyHighlights: {
      schools: ['Oakridge International', 'Inventure Academy'],
      hospitals: ['Columbia Asia Hospital', 'Manipal Hospital'],
      metro: ['Carmelaram Railway Station', 'Sarjapur Outer Ring Road Metro']
    },
    banks: ['HDFC Bank', 'ICICI Bank', 'SBI'],
    galleryImages: [
      'https://images.unsplash.com/photo-1613977257363-707ba9348227?auto=format&fit=crop&q=80&w=800'
    ],
    documents: [
      {
        id: 'doc-v1',
        projectId: 'proj-verdant',
        name: 'Verdant_Palms_Villa_Brochure.pdf',
        category: 'Brochure',
        fileSize: '18.5 MB',
        uploadDate: '2026-07-01',
        status: 'Indexed',
        vectorChunks: 310
      }
    ],
    faqs: []
  }
];

export const mockFlats: Flat[] = [
  {
    id: 'flat-101',
    projectId: 'proj-pinnacle',
    projectName: 'Prestige Grand Pinnacle',
    unitNumber: 'A-804',
    tower: 'Tower A - Solitaire',
    floor: 8,
    config: '2 BHK',
    areaSqFt: 1350,
    priceLakhs: 88.5,
    facing: 'East',
    balconies: 2,
    parkingSpots: 1,
    view: 'Garden View',
    possessionDate: 'Dec 2027',
    status: 'Available',
    floorPlanUrl: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&q=80&w=600',
    images: [
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&q=80&w=800',
      'https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&q=80&w=800',
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&q=80&w=800'
    ]
  },
  {
    id: 'flat-102',
    projectId: 'proj-pinnacle',
    projectName: 'Prestige Grand Pinnacle',
    unitNumber: 'A-1204',
    tower: 'Tower A - Solitaire',
    floor: 12,
    config: '3 BHK',
    areaSqFt: 1850,
    priceLakhs: 128.0,
    facing: 'North-East',
    balconies: 3,
    parkingSpots: 2,
    view: 'Clubhouse View',
    possessionDate: 'Dec 2027',
    status: 'Available',
    floorPlanUrl: 'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&q=80&w=600',
    images: [
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&q=80&w=800',
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&q=80&w=800',
      'https://images.unsplash.com/photo-1600585152220-90363fe7e115?auto=format&fit=crop&q=80&w=800'
    ]
  },
  {
    id: 'flat-103',
    projectId: 'proj-pinnacle',
    projectName: 'Prestige Grand Pinnacle',
    unitNumber: 'B-1502',
    tower: 'Tower B - Zenith',
    floor: 15,
    config: '3 BHK',
    areaSqFt: 1980,
    priceLakhs: 142.5,
    facing: 'East',
    balconies: 3,
    parkingSpots: 2,
    view: 'Pool View',
    possessionDate: 'Dec 2027',
    status: 'Available',
    floorPlanUrl: 'https://images.unsplash.com/photo-1600573472591-ee6b68d14c68?auto=format&fit=crop&q=80&w=600',
    images: [
      'https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&q=80&w=800',
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&q=80&w=800',
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&q=80&w=800'
    ]
  },
  {
    id: 'flat-104',
    projectId: 'proj-pinnacle',
    projectName: 'Prestige Grand Pinnacle',
    unitNumber: 'B-2101',
    tower: 'Tower B - Zenith',
    floor: 21,
    config: '4 BHK',
    areaSqFt: 2750,
    priceLakhs: 215.0,
    facing: 'North-East',
    balconies: 4,
    parkingSpots: 3,
    view: 'Cityscape',
    possessionDate: 'Dec 2027',
    status: 'Available',
    floorPlanUrl: 'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&q=80&w=600',
    images: [
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&q=80&w=800',
      'https://images.unsplash.com/photo-1600585152220-90363fe7e115?auto=format&fit=crop&q=80&w=800',
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&q=80&w=800'
    ]
  },
  {
    id: 'flat-105',
    projectId: 'proj-pinnacle',
    projectName: 'Prestige Grand Pinnacle',
    unitNumber: 'A-402',
    tower: 'Tower A - Solitaire',
    floor: 4,
    config: '2 BHK',
    areaSqFt: 1280,
    priceLakhs: 82.0,
    facing: 'West',
    balconies: 2,
    parkingSpots: 1,
    view: 'Garden View',
    possessionDate: 'Dec 2027',
    status: 'Reserved',
    floorPlanUrl: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&q=80&w=600',
    images: [
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&q=80&w=800',
      'https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&q=80&w=800'
    ]
  }
];

export const mockLeads: Lead[] = [
  {
    id: 'lead-1001',
    tenantId: 'tenant-prestige',
    projectId: 'proj-pinnacle',
    projectName: 'Prestige Grand Pinnacle',
    name: 'Ananya Gupta',
    phone: '+91 98765 43210',
    email: 'ananya.g@techcorp.io',
    budget: '₹1.20Cr - ₹1.50Cr',
    budgetLakhs: 135,
    preferredConfig: '3 BHK',
    timeline: 'Immediate',
    loanRequired: true,
    useType: 'Self Use',
    visitDate: '2026-08-03T15:00:00Z',
    leadScore: 'HOT',
    scoreReason: 'Budget match (>₹1.3Cr), requested site visit for Sunday 3 PM, high engagement (8 questions on loans & 3 BHK Clubhouse view).',
    source: 'AI Web Widget',
    status: 'Site Visit Booked',
    assignedSalesExecId: 'user-sales-1',
    assignedSalesExecName: 'Rohan Sharma',
    conversationSummary: 'Buyer is looking for a 3 BHK in Tower A/B with pool or clubhouse view. Wants bank loan assistance from HDFC. Scheduled site visit for Aug 3rd at 3:00 PM.',
    chatHistory: [
      { sender: 'user', message: 'Hi! Can you tell me what 3 BHK configurations are available below ₹1.5 Cr?', timestamp: '10:14 AM' },
      { sender: 'ai', message: 'Hello Ananya! 👋 We have two exceptional 3 BHK options at Prestige Grand Pinnacle within your budget:\n1. Unit A-1204 (1,850 sq.ft) on the 12th floor with Clubhouse View for ₹1.28 Cr.\n2. Unit B-1502 (1,980 sq.ft) on the 15th floor with Pool View for ₹1.42 Cr.\nWould you like to compare their floor plans or schedule a site visit?', timestamp: '10:14 AM' },
      { sender: 'user', message: 'Can you compare A-1204 and B-1502 side by side?', timestamp: '10:15 AM' },
      { sender: 'ai', message: 'Here is the comparison:\n• Price: A-1204 is ₹1.28 Cr vs B-1502 is ₹1.42 Cr\n• Area: 1,850 sq.ft vs 1,980 sq.ft\n• Facing: North-East vs East\n• View: Clubhouse View vs Resort Pool View\n• Parking: Both include 2 dedicated basement parking spots.', timestamp: '10:15 AM' },
      { sender: 'user', message: 'Great, I want to book a site visit this Sunday at 3 PM.', timestamp: '10:16 AM' }
    ],
    voiceTranscripts: [
      { speaker: 'Buyer', text: 'Hi, can I check if HDFC provides 80% loan on Prestige Grand Pinnacle?', timestamp: '10:18 AM' },
      { speaker: 'PropSales Voice AI', text: 'Yes, absolutely! HDFC Bank has pre-approved Prestige Grand Pinnacle for up to 80% LTV at preferred interest rates starting from 8.35%. Our site team can assist you with instant spot pre-approval.', timestamp: '10:18 AM' }
    ],
    timelineEvents: [
      { id: 'evt-1', title: 'Lead Created via Web AI Widget', description: 'Buyer submitted enquiry for 3 BHK.', timestamp: '10:14 AM', type: 'ai_chat' },
      { id: 'evt-2', title: 'AI Voice Conversation Completed', description: 'Inquired about HDFC loan approval rate.', timestamp: '10:18 AM', type: 'voice_call' },
      { id: 'evt-3', title: 'Site Visit Confirmed', description: 'Scheduled for Sunday Aug 3, 2026 at 03:00 PM.', timestamp: '10:20 AM', type: 'visit_booked' }
    ],
    notes: [
      { id: 'note-1', author: 'Rohan Sharma', text: 'Called buyer to confirm Sunday visit. Buyer requested sample flat walkthrough video before visit.', date: '2026-08-01 10:25 AM' }
    ],
    createdAt: '2026-08-01T10:14:00Z'
  },
  {
    id: 'lead-1002',
    tenantId: 'tenant-prestige',
    projectId: 'proj-pinnacle',
    projectName: 'Prestige Grand Pinnacle',
    name: 'Rajesh Kumar Mehta',
    phone: '+91 98112 88391',
    email: 'rk.mehta@investcorp.com',
    budget: '₹80L - ₹95L',
    budgetLakhs: 90,
    preferredConfig: '2 BHK',
    timeline: 'Within 3 Months',
    loanRequired: false,
    useType: 'Investment',
    leadScore: 'WARM',
    scoreReason: 'Looking for 2 BHK investment, high budget match for Unit A-804. No visit requested yet.',
    source: 'AI Web Widget',
    status: 'Contacted',
    assignedSalesExecId: 'user-sales-1',
    assignedSalesExecName: 'Rohan Sharma',
    conversationSummary: 'Interested in 2 BHK for rental yields. Inquired about possession timeline and expected rental returns.',
    chatHistory: [
      { sender: 'user', message: 'What is the price of 2 BHK flat A-804?', timestamp: 'Yesterday' },
      { sender: 'ai', message: 'Unit A-804 (2 BHK, 1,350 sq.ft) is priced at ₹88.5 Lakhs with East facing and Garden view.', timestamp: 'Yesterday' }
    ],
    timelineEvents: [
      { id: 'evt-10', title: 'AI Chat Session', description: 'Asked about 2 BHK A-804 pricing.', timestamp: 'Yesterday 4:30 PM', type: 'ai_chat' }
    ],
    notes: [],
    createdAt: '2026-07-31T16:30:00Z'
  },
  {
    id: 'lead-1003',
    tenantId: 'tenant-prestige',
    projectId: 'proj-pinnacle',
    projectName: 'Prestige Grand Pinnacle',
    name: 'Siddharth Varma',
    phone: '+91 97400 12345',
    email: 'siddharth.v@gmail.com',
    budget: '₹50L - ₹60L',
    budgetLakhs: 55,
    preferredConfig: '1 BHK',
    timeline: '6+ Months',
    loanRequired: true,
    useType: 'Self Use',
    leadScore: 'COLD',
    scoreReason: 'Budget (₹55L) is below project starting price (₹85L). Low likelihood of immediate conversion.',
    source: 'AI Web Widget',
    status: 'New',
    conversationSummary: 'Requested 1 BHK under ₹60L. AI informed that project starts at ₹85L for 2 BHK.',
    chatHistory: [],
    timelineEvents: [],
    notes: [],
    createdAt: '2026-07-30T11:20:00Z'
  },
  {
    id: 'lead-1004',
    tenantId: 'tenant-prestige',
    projectId: 'proj-pinnacle',
    projectName: 'Prestige Grand Pinnacle',
    name: 'Priya & Vikram Malhotra',
    phone: '+91 98200 44556',
    email: 'vikram.m@malhotragroup.in',
    budget: '₹1.80Cr - ₹2.20Cr',
    budgetLakhs: 200,
    preferredConfig: '4 BHK',
    timeline: 'Immediate',
    loanRequired: false,
    useType: 'Self Use',
    visitDate: '2026-08-03T11:00:00Z',
    leadScore: 'HOT',
    scoreReason: 'Requested 4 BHK Penthouse site visit via WhatsApp. High net-worth buyer with zero loan requirement.',
    source: 'WhatsApp Bot',
    status: 'Site Visit Booked',
    assignedSalesExecId: 'user-sales-1',
    assignedSalesExecName: 'Rohan Sharma',
    conversationSummary: 'WhatsApp chat session asking for 4 BHK Sky Suite brochure and site visit booking for tomorrow at 11 AM.',
    chatHistory: [
      { sender: 'user', message: 'Send me the 4 BHK penthouse pricing and brochure PDF.', timestamp: '2:30 PM' },
      { sender: 'ai', message: 'Here is the 4 BHK Sky Suite brochure! 4 BHK Penthouse (2,750 sq.ft) starts at ₹2.15 Cr.', timestamp: '2:30 PM' }
    ],
    timelineEvents: [
      { id: 'evt-101', title: 'WhatsApp Inquiry', description: 'Downloaded 4 BHK brochure.', timestamp: 'Today 2:30 PM', type: 'ai_chat' }
    ],
    notes: [],
    createdAt: new Date().toISOString()
  },
  {
    id: 'lead-1005',
    tenantId: 'tenant-prestige',
    projectId: 'proj-pinnacle',
    projectName: 'Prestige Grand Pinnacle',
    name: 'Karan Oberoi',
    phone: '+91 99100 88776',
    email: 'karan.oberoi@fintech.co',
    budget: '₹1.25Cr - ₹1.35Cr',
    budgetLakhs: 130,
    preferredConfig: '3 BHK',
    timeline: 'Within 3 Months',
    loanRequired: true,
    useType: 'Self Use',
    leadScore: 'HOT',
    scoreReason: 'Inbound ElevenLabs AI telephone call inquiring about HDFC pre-approved loan interest rates.',
    source: 'ElevenLabs Voice AI',
    status: 'New',
    conversationSummary: 'AI phone call inquiry on 3 BHK unit availability and SBI/HDFC bank loan pre-approvals.',
    chatHistory: [],
    voiceTranscripts: [
      { speaker: 'Buyer', text: 'Hi, I got a call regarding Prestige Grand Pinnacle 3 BHKs.', timestamp: 'Today 9:15 AM' }
    ],
    timelineEvents: [],
    notes: [],
    createdAt: new Date().toISOString()
  },
  {
    id: 'lead-1006',
    tenantId: 'tenant-prestige',
    projectId: 'proj-pinnacle',
    projectName: 'Prestige Grand Pinnacle',
    name: 'Dr. Sameer Deshmukh',
    phone: '+91 97111 22334',
    email: 'dr.deshmukh@apollo.org',
    budget: '₹2.40Cr - ₹2.70Cr',
    budgetLakhs: 255,
    preferredConfig: 'Penthouse',
    timeline: 'Immediate',
    loanRequired: false,
    useType: 'Self Use',
    leadScore: 'HOT',
    scoreReason: 'Direct office walk-in. Visited sales gallery, inspected sample flat model, and requested final discount quote.',
    source: 'Walk-in / Office',
    status: 'Negotiation',
    assignedSalesExecId: 'user-sales-1',
    assignedSalesExecName: 'Rohan Sharma',
    conversationSummary: 'Walk-in buyer interested in Penthouse B-2101. Final negotiation on clubhouse membership waiver.',
    chatHistory: [],
    timelineEvents: [],
    notes: [
      { id: 'note-50', author: 'Rohan Sharma', text: 'Offered 2% inaugural discount on Penthouse booking.', date: '2026-08-01 4:00 PM' }
    ],
    createdAt: '2026-08-01T11:00:00Z'
  },
  {
    id: 'lead-1007',
    tenantId: 'tenant-prestige',
    projectId: 'proj-pinnacle',
    projectName: 'Prestige Grand Pinnacle',
    name: 'Anita Roy',
    phone: '+91 98333 55443',
    email: 'anita.roy@designstudio.com',
    budget: '₹90L - ₹1.05Cr',
    budgetLakhs: 98,
    preferredConfig: '2 BHK',
    timeline: 'Within 3 Months',
    loanRequired: true,
    useType: 'Self Use',
    leadScore: 'WARM',
    scoreReason: 'Referred by Channel Partner (RE/MAX). Looking for 2 BHK with East facing balcony.',
    source: 'Channel Partner',
    status: 'Contacted',
    conversationSummary: 'Referred by Channel Partner. Sent price list for 2 BHK A-804 via WhatsApp.',
    chatHistory: [],
    timelineEvents: [],
    notes: [],
    createdAt: '2026-07-27T14:20:00Z'
  }
];

export const mockBookings: SiteVisitBooking[] = [
  {
    id: 'bk-501',
    tenantId: 'tenant-prestige',
    leadId: 'lead-1001',
    projectId: 'proj-pinnacle',
    projectName: 'Prestige Grand Pinnacle',
    buyerName: 'Ananya Gupta',
    buyerPhone: '+91 98765 43210',
    buyerEmail: 'ananya.g@techcorp.io',
    visitDate: '2026-08-03',
    visitTime: '03:00 PM',
    visitorsCount: 2,
    preferredConfig: '3 BHK (Tower A / B)',
    status: 'Confirmed',
    assignedSalesExec: 'Rohan Sharma',
    notes: 'Requested sample flat tour and HDFC loan desk meeting.',
    createdAt: '2026-08-01T10:20:00Z'
  },
  {
    id: 'bk-502',
    tenantId: 'tenant-prestige',
    leadId: 'lead-1004',
    projectId: 'proj-pinnacle',
    projectName: 'Prestige Grand Pinnacle',
    buyerName: 'Dr. Sameer Saxena',
    buyerPhone: '+91 99887 76655',
    buyerEmail: 'dr.sameer@apollo.org',
    visitDate: '2026-08-02',
    visitTime: '11:30 AM',
    visitorsCount: 4,
    preferredConfig: '4 BHK Penthouse',
    status: 'Confirmed',
    assignedSalesExec: 'Rohan Sharma',
    notes: 'Doctor family, high net worth lead. Escorted by Senior Sales Lead.',
    createdAt: '2026-07-31T18:45:00Z'
  },
  {
    id: 'bk-503',
    tenantId: 'tenant-prestige',
    leadId: 'lead-1005',
    projectId: 'proj-pinnacle',
    projectName: 'Prestige Grand Pinnacle',
    buyerName: 'Vikramaditya Roy',
    buyerPhone: '+91 97711 22334',
    buyerEmail: 'vikram.roy@hcltech.com',
    visitDate: '2026-08-05',
    visitTime: '05:00 PM',
    visitorsCount: 3,
    preferredConfig: '3 BHK Luxury Sky Suite',
    status: 'Confirmed',
    assignedSalesExec: 'Priya Mehta',
    notes: 'Inquired about south-east corner facing flats with 2 car parks.',
    createdAt: '2026-08-01T14:15:00Z'
  }
];

export const mockAnalyticsData: AIAnalyticsData = {
  mostRequestedFlat: '3 BHK (1,850 sq.ft)',
  avgBuyerBudgetLakhs: 132,
  topObjections: [
    { objection: 'Possession Timeline (Dec 2027 too far)', percentage: 38 },
    { objection: 'Floor Rise Charges above 15th Floor', percentage: 27 },
    { objection: 'Maintenance Fee Structure', percentage: 20 },
    { objection: 'Clubhouse Membership Fee', percentage: 15 }
  ],
  peakEnquiryHours: [
    { hour: '09:00 AM', count: 24 },
    { hour: '12:00 PM', count: 48 },
    { hour: '03:00 PM', count: 62 },
    { hour: '07:00 PM', count: 115 },
    { hour: '09:00 PM', count: 142 },
    { hour: '11:00 PM', count: 88 }
  ],
  bhkDemand: [
    { config: '2 BHK', count: 145, percentage: 30 },
    { config: '3 BHK', count: 260, percentage: 54 },
    { config: '4 BHK', count: 77, percentage: 16 }
  ],
  conversionFunnel: [
    { stage: 'Total AI Enquiries', count: 1240, rate: 100 },
    { stage: 'Leads Qualified', count: 482, rate: 38.8 },
    { stage: 'Site Visits Booked', count: 146, rate: 11.7 },
    { stage: 'Offers & Bookings', count: 38, rate: 3.1 }
  ]
};

export const mockSubscriptionPlans: SubscriptionPlan[] = [
  {
    id: 'plan-starter',
    name: 'Starter',
    monthlyPrice: 199,
    maxProjects: 1,
    maxConversations: 1000,
    maxTeamMembers: 5,
    features: [
      '1 Active Project',
      '1,000 AI Conversations / mo',
      '5 Sales Executive Licenses',
      'PDF Brochure & Document Sync',
      'Basic Lead Capture & Email Alerts',
      'Standard Dashboard Analytics'
    ]
  },
  {
    id: 'plan-growth',
    name: 'Growth',
    monthlyPrice: 499,
    maxProjects: 5,
    maxConversations: 10000,
    maxTeamMembers: 15,
    popular: true,
    features: [
      '5 Active Projects',
      '10,000 AI Conversations / mo',
      '15 Sales Executive Licenses',
      'Unlimited Document Sync & Learning',
      'ElevenLabs Voice AI Agent',
      'Flat Recommendation & Comparison',
      'AI Lead Scoring (Hot/Warm/Cold)',
      'WhatsApp & Email Notifications',
      'CRM Webhook Integration'
    ]
  },
  {
    id: 'plan-enterprise',
    name: 'Enterprise',
    monthlyPrice: 1299,
    maxProjects: 'Unlimited',
    maxConversations: 'Unlimited',
    maxTeamMembers: 100,
    features: [
      'Unlimited Projects & Inventory',
      'Unlimited AI & Voice Conversations',
      'Custom White-Label Branding',
      'Multi-Tenant Sub-Accounts',
      'Custom Voice Cloning (ElevenLabs)',
      'Salesforce / HubSpot CRM Sync',
      'SLA & 24/7 Dedicated Account Manager',
      'Single Sign-On (SSO / SAML)'
    ]
  }
];
