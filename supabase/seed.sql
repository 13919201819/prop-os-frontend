-- ============================================================================
-- propOS / PropSales AI: Complete Production-Grade Seed Data
-- ============================================================================

-- 1. Insert Sample Tenants (Organizations)
INSERT INTO public.tenants (id, name, logo_url, plan, status, total_projects, total_leads, monthly_conversations, max_conversations, member_count)
VALUES 
  (
    '11111111-1111-1111-1111-111111111111', 
    'Prestige Group Developers', 
    'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=300&q=80', 
    'Enterprise', 
    'Active', 
    12, 
    450, 
    2450, 
    10000, 
    8
  ),
  (
    '22222222-2222-2222-2222-222222222222', 
    'Brigade Enterprises', 
    'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=300&q=80', 
    'Growth', 
    'Active', 
    5, 
    180, 
    920, 
    5000, 
    4
  )
ON CONFLICT (id) DO NOTHING;

-- 2. Insert Sample Widget Configs
INSERT INTO public.widget_configs (id, tenant_id, theme_color, position, agent_name, greeting_text, avatar_url, builder_logo, primary_hex, enabled_features)
VALUES 
  (
    '33333333-3333-3333-3333-333333333333',
    '11111111-1111-1111-1111-111111111111',
    'brand',
    'bottom-right',
    'Prestige AI Sales Advisor',
    'Welcome to Prestige Group! Discover luxury living in Bangalore.',
    'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80',
    'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=300&q=80',
    '#2563EB',
    '{"chat": true, "voice": true, "recommend": true, "compare": true, "booking": true}'::jsonb
  )
ON CONFLICT (id) DO NOTHING;

-- 3. Insert Sample Projects
INSERT INTO public.projects (
  id, tenant_id, name, tagline, location, city, rera_id, status, total_units, available_units, 
  price_range_str, min_price_lakhs, max_price_lakhs, possession_date, amenities, nearby_highlights, banks, gallery_images, faqs
)
VALUES 
  (
    '44444444-4444-4444-4444-444444444444',
    '11111111-1111-1111-1111-111111111111',
    'Prestige Falcon City',
    'Luxury 2, 3 & 4 BHK Apartments on Kanakapura Road',
    'Kanakapura Main Road, Anjanadri Layout',
    'Bangalore',
    'PRM/KA/RERA/1251/310/PR/170913/000114',
    'Ready to Move',
    2520,
    140,
    '₹85L - ₹2.40Cr',
    85.00,
    240.00,
    '2025-12-31',
    '["Clubhouse", "Infinity Pool", "Tennis Court", "Gymnasium", "24/7 Security", "EV Charging", "Children Play Area", "Squash Court"]'::jsonb,
    '{"schools": ["Delhi Public School (1.2 km)", "Kumarans School (2.5 km)"], "hospitals": ["Apollo Hospital (3.0 km)", "Fortis Hospital (4.2 km)"], "metro": ["Doddakallasandra Metro Station (400m)"]}'::jsonb,
    '["HDFC Bank", "State Bank of India", "ICICI Bank", "Axis Bank"]'::jsonb,
    '["https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=80", "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80", "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80"]'::jsonb,
    '[{"question": "Is the project RERA approved?", "answer": "Yes, PRM/KA/RERA/1251/310/PR/170913/000114."}, {"question": "What is the maintenance fee?", "answer": "Approx ₹4.5 per sq ft per month."}]'::jsonb
  ),
  (
    '55555555-5555-5555-5555-555555555555',
    '11111111-1111-1111-1111-111111111111',
    'Prestige Park Grove',
    'Ultra-Luxury Villa & High-Rise Apartments in Whitefield',
    'Whitefield Main Road, Seegehalli',
    'Bangalore',
    'PRM/KA/RERA/1251/304/PR/100823/006141',
    'Newly Launched',
    3600,
    890,
    '₹1.10Cr - ₹3.80Cr',
    110.00,
    380.00,
    '2028-06-30',
    '["Golf Putting", "Pet Park", "Private Cinema", "Olympic Pool", "Spa & Sauna", "Co-working Lounge"]'::jsonb,
    '{"schools": ["The International School Bangalore (3.0 km)"], "hospitals": ["Manipal Hospital Whitefield (1.8 km)"], "metro": ["Hope Farm Metro Station (1.0 km)"]}'::jsonb,
    '["HDFC Bank", "ICICI Bank", "Kotak Mahindra"]'::jsonb,
    '["https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80"]'::jsonb,
    '[{"question": "When is possession expected?", "answer": "June 2028."}]'::jsonb
  )
ON CONFLICT (id) DO NOTHING;

-- 4. Insert Sample Project Documents
INSERT INTO public.project_documents (id, project_id, tenant_id, name, category, file_url, file_size_str, status, vector_chunks_count)
VALUES 
  (
    '66666666-6666-6666-6666-666666666666',
    '44444444-4444-4444-4444-444444444444',
    '11111111-1111-1111-1111-111111111111',
    'Prestige Falcon City Master Brochure.pdf',
    'Brochure',
    'https://example.com/docs/prestige_falcon_brochure.pdf',
    '14.2 MB',
    'Indexed',
    28
  ),
  (
    '77777777-7777-7777-7777-777777777777',
    '44444444-4444-4444-4444-444444444444',
    '11111111-1111-1111-1111-111111111111',
    'Price Sheet & Cost Breakdown 2026.pdf',
    'Price Sheet',
    'https://example.com/docs/prestige_price_sheet.pdf',
    '2.4 MB',
    'Indexed',
    12
  )
ON CONFLICT (id) DO NOTHING;

-- 5. Insert Sample Inventory Flats
INSERT INTO public.flats (
  id, project_id, tenant_id, unit_number, tower, floor, config, area_sq_ft, price_lakhs, facing, balconies, parking_spots, view_type, status, floor_plan_url
)
VALUES 
  (
    '88888888-8888-8888-8888-888888888888',
    '44444444-4444-4444-4444-444444444444',
    '11111111-1111-1111-1111-111111111111',
    'A-1402',
    'Tower A',
    14,
    '3 BHK',
    1580.00,
    142.50,
    'East',
    2,
    2,
    'Clubhouse View',
    'Available',
    'https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=800&q=80'
  ),
  (
    '99999999-9999-9999-9999-999999999999',
    '44444444-4444-4444-4444-444444444444',
    '11111111-1111-1111-1111-111111111111',
    'B-0804',
    'Tower B',
    8,
    '2 BHK',
    1240.00,
    98.00,
    'North-East',
    1,
    1,
    'Garden View',
    'Available',
    'https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=800&q=80'
  )
ON CONFLICT (id) DO NOTHING;

-- 6. Insert Sample Leads
INSERT INTO public.leads (
  id, tenant_id, project_id, name, phone, email, budget_range_str, budget_lakhs, preferred_config, 
  timeline, loan_required, use_type, lead_score, score_reason, source, status, conversation_summary
)
VALUES 
  (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    '11111111-1111-1111-1111-111111111111',
    '44444444-4444-4444-4444-444444444444',
    'Rahul Sharma',
    '+91 98765 43210',
    'rahul.sharma@gmail.com',
    '₹1.20Cr - ₹1.50Cr',
    145.00,
    '3 BHK',
    'Immediate',
    true,
    'Self Use',
    'HOT',
    'High budget match for 3BHK, requested site visit this weekend, pre-approved loan with HDFC.',
    'AI Web Widget',
    'Site Visit Booked',
    'Buyer expressed strong interest in Tower A 3BHK units on higher floors with East facing. Verified phone number via OTP.'
  ),
  (
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    '11111111-1111-1111-1111-111111111111',
    '44444444-4444-4444-4444-444444444444',
    'Priya Sundaram',
    '+91 91234 56789',
    'priya.sundaram@outlook.com',
    '₹80L - ₹1.00Cr',
    95.00,
    '2 BHK',
    'Within 3 Months',
    false,
    'Investment',
    'WARM',
    'Comparing Prestige Falcon City with Brigade Cosmopolis. Looking for rental yield.',
    'ElevenLabs Voice AI',
    'Contacted',
    'Voice AI call completed. Inquired about expected rental yields (4.2%) and proximity to metro station.'
  )
ON CONFLICT (id) DO NOTHING;

-- 7. Insert Sample Chat Messages
INSERT INTO public.lead_chat_messages (id, lead_id, sender, message, metadata)
VALUES 
  (
    'cccccccc-cccc-cccc-cccc-cccccccccccc',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    'user',
    'Hi! Are 3 BHK apartments available at Prestige Falcon City?',
    '{}'::jsonb
  ),
  (
    'dddddddd-dddd-dddd-dddd-dddddddddddd',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    'ai',
    'Hello Rahul! Yes, we have premium 3 BHK units available starting at ₹1.42 Cr (1,580 sq ft) with East & North-East facing views.',
    '{"recommended_unit": "A-1402"}'::jsonb
  )
ON CONFLICT (id) DO NOTHING;

-- 8. Insert Sample Site Visit Booking
INSERT INTO public.site_visit_bookings (
  id, tenant_id, lead_id, project_id, buyer_name, buyer_phone, buyer_email, visit_date, visit_time, visitors_count, preferred_config, status, notes
)
VALUES 
  (
    'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
    '11111111-1111-1111-1111-111111111111',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    '44444444-4444-4444-4444-444444444444',
    'Rahul Sharma',
    '+91 98765 43210',
    'rahul.sharma@gmail.com',
    '2026-08-08',
    '11:30 AM',
    3,
    '3 BHK',
    'Confirmed',
    'Wants to tour Clubhouse, sample 3BHK flat A-1402, and discuss loan options with HDFC rep.'
  )
ON CONFLICT (id) DO NOTHING;

-- 9. Insert Sample Billing Transaction
INSERT INTO public.payment_transactions (
  id, tenant_id, invoice_no, plan_id, plan_name, region, amount, base_amount, tax_amount, currency, payment_method, status, customer_name, customer_email, company_name, gstin
)
VALUES 
  (
    'ffffffff-ffff-ffff-ffff-ffffffffffff',
    '11111111-1111-1111-1111-111111111111',
    'INV-2026-0089',
    'enterprise',
    'Enterprise Plan',
    'india',
    176882.00,
    149900.00,
    26982.00,
    'INR',
    'razorpay',
    'SUCCESS',
    'Irfan Razack',
    'billing@prestigeconstructions.com',
    'Prestige Estates Projects Ltd',
-- 10. Insert Sample Tenant Sales Executives
INSERT INTO public.tenant_sales_executives (
  id, tenant_id, name, role, avatar_url, deals_closed, sales_revenue_cr, conversion_rate, avg_response_time, badge
)
VALUES 
  (
    '10101010-1010-1010-1010-101010101010',
    '11111111-1111-1111-1111-111111111111',
    'Rohan Sharma',
    'Senior Sales Manager',
    'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&q=80&w=200',
    12,
    18.40,
    '94%',
    '2 mins',
    '🏆 Top Closer of Month'
  ),
  (
    '20202020-2020-2020-2020-202020202020',
    '11111111-1111-1111-1111-111111111111',
    'Priya Mehta',
    'Luxury Housing Specialist',
    'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=200',
    10,
    14.80,
    '91%',
    '3 mins',
    '🌟 High Customer CSAT'
  ),
  (
    '30303030-3030-3030-3030-303030303030',
    '11111111-1111-1111-1111-111111111111',
    'Vikram Malhotra',
    'Penthouse & Villa Specialist',
    'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&q=80&w=200',
    8,
    11.20,
    '88%',
    '4 mins',
    '💎 Highest Ticket Avg'
  ),
  (
    '40404040-4040-4040-4040-404040404040',
    '11111111-1111-1111-1111-111111111111',
    'Ankit Verma',
    'Junior Sales Associate',
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200',
    4,
    4.20,
    '82%',
    '5 mins',
    '🚀 Rising Star'
  )
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- END OF SEED DATA
-- ============================================================================
