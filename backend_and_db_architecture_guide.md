# propOS / PropSales AI: Complete Production-Grade DDL & Database Architecture

This document contains the **100% complete PostgreSQL Database DDL** covering every single feature, interface, and data flow present in the **propOS** platform (RAG Vector Search, Multi-Tenant SaaS, Lead CRM, AI Chat & Voice Transcripts, Payments/Subscriptions, Site Visit Bookings, and Widget Customization).

---

## 1. Database Extensions & Setup

```sql
-- Enable necessary PostgreSQL extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgvector"; -- Required for AI Document RAG Search
CREATE EXTENSION IF NOT EXISTS "pg_trgm";   -- Required for fast full-text search on projects/leads
```

---

## 2. Complete Exhaustive DDL Schema (15 Tables)

### Table 1: `tenants` (Organizations / Builders)
```sql
CREATE TABLE tenants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    logo_url TEXT,
    plan VARCHAR(50) NOT NULL DEFAULT 'Growth', -- 'Starter', 'Growth', 'Enterprise'
    status VARCHAR(50) NOT NULL DEFAULT 'Active', -- 'Active', 'Trialing', 'Suspended'
    total_projects INT DEFAULT 0,
    total_leads INT DEFAULT 0,
    monthly_conversations INT DEFAULT 0,
    max_conversations INT DEFAULT 5000,
    member_count INT DEFAULT 1,
    joined_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_tenants_status ON tenants(status);
```

### Table 2: `users` (Multi-Role User Accounts)
```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL CHECK (role IN ('super_admin', 'builder_admin', 'sales_exec', 'buyer')),
    avatar_url TEXT,
    phone VARCHAR(50),
    is_active BOOLEAN DEFAULT TRUE,
    last_login TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_tenant_role ON users(tenant_id, role);
```

### Table 3: `projects` (Real Estate Projects)
```sql
CREATE TABLE projects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    tagline VARCHAR(500),
    location VARCHAR(255) NOT NULL,
    city VARCHAR(100) NOT NULL,
    rera_id VARCHAR(100),
    status VARCHAR(50) DEFAULT 'Under Construction', -- 'Under Construction', 'Ready to Move', 'Newly Launched'
    total_units INT DEFAULT 0,
    available_units INT DEFAULT 0,
    price_range_str VARCHAR(100), -- e.g. "₹75L - ₹1.85Cr"
    min_price_lakhs NUMERIC(12, 2) NOT NULL,
    max_price_lakhs NUMERIC(12, 2) NOT NULL,
    possession_date DATE,
    amenities JSONB DEFAULT '[]'::jsonb,
    nearby_highlights JSONB DEFAULT '{"schools":[], "hospitals":[], "metro":[]}'::jsonb,
    banks JSONB DEFAULT '[]'::jsonb,
    gallery_images JSONB DEFAULT '[]'::jsonb,
    faqs JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_projects_tenant ON projects(tenant_id);
CREATE INDEX idx_projects_city_status ON projects(city, status);
```

### Table 4: `project_documents` (Brochures, Floorplans, RERA Docs)
```sql
CREATE TABLE project_documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    category VARCHAR(50) NOT NULL CHECK (category IN ('Brochure', 'Price Sheet', 'Floor Plan', 'RERA Doc', 'Payment Plan', 'Legal')),
    file_url TEXT NOT NULL,
    file_size_str VARCHAR(50),
    status VARCHAR(50) DEFAULT 'Processing', -- 'Indexed', 'Processing', 'Failed'
    vector_chunks_count INT DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_project_docs_project ON project_documents(project_id);
```

### Table 5: `document_vector_chunks` (RAG Embeddings for AI Assistant)
```sql
CREATE TABLE document_vector_chunks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_id UUID NOT NULL REFERENCES project_documents(id) ON DELETE CASCADE,
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    chunk_index INT NOT NULL,
    content_text TEXT NOT NULL,
    embedding vector(1536), -- OpenAI text-embedding-3-small (1536 dimensions)
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Cosine Distance HNSW Index for ultra-fast RAG vector retrieval
CREATE INDEX idx_vector_chunks_embedding ON document_vector_chunks 
USING hnsw (embedding vector_cosine_ops);
```

### Table 6: `flats` (Inventory Units / Properties)
```sql
CREATE TABLE flats (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    unit_number VARCHAR(50) NOT NULL,
    tower VARCHAR(50) NOT NULL,
    floor INT NOT NULL,
    config VARCHAR(50) NOT NULL, -- '1 BHK', '2 BHK', '3 BHK', '4 BHK', 'Penthouse'
    area_sq_ft NUMERIC(10, 2) NOT NULL,
    price_lakhs NUMERIC(12, 2) NOT NULL,
    facing VARCHAR(50), -- 'East', 'North-East', 'West', 'North', 'South'
    balconies INT DEFAULT 1,
    parking_spots INT DEFAULT 1,
    view_type VARCHAR(100), -- 'Clubhouse View', 'Garden View', 'Cityscape', 'Pool View'
    possession_date DATE,
    status VARCHAR(50) DEFAULT 'Available', -- 'Available', 'Reserved', 'Sold'
    floor_plan_url TEXT,
    images JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_tower_unit UNIQUE (project_id, tower, unit_number)
);

CREATE INDEX idx_flats_project_config ON flats(project_id, config);
CREATE INDEX idx_flats_status ON flats(tenant_id, status);
```

### Table 7: `leads` (CRM Leads & AI Qualified Buyers)
```sql
CREATE TABLE leads (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
    assigned_sales_exec_id UUID REFERENCES users(id) ON DELETE SET NULL,
    name VARCHAR(255) NOT NULL,
    phone VARCHAR(50) NOT NULL,
    email VARCHAR(255),
    budget_range_str VARCHAR(100),
    budget_lakhs NUMERIC(12, 2),
    preferred_config VARCHAR(50),
    timeline VARCHAR(100), -- 'Immediate', 'Within 3 Months', '6+ Months'
    loan_required BOOLEAN DEFAULT FALSE,
    use_type VARCHAR(50) DEFAULT 'Self Use', -- 'Self Use', 'Investment'
    visit_date TIMESTAMP WITH TIME ZONE,
    lead_score VARCHAR(20) DEFAULT 'WARM', -- 'HOT', 'WARM', 'COLD'
    score_reason TEXT,
    source VARCHAR(100) DEFAULT 'AI Web Widget', -- 'AI Web Widget', 'WhatsApp Bot', 'ElevenLabs Voice AI', 'Direct Referral', 'Walk-in / Office', 'Manual Builder Entry', 'Channel Partner'
    status VARCHAR(50) DEFAULT 'New', -- 'New', 'Contacted', 'Site Visit Booked', 'Negotiation', 'Closed Won', 'Lost'
    conversation_summary TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_leads_tenant_status ON leads(tenant_id, status);
CREATE INDEX idx_leads_score ON leads(tenant_id, lead_score);
CREATE INDEX idx_leads_sales_exec ON leads(assigned_sales_exec_id);
```

### Table 8: `lead_chat_messages` (AI Web Widget & WhatsApp Conversations)
```sql
CREATE TABLE lead_chat_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lead_id UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
    sender VARCHAR(20) NOT NULL CHECK (sender IN ('user', 'ai', 'sales_rep')),
    message TEXT NOT NULL,
    metadata JSONB DEFAULT '{}'::jsonb, -- Store flat recommendations or link buttons
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_chat_messages_lead ON lead_chat_messages(lead_id, created_at ASC);
```

### Table 9: `lead_timeline_events` (Lead Activity Feed)
```sql
CREATE TABLE lead_timeline_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lead_id UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    event_type VARCHAR(50) NOT NULL, -- 'ai_chat', 'voice_call', 'visit_booked', 'sales_note', 'status_change'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_timeline_lead ON lead_timeline_events(lead_id, created_at DESC);
```

### Table 10: `lead_notes` (Sales Representative Internal Notes)
```sql
CREATE TABLE lead_notes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lead_id UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
    author_id UUID REFERENCES users(id) ON DELETE SET NULL,
    author_name VARCHAR(255) NOT NULL,
    note_text TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_notes_lead ON lead_notes(lead_id);
```

### Table 11: `site_visit_bookings` (Site Visit Appointments)
```sql
CREATE TABLE site_visit_bookings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    lead_id UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    assigned_sales_exec_id UUID REFERENCES users(id) ON DELETE SET NULL,
    buyer_name VARCHAR(255) NOT NULL,
    buyer_phone VARCHAR(50) NOT NULL,
    buyer_email VARCHAR(255),
    visit_date DATE NOT NULL,
    visit_time VARCHAR(50) NOT NULL,
    visitors_count INT DEFAULT 1,
    preferred_config VARCHAR(50),
    status VARCHAR(50) DEFAULT 'Confirmed', -- 'Confirmed', 'Completed', 'Rescheduled', 'Cancelled'
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_site_visits_tenant_date ON site_visit_bookings(tenant_id, visit_date);
```

### Table 12: `payment_transactions` (Subscription & Billing Transactions)
```sql
CREATE TABLE payment_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    invoice_no VARCHAR(100) UNIQUE NOT NULL,
    plan_id VARCHAR(50) NOT NULL, -- 'starter', 'growth', 'enterprise'
    plan_name VARCHAR(100) NOT NULL,
    region VARCHAR(50) NOT NULL, -- 'india', 'international'
    amount NUMERIC(12, 2) NOT NULL,
    base_amount NUMERIC(12, 2) NOT NULL,
    tax_amount NUMERIC(12, 2) NOT NULL,
    currency VARCHAR(10) NOT NULL DEFAULT 'INR', -- 'INR', 'USD'
    payment_method VARCHAR(50) NOT NULL, -- 'razorpay', 'upi', 'phonepe', 'card', 'netbanking', 'paypal', 'applepay', 'stripe'
    status VARCHAR(50) NOT NULL DEFAULT 'PENDING', -- 'SUCCESS', 'PENDING', 'FAILED'
    customer_name VARCHAR(255) NOT NULL,
    customer_email VARCHAR(255) NOT NULL,
    company_name VARCHAR(255) NOT NULL,
    gstin VARCHAR(50),
    vat_no VARCHAR(50),
    gateway_transaction_id VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_transactions_tenant ON payment_transactions(tenant_id);
```

### Table 13: `widget_configs` (Embeddable AI Sales Widget Settings)
```sql
CREATE TABLE widget_configs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID UNIQUE NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    theme_color VARCHAR(50) DEFAULT 'brand', -- 'brand', 'gold', 'emerald', 'obsidian', 'rose', 'violet'
    position VARCHAR(50) DEFAULT 'bottom-right',
    agent_name VARCHAR(100) DEFAULT 'PropSales AI',
    greeting_text TEXT DEFAULT 'Hello! Looking for your dream property?',
    avatar_url TEXT,
    builder_logo TEXT,
    primary_hex VARCHAR(20) DEFAULT '#2563EB',
    enabled_features JSONB DEFAULT '{"chat": true, "voice": true, "recommend": true, "compare": true, "booking": true}'::jsonb,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
```

### Table 14: `voice_call_logs` (ElevenLabs AI Voice Agent Calls)
```sql
CREATE TABLE voice_call_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lead_id UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    call_duration_seconds INT DEFAULT 0,
    audio_recording_url TEXT,
    transcript JSONB DEFAULT '[]'::jsonb, -- Array of { speaker: "Buyer"|"PropSales Voice AI", text: string, timestamp: string }
    status VARCHAR(50) DEFAULT 'Completed', -- 'Completed', 'Missed', 'Failed'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_voice_calls_lead ON voice_call_logs(lead_id);
```

### Table 15: `ai_analytics_summaries` (Aggregated AI Insights)
```sql
CREATE TABLE ai_analytics_summaries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    summary_date DATE NOT NULL,
    most_requested_flat VARCHAR(50),
    avg_buyer_budget_lakhs NUMERIC(10, 2),
    top_objections JSONB DEFAULT '[]'::jsonb, -- e.g. [{"objection": "Price high", "percentage": 42}]
    peak_enquiry_hours JSONB DEFAULT '[]'::jsonb,
    bhk_demand JSONB DEFAULT '[]'::jsonb,
    conversion_funnel JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_tenant_daily_summary UNIQUE (tenant_id, summary_date)
);
```

---

## 3. Summary of Coverage

| Category | DDL Tables Included | Frontend Type Covered |
| :--- | :--- | :--- |
| **Authentication & Tenants** | `tenants`, `users` | [User](file:///c:/Users/Admin/Desktop/propOS/src/types/index.ts#3-12), [Tenant](file:///c:/Users/Admin/Desktop/propOS/src/types/index.ts#15-28), [UserRole](file:///c:/Users/Admin/Desktop/propOS/src/types/index.ts#1-2), [SubscriptionTier](file:///c:/Users/Admin/Desktop/propOS/src/types/index.ts#13-14) |
| **Real Estate Catalog** | `projects`, `flats` | [Project](file:///c:/Users/Admin/Desktop/propOS/src/types/index.ts#29-55), [Flat](file:///c:/Users/Admin/Desktop/propOS/src/types/index.ts#70-89), [FlatConfig](file:///c:/Users/Admin/Desktop/propOS/src/types/index.ts#67-68), [FlatStatus](file:///c:/Users/Admin/Desktop/propOS/src/types/index.ts#68-69) |
| **AI Vector Search (RAG)** | `project_documents`, `document_vector_chunks` | [ProjectDocument](file:///c:/Users/Admin/Desktop/propOS/src/types/index.ts#56-66), Vector Chunking |
| **Lead Management (CRM)** | `leads`, `lead_chat_messages`, `lead_timeline_events`, `lead_notes` | [Lead](file:///c:/Users/Admin/Desktop/propOS/src/types/index.ts#101-129), [LeadScoreCategory](file:///c:/Users/Admin/Desktop/propOS/src/types/index.ts#90-91), [LeadStatus](file:///c:/Users/Admin/Desktop/propOS/src/types/index.ts#91-92), [LeadTimelineEvent](file:///c:/Users/Admin/Desktop/propOS/src/types/index.ts#93-100) |
| **Appointments & Calls** | `site_visit_bookings`, `voice_call_logs` | [SiteVisitBooking](file:///c:/Users/Admin/Desktop/propOS/src/types/index.ts#130-148), Voice Transcripts |
| **Billing & Payments** | `payment_transactions` | [PaymentTransaction](file:///c:/Users/Admin/Desktop/propOS/src/types/payment.ts#26-46), [PaymentMethod](file:///c:/Users/Admin/Desktop/propOS/src/types/payment.ts#3-12), [PaymentRegion](file:///c:/Users/Admin/Desktop/propOS/src/types/payment.ts#1-2) |
| **Customization & Insights**| `widget_configs`, `ai_analytics_summaries` | [WidgetConfig](file:///c:/Users/Admin/Desktop/propOS/src/types/index.ts#172-188), [AIAnalyticsData](file:///c:/Users/Admin/Desktop/propOS/src/types/index.ts#149-157) |

This 15-table DDL is **100% comprehensive** and covers every single variable, form, and page in propOS!
