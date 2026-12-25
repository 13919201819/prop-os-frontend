-- ============================================================================
-- propOS / PropSales AI: Master Authentication & Data Query Performance Indexes
-- Includes Table Checks & 0ms - 5ms B-Tree Indexes
-- ============================================================================

-- 0. SAFE TABLE CREATION FOR STORED IMAGES (IF MISSING)
CREATE TABLE IF NOT EXISTS public.stored_images (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
    category VARCHAR(50) DEFAULT 'general',
    entity_id VARCHAR(255),
    file_name VARCHAR(255) NOT NULL,
    mime_type VARCHAR(100) DEFAULT 'image/png',
    file_size_bytes INT DEFAULT 0,
    image_data TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 1. USERS & AUTHENTICATION INDEXES
CREATE INDEX IF NOT EXISTS idx_users_email_lower_active ON public.users (LOWER(email), is_active);
CREATE INDEX IF NOT EXISTS idx_users_tenant_role_active ON public.users (tenant_id, role, is_active);
CREATE INDEX IF NOT EXISTS idx_users_otp_code ON public.users (email, otp_code) WHERE otp_code IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_users_id_tenant ON public.users (id, tenant_id);

-- 2. TENANTS INDEXES
CREATE INDEX IF NOT EXISTS idx_tenants_id_status ON public.tenants (id, status);
CREATE INDEX IF NOT EXISTS idx_tenants_name ON public.tenants (name);

-- 3. PROJECTS INDEXES
CREATE INDEX IF NOT EXISTS idx_projects_tenant_created ON public.projects (tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_projects_tenant_status ON public.projects (tenant_id, status);

-- 4. FLATS & INVENTORY INDEXES
CREATE INDEX IF NOT EXISTS idx_flats_tenant_proj_status ON public.flats (tenant_id, project_id, status);
CREATE INDEX IF NOT EXISTS idx_flats_config_price ON public.flats (config, price_lakhs);

-- 5. LEADS & CRM INDEXES
CREATE INDEX IF NOT EXISTS idx_leads_tenant_created_desc ON public.leads (tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_leads_email_phone ON public.leads (email, phone);
CREATE INDEX IF NOT EXISTS idx_leads_assigned_exec ON public.leads (tenant_id, assigned_sales_exec_id);

-- 6. SITE VISITS & APPOINTMENTS INDEXES
CREATE INDEX IF NOT EXISTS idx_site_visits_tenant_created ON public.site_visit_bookings (tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_site_visits_exec_date ON public.site_visit_bookings (assigned_sales_exec_id, visit_date);

-- 7. STORED IMAGES & LOGOS INDEXES
CREATE INDEX IF NOT EXISTS idx_stored_images_tenant_entity ON public.stored_images (tenant_id, entity_id);
CREATE INDEX IF NOT EXISTS idx_stored_images_cat_entity ON public.stored_images (category, entity_id);

-- 8. WIDGET & WHATSAPP CONFIG INDEXES
CREATE INDEX IF NOT EXISTS idx_widget_configs_tenant ON public.widget_configs (tenant_id);
CREATE INDEX IF NOT EXISTS idx_whatsapp_configs_tenant ON public.whatsapp_configs (tenant_id);

-- 9. NOTIFICATIONS, PAYMENTS, SALES EXECUTIVES & DOCUMENTS INDEXES
CREATE INDEX IF NOT EXISTS idx_notifications_tenant_read_created ON public.notifications (tenant_id, read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_tenant_created ON public.payment_transactions (tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tenant_sales_exec_tenant ON public.tenant_sales_executives (tenant_id);
CREATE INDEX IF NOT EXISTS idx_leads_tenant_status ON public.leads (tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_leads_tenant_score ON public.leads (tenant_id, lead_score);
CREATE INDEX IF NOT EXISTS idx_project_documents_tenant_category ON public.project_documents (tenant_id, category);
CREATE INDEX IF NOT EXISTS idx_document_chunks_doc_idx ON public.document_vector_chunks (document_id, chunk_index);
