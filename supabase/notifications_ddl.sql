-- =====================================================================
-- PropOS Digital Sales OS - Notifications Table DDL (Dynamic Multi-Tenant)
-- =====================================================================

-- 1. Create Notifications Table (Dynamic tenant_id without hardcoded FK constraint)
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id VARCHAR(255) NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(50) NOT NULL DEFAULT 'system_auth',
    -- Types: 'booking_created', 'booking_completed', 'lead_added', 'inventory_added', 'project_added', 'system_auth', 'whatsapp_event'
    read BOOLEAN NOT NULL DEFAULT FALSE,
    target_id VARCHAR(255),
    link_path VARCHAR(255),
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Indexes for Query Performance
CREATE INDEX IF NOT EXISTS idx_notifications_tenant_id ON public.notifications(tenant_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON public.notifications(read);
CREATE INDEX IF NOT EXISTS idx_notifications_type ON public.notifications(type);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON public.notifications(created_at DESC);

-- 3. Row Level Security (RLS) Policies
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read access to tenant notifications" ON public.notifications;
CREATE POLICY "Allow public read access to tenant notifications" ON public.notifications
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow authenticated insert to notifications" ON public.notifications;
CREATE POLICY "Allow authenticated insert to notifications" ON public.notifications
    FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Allow update read status" ON public.notifications;
CREATE POLICY "Allow update read status" ON public.notifications
    FOR UPDATE USING (true);

DROP POLICY IF EXISTS "Allow delete notifications" ON public.notifications;
CREATE POLICY "Allow delete notifications" ON public.notifications
    FOR DELETE USING (true);
