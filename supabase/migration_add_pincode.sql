-- ============================================================================
-- Migration: Add pincode column to projects table
-- ============================================================================

ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS pincode VARCHAR(20);

-- Comment for schema documentation
COMMENT ON COLUMN public.projects.pincode IS 'Postal Pincode of the project location';
