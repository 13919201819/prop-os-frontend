-- ====================================================================
-- PROPSALES AI: SITE VISIT BOOKINGS & CANCEL API DDL MIGRATION
-- Run this script in Supabase Dashboard -> SQL Editor -> Click 'Run'
-- ====================================================================

-- 1. Ensure columns exist and drop restrictive FK constraint that forces NULLs on missing user records
ALTER TABLE public.site_visit_bookings 
ADD COLUMN IF NOT EXISTS booking_type VARCHAR(50) DEFAULT 'Manual',
ADD COLUMN IF NOT EXISTS assigned_sales_exec_id UUID;

-- Drop foreign key constraint if it exists so assigned_sales_exec_id is ALWAYS saved without FK drops
ALTER TABLE public.site_visit_bookings 
DROP CONSTRAINT IF EXISTS site_visit_bookings_assigned_sales_exec_id_fkey;

-- 2. Grant RLS permissions to anonymous (chatbot) and authenticated users
ALTER TABLE public.site_visit_bookings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public insert site_visit_bookings" ON public.site_visit_bookings;
CREATE POLICY "Allow public insert site_visit_bookings" ON public.site_visit_bookings
FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public select site_visit_bookings" ON public.site_visit_bookings;
CREATE POLICY "Allow public select site_visit_bookings" ON public.site_visit_bookings
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Allow public update site_visit_bookings" ON public.site_visit_bookings;
CREATE POLICY "Allow public update site_visit_bookings" ON public.site_visit_bookings
FOR UPDATE TO anon, authenticated USING (true);

-- 3. DROP existing overloaded functions first to avoid 42725 ambiguity error
DROP FUNCTION IF EXISTS public.create_tenant_site_visit;
DROP FUNCTION IF EXISTS public.create_tenant_site_visit(UUID, UUID, UUID, VARCHAR, VARCHAR, VARCHAR, DATE, VARCHAR, INT, VARCHAR, VARCHAR, VARCHAR, TEXT);
DROP FUNCTION IF EXISTS public.create_tenant_site_visit(UUID, UUID, UUID, VARCHAR, VARCHAR, VARCHAR, DATE, VARCHAR, INT, VARCHAR, VARCHAR, VARCHAR, VARCHAR, TEXT);
DROP FUNCTION IF EXISTS public.create_tenant_site_visit(UUID, UUID, UUID, VARCHAR, VARCHAR, VARCHAR, DATE, VARCHAR, INT, VARCHAR, VARCHAR, VARCHAR, UUID, TEXT);

-- 4. Create fresh Stored Procedure with Sales Executive UUID support
CREATE OR REPLACE FUNCTION public.create_tenant_site_visit(
  p_tenant_id UUID,
  p_project_id UUID,
  p_lead_id UUID DEFAULT NULL,
  p_buyer_name VARCHAR DEFAULT 'Valued Buyer',
  p_buyer_phone VARCHAR DEFAULT '+91 98765 43210',
  p_buyer_email VARCHAR DEFAULT 'buyer@example.com',
  p_visit_date DATE DEFAULT CURRENT_DATE,
  p_visit_time VARCHAR DEFAULT '03:00 PM',
  p_visitors_count INT DEFAULT 1,
  p_preferred_config VARCHAR DEFAULT '3 BHK',
  p_status VARCHAR DEFAULT 'Confirmed',
  p_booking_type VARCHAR DEFAULT 'Manual',
  p_assigned_sales_exec_id UUID DEFAULT NULL,
  p_notes TEXT DEFAULT 'Scheduled via PropSales AI Assistant'
)
RETURNS SETOF public.site_visit_bookings
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_lead_id UUID;
BEGIN
  v_lead_id := p_lead_id;
  IF v_lead_id IS NULL THEN
    v_lead_id := 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::uuid;
  END IF;

  RETURN QUERY
  INSERT INTO public.site_visit_bookings (
    tenant_id,
    project_id,
    lead_id,
    buyer_name,
    buyer_phone,
    buyer_email,
    visit_date,
    visit_time,
    visitors_count,
    preferred_config,
    status,
    booking_type,
    assigned_sales_exec_id,
    notes
  ) VALUES (
    p_tenant_id,
    p_project_id,
    v_lead_id,
    p_buyer_name,
    p_buyer_phone,
    p_buyer_email,
    p_visit_date,
    p_visit_time,
    p_visitors_count,
    p_preferred_config,
    p_status,
    p_booking_type,
    p_assigned_sales_exec_id,
    p_notes
  )
  RETURNING *;
END;
$$;

-- 5. Create Reschedule Stored Procedure
DROP FUNCTION IF EXISTS public.reschedule_site_visit;
CREATE OR REPLACE FUNCTION public.reschedule_site_visit(
  p_booking_id UUID,
  p_new_date DATE,
  p_new_time VARCHAR
)
RETURNS SETOF public.site_visit_bookings
LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  RETURN QUERY
  UPDATE public.site_visit_bookings
  SET 
    visit_date = p_new_date,
    visit_time = p_new_time,
    status = 'Rescheduled'
  WHERE id = p_booking_id
  RETURNING *;
END;
$$;

-- 6. Create Cancel Booking Stored Procedure (cancel_site_visit API)
DROP FUNCTION IF EXISTS public.cancel_site_visit;
CREATE OR REPLACE FUNCTION public.cancel_site_visit(
  p_booking_id UUID,
  p_reason TEXT DEFAULT 'Cancelled by User/Builder'
)
RETURNS SETOF public.site_visit_bookings
LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  RETURN QUERY
  UPDATE public.site_visit_bookings
  SET 
    status = 'Cancelled',
    notes = COALESCE(notes, '') || ' [Cancellation Reason: ' || p_reason || ']'
  WHERE id = p_booking_id
  RETURNING *;
END;
$$;

-- 7. Grant execute permissions on all stored procedures
GRANT EXECUTE ON FUNCTION public.create_tenant_site_visit TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reschedule_site_visit TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_site_visit TO anon, authenticated;

-- 8. Reload PostgREST schema cache
NOTIFY pgrst, 'reload schema';
