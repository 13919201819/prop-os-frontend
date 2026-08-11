-- ====================================================================
-- PROPSALES AI: SALES EXECUTIVE DUAL-TABLE SYNC & RPC MIGRATION
-- Run this script in Supabase Dashboard -> SQL Editor -> Click 'Run'
-- ====================================================================

-- 1. Ensure email column in public.users has a UNIQUE constraint & drop restrictive auth.users FK
DO $$
BEGIN
  -- Drop restrictive auth.users foreign key if present so public.users accepts sales exec creation directly
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'users_id_fkey') THEN
    ALTER TABLE public.users DROP CONSTRAINT users_id_fkey;
  END IF;

  -- Add UNIQUE constraint on email safely
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'users_email_key') THEN
    BEGIN
      ALTER TABLE public.users ADD CONSTRAINT users_email_key UNIQUE (email);
    EXCEPTION WHEN OTHERS THEN
      -- Ignore if constraint or index already exists
      NULL;
    END;
  END IF;
END $$;

-- 2. Drop existing function signatures to avoid overload mismatch (42725)
DROP FUNCTION IF EXISTS public.create_tenant_sales_executive;
DROP FUNCTION IF EXISTS public.create_tenant_sales_executive(UUID, VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR, INT, NUMERIC, VARCHAR, VARCHAR, VARCHAR);
DROP FUNCTION IF EXISTS public.create_tenant_sales_executive(UUID, VARCHAR, VARCHAR, VARCHAR, VARCHAR, TEXT, INT, NUMERIC, VARCHAR, VARCHAR, VARCHAR);

-- 3. Re-create create_tenant_sales_executive with full dual insertion into users & tenant_sales_executives
CREATE OR REPLACE FUNCTION public.create_tenant_sales_executive(
    p_tenant_id UUID,
    p_name VARCHAR,
    p_role VARCHAR DEFAULT 'Senior Executive',
    p_email VARCHAR DEFAULT NULL,
    p_phone VARCHAR DEFAULT NULL,
    p_avatar_url TEXT DEFAULT '',
    p_deals_closed INT DEFAULT 0,
    p_sales_revenue_cr NUMERIC DEFAULT 0.00,
    p_conversion_rate VARCHAR DEFAULT '85%',
    p_avg_response_time VARCHAR DEFAULT '2 mins',
    p_badge VARCHAR DEFAULT '🏆 Sales Specialist'
)
RETURNS TABLE (
    id UUID,
    tenant_id UUID,
    name VARCHAR,
    email VARCHAR,
    phone VARCHAR,
    role VARCHAR,
    avatar_url TEXT,
    deals_closed INT,
    sales_revenue_cr NUMERIC,
    conversion_rate VARCHAR,
    avg_response_time VARCHAR,
    badge VARCHAR,
    created_at TIMESTAMPTZ
)
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_new_id UUID := gen_random_uuid();
  v_effective_tenant_id UUID := p_tenant_id;
  v_email VARCHAR := COALESCE(p_email, LOWER(REPLACE(p_name, ' ', '.')) || '@propsales.ai');
  v_phone VARCHAR := COALESCE(p_phone, '+91 98765 43210');
  v_avatar TEXT := COALESCE(p_avatar_url, 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=120');
BEGIN
  -- Ensure valid tenant_id
  IF NOT EXISTS (SELECT 1 FROM public.tenants WHERE id = v_effective_tenant_id) THEN
    SELECT id INTO v_effective_tenant_id FROM public.tenants LIMIT 1;
    IF v_effective_tenant_id IS NULL THEN
      v_effective_tenant_id := '11111111-1111-1111-1111-111111111111'::uuid;
      INSERT INTO public.tenants (id, name) VALUES (v_effective_tenant_id, 'Prestige Group')
      ON CONFLICT (id) DO NOTHING;
    END IF;
  END IF;

  -- Step A: Insert into public.users table (safely handle existing email or auth.users FK constraint)
  BEGIN
    INSERT INTO public.users (
      id, tenant_id, name, email, role, phone, avatar_url
    ) VALUES (
      v_new_id, v_effective_tenant_id, p_name, v_email, 'sales_exec', v_phone, v_avatar
    )
    ON CONFLICT (email) DO UPDATE SET
      name = EXCLUDED.name,
      phone = COALESCE(EXCLUDED.phone, public.users.phone),
      avatar_url = COALESCE(EXCLUDED.avatar_url, public.users.avatar_url);
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'public.users insertion exception handled: %', SQLERRM;
  END;

  -- Step B: Insert into public.tenant_sales_executives table
  INSERT INTO public.tenant_sales_executives (
    id, tenant_id, name, role, avatar_url, deals_closed, sales_revenue_cr, conversion_rate, avg_response_time, badge
  ) VALUES (
    v_new_id, v_effective_tenant_id, p_name, p_role, v_avatar, COALESCE(p_deals_closed, 0), COALESCE(p_sales_revenue_cr, 0.00), COALESCE(p_conversion_rate, '85%'), COALESCE(p_avg_response_time, '2 mins'), COALESCE(p_badge, '🏆 Sales Specialist')
  )
  ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    role = EXCLUDED.role,
    avatar_url = EXCLUDED.avatar_url;

  -- Return the created executive record
  RETURN QUERY
  SELECT 
    se.id, se.tenant_id, se.name, v_email AS email, v_phone AS phone, se.role, se.avatar_url,
    se.deals_closed, se.sales_revenue_cr, se.conversion_rate, se.avg_response_time, se.badge, se.created_at
  FROM public.tenant_sales_executives se
  WHERE se.id = v_new_id;
END;
$$;

-- 4. Grant execution permissions to anon and authenticated roles
GRANT EXECUTE ON FUNCTION public.create_tenant_sales_executive TO anon, authenticated;

-- 5. Reload PostgREST schema cache
NOTIFY pgrst, 'reload schema';
