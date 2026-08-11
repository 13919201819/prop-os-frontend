-- ============================================================================
-- PropOS / PropSales AI Migration: Secure Password Hashing & OTP Persistence
-- Run this in Supabase SQL Editor to update DDL and auto-encrypt passwords
-- ============================================================================

-- 1. Ensure pgcrypto extension is enabled for bcrypt hashing
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 2. Add columns if not already existing
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS password_hash TEXT;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS last_login TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS otp_code VARCHAR(50);
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS otp_expires_at TIMESTAMP WITH TIME ZONE;

-- 3. Automated pgcrypto Password Encryption Trigger
-- Ensures any password inserted or updated is automatically converted into a secure bcrypt hash ($2b$)
CREATE OR REPLACE FUNCTION public.encrypt_user_password()
RETURNS TRIGGER AS $$
BEGIN
    -- If password_hash is non-null/non-empty and not already a bcrypt or sha256 hash string, encrypt it with bcrypt
    IF NEW.password_hash IS NOT NULL 
       AND NEW.password_hash != '' 
       AND NEW.password_hash NOT LIKE '$2b$%' 
       AND NEW.password_hash NOT LIKE '$2a$%' 
       AND NEW.password_hash NOT LIKE 'sha256:%' THEN
        NEW.password_hash := crypt(NEW.password_hash, gen_salt('bf', 10));
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trigger_encrypt_user_password ON public.users;
CREATE TRIGGER trigger_encrypt_user_password
    BEFORE INSERT OR UPDATE OF password_hash ON public.users
    FOR EACH ROW EXECUTE FUNCTION public.encrypt_user_password();

-- 4. One-time Migration: Automatically encrypt any existing plain-text passwords in public.users
UPDATE public.users 
SET password_hash = crypt(password_hash, gen_salt('bf', 10))
WHERE password_hash IS NOT NULL 
  AND password_hash != '' 
  AND password_hash NOT LIKE '$2b$%' 
  AND password_hash NOT LIKE '$2a$%';
