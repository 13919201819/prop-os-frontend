-- ============================================================================
-- propOS / PropSales AI: Production Query Performance & Scaling Indexes
-- Safe, idempotent B-Tree & GIN indexes covering CRM, Quotes, Analytics,
-- Trial Lifecycle, and DB/CDN Image Asset lookups.
-- ============================================================================

-- 1. Lead Timeline Events (Powers Lead -> Quote -> Buyer tracker & Admin Analytics)
CREATE INDEX IF NOT EXISTS idx_lead_timeline_events_lead_created
    ON public.lead_timeline_events (lead_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_lead_timeline_events_type_created
    ON public.lead_timeline_events (event_type, created_at DESC);

-- 2. Project-Scoped CRM, Bookings, Inventory & Docs Composite Indexes
CREATE INDEX IF NOT EXISTS idx_leads_tenant_project_status_created
    ON public.leads (tenant_id, project_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_site_visits_tenant_project_date
    ON public.site_visit_bookings (tenant_id, project_id, visit_date DESC);

CREATE INDEX IF NOT EXISTS idx_flats_tenant_project_status_config
    ON public.flats (tenant_id, project_id, status, config);

CREATE INDEX IF NOT EXISTS idx_project_documents_tenant_project_cat
    ON public.project_documents (tenant_id, project_id, category);

-- 3. Trial Lifecycle & Tenant Subscription Lookup Indexes
CREATE INDEX IF NOT EXISTS idx_tenants_status_joined_date
    ON public.tenants (status, joined_date DESC);

CREATE INDEX IF NOT EXISTS idx_payment_transactions_tenant_status
    ON public.payment_transactions (tenant_id, status, created_at DESC);

-- 4. CDN Image & Asset Storage Indexes
CREATE INDEX IF NOT EXISTS idx_stored_images_tenant_cat_created
    ON public.stored_images (tenant_id, category, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_stored_images_entity
    ON public.stored_images (entity_id, category);
