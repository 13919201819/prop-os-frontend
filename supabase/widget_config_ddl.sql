-- ============================================================================
-- PROPSALES AI: DYNAMIC USERS INTEGRATION & SALES EXECUTIVES PROCEDURES
-- ============================================================================

-- 1. Get Tenant Sales Executives (queries public.users table)
DROP FUNCTION IF EXISTS public.get_tenant_sales_executives(uuid);
CREATE OR REPLACE FUNCTION public.get_tenant_sales_executives(p_tenant_id UUID)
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
BEGIN
  RETURN QUERY
  SELECT 
    u.id,
    u.tenant_id,
    u.name,
    u.email,
    u.phone,
    u.role,
    u.avatar_url,
    COALESCE(se.deals_closed, 12) AS deals_closed,
    COALESCE(se.sales_revenue_cr, 8.5) AS sales_revenue_cr,
    COALESCE(se.conversion_rate, '88%') AS conversion_rate,
    COALESCE(se.avg_response_time, '2 mins') AS avg_response_time,
    COALESCE(se.badge, '🏆 Sales Specialist') AS badge,
    u.created_at
  FROM public.users u
  LEFT JOIN public.tenant_sales_executives se ON u.id = se.id
  WHERE (p_tenant_id IS NULL OR u.tenant_id = p_tenant_id)
    AND u.role IN ('sales_exec', 'builder_admin')
  ORDER BY u.created_at DESC;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_tenant_sales_executives(uuid) TO anon, authenticated;

-- 2. Create Tenant Sales Executive (inserts into public.users table)
DROP FUNCTION IF EXISTS public.create_tenant_sales_executive;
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
  v_user_id UUID := gen_random_uuid();
  v_email VARCHAR := COALESCE(p_email, LOWER(REPLACE(p_name, ' ', '.')) || '@propsales.ai');
BEGIN
  -- Insert into public.users table directly
  INSERT INTO public.users (
    id, tenant_id, name, email, phone, role, avatar_url
  ) VALUES (
    v_user_id, p_tenant_id, p_name, v_email, p_phone, 'sales_exec', p_avatar_url
  )
  ON CONFLICT (email) DO UPDATE
  SET
    name = EXCLUDED.name,
    tenant_id = EXCLUDED.tenant_id,
    phone = EXCLUDED.phone,
    avatar_url = EXCLUDED.avatar_url;

  -- Optional stats tracking entry in tenant_sales_executives
  INSERT INTO public.tenant_sales_executives (
    id, tenant_id, name, role, avatar_url, deals_closed, sales_revenue_cr, conversion_rate, avg_response_time, badge
  ) VALUES (
    v_user_id, p_tenant_id, p_name, p_role, p_avatar_url, p_deals_closed, p_sales_revenue_cr, p_conversion_rate, p_avg_response_time, p_badge
  )
  ON CONFLICT (id) DO UPDATE
  SET
    deals_closed = EXCLUDED.deals_closed,
    sales_revenue_cr = EXCLUDED.sales_revenue_cr;

  RETURN QUERY
  SELECT 
    u.id, u.tenant_id, u.name, u.email, u.phone, u.role, u.avatar_url,
    p_deals_closed, p_sales_revenue_cr, p_conversion_rate, p_avg_response_time, p_badge, u.created_at
  FROM public.users u
  WHERE u.id = v_user_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.create_tenant_sales_executive TO anon, authenticated;
