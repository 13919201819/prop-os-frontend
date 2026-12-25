-- =====================================================================
-- PropOS Digital Sales OS - Flats Table DDL (Dynamic Multi-Tenant)
-- =====================================================================

-- 1. First, DROP all existing RLS policies that depend on tenant_id column
DROP POLICY IF EXISTS "Tenant members manage flats" ON public.flats;
DROP POLICY IF EXISTS "Public anonymous widget can view available flats" ON public.flats;
DROP POLICY IF EXISTS "Allow public select flats" ON public.flats;
DROP POLICY IF EXISTS "Allow public insert flats" ON public.flats;
DROP POLICY IF EXISTS "Allow public update flats" ON public.flats;
DROP POLICY IF EXISTS "Allow public delete flats" ON public.flats;

-- 2. Drop foreign key and check constraints if they exist
ALTER TABLE public.flats DROP CONSTRAINT IF EXISTS flats_tenant_id_fkey;
ALTER TABLE public.flats DROP CONSTRAINT IF EXISTS flats_project_id_fkey;
ALTER TABLE public.flats DROP CONSTRAINT IF EXISTS flats_facing_check;
ALTER TABLE public.flats DROP CONSTRAINT IF EXISTS flats_view_type_check;
ALTER TABLE public.flats DROP CONSTRAINT IF EXISTS flats_config_check;
ALTER TABLE public.flats DROP CONSTRAINT IF EXISTS flats_status_check;
ALTER TABLE public.flats DROP CONSTRAINT IF EXISTS unique_tower_unit;

-- 3. Create or Refactor Flats Table for Dynamic Multi-Tenant operation
CREATE TABLE IF NOT EXISTS public.flats (
    id VARCHAR(255) PRIMARY KEY,
    tenant_id VARCHAR(255) NOT NULL,
    project_id VARCHAR(255) NOT NULL,
    unit_number VARCHAR(100) NOT NULL,
    tower VARCHAR(100) NOT NULL,
    floor INT NOT NULL DEFAULT 1,
    config VARCHAR(50) NOT NULL DEFAULT '3 BHK',
    area_sq_ft NUMERIC(12, 2) NOT NULL DEFAULT 1200.00,
    price_lakhs NUMERIC(12, 2) NOT NULL DEFAULT 100.00,
    facing VARCHAR(50) DEFAULT 'East',
    balconies INT DEFAULT 2,
    parking_spots INT DEFAULT 1,
    view_type VARCHAR(100) DEFAULT 'Garden View',
    possession_date DATE DEFAULT CURRENT_DATE,
    status VARCHAR(50) DEFAULT 'Available',
    floor_plan_url TEXT,
    images JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Alter column types safely now that policies and constraints are dropped
ALTER TABLE public.flats ALTER COLUMN id TYPE VARCHAR(255);
ALTER TABLE public.flats ALTER COLUMN tenant_id TYPE VARCHAR(255);
ALTER TABLE public.flats ALTER COLUMN project_id TYPE VARCHAR(255);

-- 5. Performance Indexes
CREATE INDEX IF NOT EXISTS idx_flats_tenant_id ON public.flats(tenant_id);
CREATE INDEX IF NOT EXISTS idx_flats_project_id ON public.flats(project_id);
CREATE INDEX IF NOT EXISTS idx_flats_status ON public.flats(status);
CREATE INDEX IF NOT EXISTS idx_flats_created_at ON public.flats(created_at DESC);

-- 6. Row Level Security (RLS) Policies (Full permissive access for multi-tenant backend REST operations)
ALTER TABLE public.flats ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public select flats" ON public.flats
    FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "Allow public insert flats" ON public.flats
    FOR INSERT TO anon, authenticated WITH CHECK (true);

CREATE POLICY "Allow public update flats" ON public.flats
    FOR UPDATE TO anon, authenticated USING (true);

CREATE POLICY "Allow public delete flats" ON public.flats
    FOR DELETE TO anon, authenticated USING (true);
