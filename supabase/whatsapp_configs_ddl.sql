-- ============================================================================
-- PROPOSALES AI / PROPOS: WHATSAPP BUSINESS WIDGET CONFIGURATION TABLE DDL
-- ============================================================================

-- Table Definition: public.whatsapp_configs
CREATE TABLE IF NOT EXISTS public.whatsapp_configs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID UNIQUE NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    phone_number VARCHAR(50) NOT NULL DEFAULT '+91 98765 00000',
    business_display_name VARCHAR(255) NOT NULL DEFAULT 'Prestige Grand Pinnacle Sales Concierge',
    welcome_message TEXT NOT NULL DEFAULT 'Welcome to Prestige Grand Pinnacle! 🏢 How can our WhatsApp Sales Concierge assist you today?',
    widget_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    widget_position VARCHAR(50) NOT NULL DEFAULT 'bottom-right' CHECK (widget_position IN ('bottom-right', 'bottom-left', 'dual-floating')),
    auto_reply_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    meta_phone_number_id VARCHAR(100) DEFAULT '1098274653891',
    meta_waba_id VARCHAR(100) DEFAULT '2094857102938',
    meta_access_token TEXT DEFAULT '',
    webhook_verify_token VARCHAR(255) NOT NULL DEFAULT 'propsales_wa_verify_2026',
    prebuilt_messages JSONB DEFAULT '[
        {
            "id": "pm-1",
            "label": "Inquire 3 BHK Floor Plan",
            "icon": "🏢",
            "category": "Floor Plan",
            "message_text": "Hi! I am interested in Prestige Grand Pinnacle. Please share 3 BHK floor plans and pricing."
        },
        {
            "id": "pm-2",
            "label": "Request Brochure PDF",
            "icon": "📄",
            "category": "Brochure",
            "message_text": "Hello! Please send the official project brochure PDF for Prestige Grand Pinnacle."
        },
        {
            "id": "pm-3",
            "label": "Schedule Site Visit",
            "icon": "📅",
            "category": "Site Visit",
            "message_text": "Hi! I would like to book a site visit tour for this weekend. Please confirm available slots."
        },
        {
            "id": "pm-4",
            "label": "Get Payment Plan Slabs",
            "icon": "💰",
            "category": "Pricing",
            "message_text": "Hi! Could you please share the flexi 10:90 bank loan payment plan details?"
        }
    ]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Index on tenant_id for high performance queries
CREATE INDEX IF NOT EXISTS idx_whatsapp_configs_tenant ON public.whatsapp_configs(tenant_id);

-- Auto Update Modified Timestamp Trigger
DROP TRIGGER IF EXISTS update_whatsapp_configs_modtime ON public.whatsapp_configs;
CREATE TRIGGER update_whatsapp_configs_modtime 
    BEFORE UPDATE ON public.whatsapp_configs 
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Row Level Security (RLS)
ALTER TABLE public.whatsapp_configs ENABLE ROW LEVEL SECURITY;

-- RLS Policy 1: Tenant members & Super Admin manage their WhatsApp settings
DROP POLICY IF EXISTS "Tenant manage whatsapp config" ON public.whatsapp_configs;
CREATE POLICY "Tenant manage whatsapp config" 
ON public.whatsapp_configs FOR ALL USING (tenant_id = public.current_user_tenant_id() OR public.is_super_admin());

-- RLS Policy 2: Public anonymous & authenticated buyers read active WhatsApp widget config
DROP POLICY IF EXISTS "Public read whatsapp config" ON public.whatsapp_configs;
CREATE POLICY "Public read whatsapp config" 
ON public.whatsapp_configs FOR SELECT TO anon, authenticated USING (true);
