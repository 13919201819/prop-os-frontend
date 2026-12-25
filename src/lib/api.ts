import { supabase } from './supabase';
import { ENV } from './env';

export const API_BASE_URL = ENV.API_URL;
export const BACKEND_ORIGIN = API_BASE_URL.replace(/\/api\/v1$/, '');
const UUID_REGEX = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

/**
 * Resolve any DB-stored image path (`/api/v1/uploads/cdn/{id}`) or CDN URL cleanly for browser <img> rendering.
 */
export function resolveCdnAssetUrl(url?: string | null): string {
  const clean = (url || '').trim();
  if (!clean) return '';
  if (clean.startsWith('data:') || clean.startsWith('http://') || clean.startsWith('https://') || clean.startsWith('blob:')) {
    return clean;
  }
  if (clean.startsWith('/api/')) {
    return `${BACKEND_ORIGIN}${clean}`;
  }
  return clean;
}

/**
 * Strips full origin prefix from internal CDN URLs before persisting in DB entity tables.
 */
export function toStoredCdnPath(url?: string | null): string {
  const clean = (url || '').trim();
  if (!clean) return '';
  const match = clean.match(/\/api\/v1\/uploads\/(?:cdn|image)\/[0-9a-fA-F-]{36}/);
  if (match) return match[0].replace('/uploads/image/', '/uploads/cdn/');
  return clean;
}

export function toValidUUID(id?: string): string {
  if (id && UUID_REGEX.test(id)) {
    return id;
  }
  const storedTenantId = typeof window !== 'undefined' ? localStorage.getItem('propsales_active_tenant_id') : null;
  if (storedTenantId && UUID_REGEX.test(storedTenantId)) {
    return storedTenantId;
  }
  return '';
}

/**
 * Dynamically resolves active tenant UUID from session or database
 */
export async function getActiveTenantUUID(): Promise<string> {
  try {
    const storedTenantId = typeof window !== 'undefined' ? localStorage.getItem('propsales_active_tenant_id') : null;
    if (storedTenantId && UUID_REGEX.test(storedTenantId)) {
      return storedTenantId;
    }
    const userProfileStr = localStorage.getItem('propsales_user_profile');
    if (userProfileStr) {
      try {
        const parsed = JSON.parse(userProfileStr);
        if (parsed.tenant_id && UUID_REGEX.test(parsed.tenant_id)) {
          localStorage.setItem('propsales_active_tenant_id', parsed.tenant_id);
          return parsed.tenant_id;
        }
      } catch {}
    }
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user?.user_metadata?.tenant_id && UUID_REGEX.test(session.user.user_metadata.tenant_id)) {
      localStorage.setItem('propsales_active_tenant_id', session.user.user_metadata.tenant_id);
      return session.user.user_metadata.tenant_id;
    }
    if (session?.user?.id) {
      const { data } = await supabase.from('users').select('tenant_id').eq('id', session.user.id).maybeSingle();
      if (data?.tenant_id && UUID_REGEX.test(data.tenant_id)) {
        localStorage.setItem('propsales_active_tenant_id', data.tenant_id);
        return data.tenant_id;
      }
    }
  } catch {}
  return '';
}


const IN_FLIGHT_GETS = new Map<string, Promise<any>>();
const GET_CACHE = new Map<string, { data: any; expiry: number }>();
const GET_CACHE_TTL_MS = 5000;

export function clearApiCache() {
  GET_CACHE.clear();
  IN_FLIGHT_GETS.clear();
}

/**
 * Authenticated Fetch wrapper that automatically injects
 * Supabase JWT Bearer token into Authorization headers for requests to Azure FastAPI
 */
export async function authenticatedFetch(endpoint: string, options: RequestInit = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${API_BASE_URL}${cleanEndpoint}`;

  // Clear cache on mutations
  if (method !== 'GET') {
    clearApiCache();
  } else {
    // Check TTL memory cache for GET requests
    const cached = GET_CACHE.get(url);
    if (cached && Date.now() < cached.expiry) {
      return cached.data;
    }
    // Check in-flight promise deduplication
    if (IN_FLIGHT_GETS.has(url)) {
      return await IN_FLIGHT_GETS.get(url);
    }
  }

  const executeFetch = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    const token = session?.access_token || (typeof window !== 'undefined' ? localStorage.getItem('propsales_auth_token') : null);

    const isFormData = options.body instanceof FormData;

    const headers: Record<string, string> = {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(options.headers as Record<string, string> || {}),
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), method === 'GET' ? 5000 : 10000);

    try {
      const response = await fetch(url, {
        ...options,
        headers,
        signal: controller.signal
      });

      if (!response.ok) {
        const errorBody = await response.text();
        console.warn(`[API Notice] (${response.status}) ${url}: ${errorBody}`);
        throw new Error(`API Error (${response.status}): ${errorBody}`);
      }

      const resData = await response.json();
      if (method === 'GET') {
        GET_CACHE.set(url, { data: resData, expiry: Date.now() + GET_CACHE_TTL_MS });
      }
      return resData;
    } catch (err: any) {
      console.info(`[API Notice] API endpoint ${cleanEndpoint} unreachable or local backend offline:`, err?.message || err);
      throw err;
    } finally {
      clearTimeout(timeoutId);
      if (method === 'GET') {
        IN_FLIGHT_GETS.delete(url);
      }
    }
  };

  if (method === 'GET') {
    const fetchPromise = executeFetch();
    IN_FLIGHT_GETS.set(url, fetchPromise);
    return await fetchPromise;
  }

  return await executeFetch();
}

// Secured Azure API Service Object
export const apiService = {
  async checkEmail(email: string): Promise<boolean> {
    const cleanEmail = email.trim().toLowerCase();
    try {
      const res = await authenticatedFetch(`/auth/check-email?email=${encodeURIComponent(cleanEmail)}`);
      return Boolean(res?.exists);
    } catch {
      return false;
    }
  },

  async registerUser(params: { email: string; password: string; name: string; tenantName?: string; role?: string }) {
    const cleanEmail = params.email.trim().toLowerCase();
    try {
      const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cleanEmail,
          password: params.password,
          name: params.name,
          tenant_name: params.tenantName || `${params.name}'s Organization`,
          role: params.role || 'builder_admin'
        })
      });
      const data = await response.json().catch(() => null);
      if (response.ok && data) {
        return { success: true, ...data };
      }
      return {
        success: false,
        status: response.status,
        error: data?.detail || data?.message || 'Registration failed'
      };
    } catch (err: any) {
      console.info('Backend registerUser notice:', err?.message || err);
      return { success: false, status: 500, error: err?.message || 'Server connection error' };
    }
  },

  async loginUser(params: { email: string; password: string }) {
    const cleanEmail = params.email.trim().toLowerCase();
    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cleanEmail,
          password: params.password
        })
      });

      const data = await response.json().catch(() => null);

      if (response.ok && data?.access_token) {
        if (data.user?.tenant_id) {
          localStorage.setItem('propsales_active_tenant_id', data.user.tenant_id);
        }
        return { success: true, access_token: data.access_token, user: data.user };
      }

      const detailMsg = data?.detail || data?.message || (response.status === 401 ? `Invalid password for ${cleanEmail}` : response.status === 404 ? `No user found with email ${cleanEmail}` : 'Authentication failed');
      return { success: false, status: response.status, error: detailMsg };
    } catch (err: any) {
      console.info('FastAPI loginUser notice:', err?.message || err);
      return { success: false, status: 500, error: err?.message || 'Server connection error' };
    }
  },

  async logoutUser() {
    try {
      await authenticatedFetch('/auth/logout', { method: 'POST' });
    } catch {}
    const { signOutUser } = await import('./supabase');
    await signOutUser();
  },






  async sendSignupOtp(email: string, name: string = "", isPasswordReset: boolean = false) {
    const cleanEmail = email.trim().toLowerCase();
    const endpoint = isPasswordReset ? '/auth/forgot-password' : '/auth/request-otp';

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);
      try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: cleanEmail, name }),
          signal: controller.signal
        });
        const data = await response.json().catch(() => null);
        if (response.ok && data) {
          if (data.fallback_otp) {
            try {
              localStorage.setItem(`propsales_otp_${cleanEmail}`, JSON.stringify({
                code: String(data.fallback_otp),
                expiresAt: Date.now() + 5 * 60 * 1000
              }));
            } catch {}
          }
          return data;
        }
        return {
          status: 'error',
          email_sent: false,
          statusCode: response.status,
          error: data?.detail || data?.message || 'Failed to dispatch OTP email.'
        };
      } finally {
        clearTimeout(timeoutId);
      }
    } catch (err: any) {
      console.warn('Backend request-otp notice:', err?.message || err);
      return {
        status: 'error',
        email_sent: false,
        error: err?.message || 'Unable to reach authentication server to send OTP.'
      };
    }
  },

  async verifySignupOtp(email: string, otpCode: string, clearOtp: boolean = true) {
    const cleanEmail = email.trim().toLowerCase();
    const entered = otpCode.trim();

    const response = await fetch(`${API_BASE_URL}/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleanEmail, otp_code: entered, clear_otp: clearOtp })
    });
    const data = await response.json().catch(() => null);

    if (response.ok && data && (data.verified || data.status === 'success')) {
      if (data.access_token) {
        localStorage.setItem('propsales_auth_token', data.access_token);
      }
      if (data.user?.tenant_id) {
        localStorage.setItem('propsales_active_tenant_id', data.user.tenant_id);
      }
      try {
        localStorage.removeItem(`propsales_otp_${cleanEmail}`);
      } catch {}
      return data;
    }

    throw new Error(
      data?.detail || data?.message || 'Invalid or expired verification code. Please check your email inbox and enter the 6-digit OTP code.'
    );
  },

  async forgotPassword(email: string) {
    const cleanEmail = email.trim().toLowerCase();
    try {
      const response = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail })
      });
      const data = await response.json().catch(() => null);
      if (response.ok && data) {
        return {
          success: true,
          email_sent: data.email_sent,
          email_error: data.email_error,
          fallback_otp: data.fallback_otp,
          message: data.message || 'Verification code sent.'
        };
      }
      return {
        success: false,
        status: response.status,
        error: data?.detail || data?.message || (response.status === 404 ? `The entered email ID '${cleanEmail}' does not exist.` : 'Failed to process forgot password request')
      };
    } catch (err: any) {
      return {
        success: false,
        status: 500,
        error: err?.message || 'Unable to reach authentication server.'
      };
    }
  },

  async resetPassword(email: string, otpCode: string, newPassword: string) {
    const cleanEmail = email.trim().toLowerCase();
    const entered = otpCode.trim();
    try {
      const response = await fetch(`${API_BASE_URL}/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, otp_code: entered, new_password: newPassword })
      });
      const data = await response.json().catch(() => null);
      if (response.ok) {
        return { success: true, message: data?.message || 'Password reset successfully.' };
      }
      return {
        success: false,
        status: response.status,
        error: data?.detail || data?.message || 'Invalid or expired OTP code.'
      };
    } catch (err: any) {
      return { success: false, status: 500, error: err?.message || 'Unable to reach authentication server.' };
    }
  },


  // --- ANALYTICS ENDPOINTS ---
  async getDashboardMetrics(tenantId?: string) {
    const validTenantId = toValidUUID(tenantId);
    try {
      return await authenticatedFetch(`/analytics/dashboard-metrics?tenant_id=${validTenantId}`);
    } catch (err: any) {
      console.warn('Azure API getDashboardMetrics fallback:', err?.message || err);
      const { data } = await supabase.rpc('get_dashboard_metrics', { p_tenant_id: validTenantId });
      return data;
    }
  },

  async getExecutiveLeaderboard(tenantId?: string) {
    const validTenantId = toValidUUID(tenantId);
    try {
      return await authenticatedFetch(`/analytics/executive-leaderboard?tenant_id=${validTenantId}`);
    } catch (err: any) {
      console.warn('Azure API getExecutiveLeaderboard fallback:', err?.message || err);
      const { data } = await supabase.rpc('get_executive_leaderboard', { p_tenant_id: validTenantId });
      return data;
    }
  },

  async getLeadChannelAnalytics(tenantId?: string) {
    const validTenantId = toValidUUID(tenantId);
    try {
      return await authenticatedFetch(`/analytics/lead-channel-analytics?tenant_id=${validTenantId}`);
    } catch (err: any) {
      console.warn('Azure API getLeadChannelAnalytics fallback:', err?.message || err);
      const { data } = await supabase.rpc('get_lead_channel_analytics', { p_tenant_id: validTenantId });
      return data;
    }
  },

  // --- PROJECTS & INVENTORY ---
  async getTenantDetails(tenantId?: string) {
    const validId = toValidUUID(tenantId);
    if (!validId) return [];
    try {
      const { data, error } = await supabase.from('tenants').select('*').eq('id', validId);
      if (!error && data && data.length > 0) {
        return data;
      }
    } catch {}
    return [];
  },

  async updateTenantDetails(tenantId: string, updates: Record<string, any>) {
    const validId = toValidUUID(tenantId);
    if (!validId) return null;
    const payload: Record<string, any> = {};
    if (updates.name !== undefined) payload.name = updates.name.trim();
    if (updates.address !== undefined) payload.address = updates.address;
    if (updates.contactPhone !== undefined) payload.contact_phone = updates.contactPhone;
    if (updates.contact_phone !== undefined) payload.contact_phone = updates.contact_phone;
    if (updates.contactEmail !== undefined) payload.contact_email = updates.contactEmail;
    if (updates.contact_email !== undefined) payload.contact_email = updates.contact_email;
    if (updates.gstin !== undefined) payload.gstin = updates.gstin;

    try {
      const { data, error } = await supabase.from('tenants').update(payload).eq('id', validId).select().maybeSingle();
      if (!error && data) return data;
    } catch (err) {
      console.error('[apiService] updateTenantDetails error:', err);
    }
    return null;
  },

  async getProjects(tenantId?: string) {
    const validId = toValidUUID(tenantId);
    if (!validId) return [];
    try {
      return await authenticatedFetch(`/projects?tenant_id=${validId}`);
    } catch {
      const { data } = await supabase.from('projects').select('*').eq('tenant_id', validId);
      return data || [];
    }
  },

  async getProjectDocuments(tenantId?: string, projectId?: string) {
    const validId = toValidUUID(tenantId);
    if (!validId) return [];
    try {
      const q = projectId ? `/ai/documents?tenant_id=${validId}&project_id=${projectId}` : `/ai/documents?tenant_id=${validId}`;
      return await authenticatedFetch(q);
    } catch {
      let query = supabase.from('project_documents').select('*').eq('tenant_id', validId);
      if (projectId) query = query.eq('project_id', projectId);
      const { data } = await query;
      return (data || []).map(d => ({
        id: d.id,
        tenant_id: d.tenant_id,
        project_id: d.project_id,
        title: d.name,
        name: d.name,
        filename: d.file_url || d.name,
        file_type: d.name?.endsWith('.pdf') ? 'application/pdf' : 'text/plain',
        file_size: 3800000,
        chunk_count: d.vector_chunks_count || 1,
        status: d.status || 'Indexed',
        created_at: d.created_at || '2026-08-15T12:00:00Z',
        updated_at: d.updated_at || d.created_at || '2026-08-16T12:00:00Z'
      }));
    }
  },

  async createProject(projectData: any) {
    const validTenantId = toValidUUID(projectData.tenantId || projectData.tenant_id);
    const mergedHighlights = {
      ...(projectData.nearbyHighlights || projectData.nearby_highlights || { schools: [], hospitals: [], metro: [] }),
      ...(projectData.propertyType ? { propertyType: projectData.propertyType } : {}),
      ...(projectData.characteristics ? { characteristics: projectData.characteristics } : {}),
    };
    const minP = Number(projectData.minPriceLakhs ?? projectData.min_price_lakhs ?? 0);
    const maxP = Number(projectData.maxPriceLakhs ?? projectData.max_price_lakhs ?? 0);
    const payload = {
      name: projectData.name,
      tagline: projectData.tagline || '',
      location: projectData.location || 'Prime Location',
      city: projectData.city || 'Metropolitan City',
      rera_id: projectData.reraId || projectData.rera_id || '',
      status: projectData.status || 'Under Construction',
      total_units: Number(projectData.totalUnits ?? projectData.total_units ?? 0),
      available_units: Number(projectData.availableUnits ?? projectData.available_units ?? 0),
      price_range_str: projectData.priceRangeStr || projectData.priceRange || (minP > 0 || maxP > 0 ? `₹${minP}L - ₹${maxP}L` : ''),
      min_price_lakhs: minP,
      max_price_lakhs: maxP,
      possession_date: projectData.possessionDate || projectData.possession_date || null,
      amenities: projectData.amenities || [],
      nearby_highlights: mergedHighlights,
      banks: projectData.banks || [],
      property_type: projectData.propertyType || projectData.property_type || null,
      characteristics: projectData.characteristics || null,
      gallery_images: Array.isArray(projectData.galleryImages)
        ? projectData.galleryImages.map((u: string) => toStoredCdnPath(u)).filter(Boolean)
        : [],
    };

    try {
      const result = await authenticatedFetch(`/projects?tenant_id=${validTenantId}`, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      if (result) return result;
    } catch (err: any) {
      console.warn('FastAPI createProject notice, falling back to direct Supabase insert:', err?.message || err);
    }

    const dbInsertPayload = {
      tenant_id: validTenantId,
      name: payload.name,
      tagline: payload.tagline,
      location: payload.location,
      city: payload.city,
      rera_id: payload.rera_id,
      status: payload.status,
      total_units: payload.total_units,
      available_units: payload.available_units,
      price_range_str: payload.price_range_str,
      min_price_lakhs: payload.min_price_lakhs,
      max_price_lakhs: payload.max_price_lakhs,
      amenities: payload.amenities,
      nearby_highlights: payload.nearby_highlights,
      banks: payload.banks,
    };
    const { data } = await supabase.from('projects').insert([dbInsertPayload]).select().single();
    return data;
  },

  async uploadProjectDocFile(
    file: File,
    params: { projectId?: string; tenantId?: string; title?: string; category?: string; confirmOverwrite?: boolean } = {}
  ) {
    const MAX_DOC_BYTES = 5 * 1024 * 1024; // 5 MB max per PDF document
    const isPdf = file.name.toLowerCase().endsWith('.pdf') || file.type === 'application/pdf';
    if (!isPdf) {
      throw new Error(`Only PDF (.pdf) documents are allowed. "${file.name}" must be a PDF file matching one of the 5 project categories.`);
    }
    if (file.size > MAX_DOC_BYTES) {
      const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
      throw new Error(`Size limit exceeds! "${file.name}" (${sizeMb} MB) exceeds the 5.00 MB maximum limit per PDF.`);
    }

    const validTenantId = toValidUUID(params.tenantId);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('title', (params.title || file.name.replace(/\.[^/.]+$/, '')).trim());
    formData.append('category', params.category || 'Brochure');
    if (params.projectId && UUID_REGEX.test(params.projectId)) {
      formData.append('project_id', params.projectId);
    }
    if (validTenantId) {
      formData.append('tenant_id', validTenantId);
    }
    formData.append('confirm_overwrite', String(params.confirmOverwrite ?? true));

    const { data: { session } } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
    const token = session?.access_token || (typeof window !== 'undefined' ? localStorage.getItem('propsales_auth_token') : null);
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await fetch(`${API_BASE_URL}/ai/documents/upload`, {
      method: 'POST',
      headers,
      body: formData,
    });

    const data = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error(data?.detail || data?.message || `Document upload failed (${res.status}).`);
    }
    clearApiCache();
    return data;
  },

  async getDocumentReview(documentId: string, tenantId?: string) {
    const validTenantId = toValidUUID(tenantId);
    const { data: { session } } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
    const token = session?.access_token || (typeof window !== 'undefined' ? localStorage.getItem('propsales_auth_token') : null);
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    const qs = validTenantId ? `?tenant_id=${encodeURIComponent(validTenantId)}` : '';
    const res = await fetch(`${API_BASE_URL}/ai/documents/${encodeURIComponent(documentId)}/review${qs}`, {
      method: 'GET',
      headers,
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error(data?.detail || data?.message || `Failed to load document review (${res.status}).`);
    }
    return data;
  },

  getDocumentPreviewPdfUrl(documentId: string, tenantId?: string) {
    const validTenantId = toValidUUID(tenantId);
    const qs = validTenantId ? `?tenant_id=${encodeURIComponent(validTenantId)}` : '';
    return `${API_BASE_URL}/ai/documents/${encodeURIComponent(documentId)}/preview-pdf${qs}`;
  },

  async deleteProjectDocument(documentId: string, tenantId?: string) {
    const validTenantId = toValidUUID(tenantId);
    const { data: { session } } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
    const token = session?.access_token || (typeof window !== 'undefined' ? localStorage.getItem('propsales_auth_token') : null);
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    const qs = validTenantId ? `?tenant_id=${encodeURIComponent(validTenantId)}` : '';
    const res = await fetch(`${API_BASE_URL}/ai/documents/${encodeURIComponent(documentId)}${qs}`, {
      method: 'DELETE',
      headers,
    });
    clearApiCache();
    return res.ok;
  },

  async queryDocumentRag(params: { query: string; projectId?: string; tenantId?: string; category?: string; topK?: number }) {
    const validTenantId = toValidUUID(params.tenantId);
    const { data: { session } } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
    const token = session?.access_token || (typeof window !== 'undefined' ? localStorage.getItem('propsales_auth_token') : null);
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    const res = await fetch(`${API_BASE_URL}/ai/documents/rag-query`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        query: params.query,
        project_id: params.projectId && UUID_REGEX.test(params.projectId) ? params.projectId : undefined,
        tenant_id: validTenantId || undefined,
        category: params.category && params.category !== 'ALL' ? params.category : undefined,
        top_k: params.topK ?? 6,
      }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error(data?.detail || data?.message || `RAG query failed (${res.status}).`);
    }
    return data;
  },

  async updateProject(projectId: string, projectData: any) {
    // If no valid project ID is provided or if it's a client-side mock ID (proj-...), delegate to createProject (POST)
    if (!projectId || projectId === '' || projectId === 'undefined' || projectId.startsWith('proj-')) {
      console.info('[apiService] No valid existing project ID found for update; delegating to createProject (POST).');
      return await this.createProject(projectData);
    }

    const payload: Record<string, any> = {};
    if (projectData.name !== undefined) payload.name = projectData.name;
    if (projectData.tagline !== undefined) payload.tagline = projectData.tagline;
    if (projectData.location !== undefined) payload.location = projectData.location;
    if (projectData.city !== undefined) payload.city = projectData.city;
    if (projectData.pincode !== undefined) payload.pincode = projectData.pincode;
    if (projectData.pin_code !== undefined) payload.pincode = projectData.pin_code;
    if (projectData.reraId !== undefined) payload.rera_id = projectData.reraId;
    if (projectData.rera_id !== undefined) payload.rera_id = projectData.rera_id;
    if (projectData.status !== undefined) payload.status = projectData.status;
    if (projectData.minPriceLakhs !== undefined) payload.min_price_lakhs = Number(projectData.minPriceLakhs);
    if (projectData.maxPriceLakhs !== undefined) payload.max_price_lakhs = Number(projectData.maxPriceLakhs);
    if (projectData.priceRange !== undefined) payload.price_range_str = projectData.priceRange;
    if (projectData.possessionDate !== undefined) payload.possession_date = projectData.possessionDate;
    if (projectData.availableUnits !== undefined) payload.available_units = Number(projectData.availableUnits);
    if (projectData.totalUnits !== undefined) payload.total_units = Number(projectData.totalUnits);
    if (projectData.amenities !== undefined) payload.amenities = projectData.amenities;
    if (projectData.banks !== undefined) payload.banks = projectData.banks;
    if (projectData.galleryImages !== undefined) {
      payload.gallery_images = Array.isArray(projectData.galleryImages)
        ? projectData.galleryImages.map((u: string) => toStoredCdnPath(u)).filter(Boolean)
        : [];
    }
    if (
      projectData.nearbyHighlights !== undefined ||
      projectData.propertyType !== undefined ||
      projectData.characteristics !== undefined
    ) {
      payload.nearby_highlights = {
        ...(projectData.nearbyHighlights || { schools: [], hospitals: [], metro: [] }),
        ...(projectData.propertyType !== undefined ? { propertyType: projectData.propertyType } : {}),
        ...(projectData.characteristics !== undefined ? { characteristics: projectData.characteristics } : {}),
      };
    }

    try {
      return await authenticatedFetch(`/projects/${projectId}`, {
        method: 'PUT',
        body: JSON.stringify(payload)
      });
    } catch {
      if (!projectId) return null;
      const { data } = await supabase.from('projects').update(payload).eq('id', projectId).select().maybeSingle();
      return data;
    }
  },

  async deleteProject(projectId: string) {
    try {
      return await authenticatedFetch(`/projects/${projectId}`, {
        method: 'DELETE'
      });
    } catch (err) {
      await supabase.from('flats').delete().eq('project_id', projectId);
      await supabase.from('project_documents').delete().eq('project_id', projectId);
      await supabase.from('projects').delete().eq('id', projectId);
      return { status: 'success' };
    }
  },



  // --- LEADS ---
  async getLeads(tenantId?: string) {
    const validId = toValidUUID(tenantId);
    try {
      const res = await authenticatedFetch(`/leads?tenant_id=${validId}`);
      if (Array.isArray(res)) return res;
    } catch (e) {
      console.warn('[apiService] FastAPI getLeads notice, falling back to direct Supabase:', e);
    }

    try {
      let query = supabase.from('leads').select('*').order('created_at', { ascending: false });
      if (validId) {
        query = query.eq('tenant_id', validId);
      }
      const { data, error } = await query;
      if (!error && data) {
        return data;
      }
    } catch (e) {
      console.warn('[apiService] Direct Supabase getLeads notice:', e);
    }

    return [];
  },

  async createLead(leadData: any) {
    try {
      const payload = {
        tenant_id: leadData.tenant_id || leadData.tenantId,
        tenantId: leadData.tenant_id || leadData.tenantId,
        project_id: leadData.project_id || leadData.projectId,
        projectId: leadData.project_id || leadData.projectId,
        name: leadData.name,
        phone: leadData.phone,
        email: leadData.email,
        budget: leadData.budget || leadData.budget_range_str,
        budget_range_str: leadData.budget_range_str || leadData.budget,
        budgetRangeStr: leadData.budget_range_str || leadData.budget,
        preferred_config: leadData.preferred_config || leadData.preferredConfig,
        preferredConfig: leadData.preferred_config || leadData.preferredConfig,
        timeline: leadData.timeline,
        loan_required: leadData.loan_required ?? leadData.loanRequired,
        use_type: leadData.use_type || leadData.useType,
        lead_score: leadData.lead_score || leadData.leadScore,
        leadScore: leadData.lead_score || leadData.leadScore,
        score_reason: leadData.score_reason || leadData.scoreReason,
        scoreReason: leadData.score_reason || leadData.scoreReason,
        source: leadData.source,
        status: leadData.status,
        conversation_summary: leadData.conversation_summary || leadData.conversationSummary,
        conversationSummary: leadData.conversation_summary || leadData.conversationSummary,
        assigned_sales_exec_id: leadData.assigned_sales_exec_id || leadData.assignedSalesExecId,
        assignedSalesExecId: leadData.assigned_sales_exec_id || leadData.assignedSalesExecId,
        assigned_sales_exec_name: leadData.assigned_sales_exec_name || leadData.assignedSalesExecName,
        assignedSalesExecName: leadData.assigned_sales_exec_name || leadData.assignedSalesExecName,
      };
      return await authenticatedFetch('/leads', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
    } catch {
      const validTenantId = toValidUUID(leadData.tenant_id || leadData.tenantId);
      const validProjectId = toValidUUID(leadData.project_id || leadData.projectId);
      const validExecId = toValidUUID(leadData.assigned_sales_exec_id || leadData.assignedSalesExecId);
      const dbPayload: any = {
        tenant_id: validTenantId,
        project_id: validProjectId,
        name: leadData.name || 'Anonymous Buyer',
        phone: leadData.phone || '+91 98000 00000',
        email: leadData.email || 'buyer@example.com',
        budget_range_str: leadData.budget_range_str || leadData.budget || '₹90L - ₹1.20Cr',
        budget_lakhs: Number(leadData.budget_lakhs || leadData.budgetLakhs || 105),
        preferred_config: leadData.preferred_config || leadData.preferredConfig || '3 BHK',
        timeline: leadData.timeline || 'Immediate',
        loan_required: leadData.loan_required ?? leadData.loanRequired ?? true,
        use_type: leadData.use_type || leadData.useType || 'Self Use',
        lead_score: leadData.lead_score || leadData.leadScore || 'HOT',
        score_reason: leadData.score_reason || leadData.scoreReason || 'High budget match & active engagement with AI bot.',
        source: leadData.source || 'AI Web Widget',
        status: leadData.status || 'New',
        conversation_summary: leadData.conversation_summary || leadData.conversationSummary || 'Interactive AI chat session on project pricing & site visit.'
      };
      if (validExecId) {
        dbPayload.assigned_sales_exec_id = validExecId;
      }
      const { data } = await supabase.from('leads').upsert([dbPayload]).select().maybeSingle();
      return data || { id: crypto.randomUUID(), ...dbPayload };
    }
  },

  async updateLeadStatus(leadId: string, status: string) {
    try {
      return await authenticatedFetch(`/leads/${leadId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      });
    } catch {
      try {
        const { data } = await supabase.from('leads').update({ status }).eq('id', leadId).select().maybeSingle();
        if (data) return data;
      } catch {}
      return { id: leadId, status };
    }
  },

  async assignSalesExecToLead(leadId: string, execId: string, execName?: string) {
    try {
      return await authenticatedFetch(`/leads/${leadId}/assign-exec`, {
        method: 'PATCH',
        body: JSON.stringify({
          assigned_sales_exec_id: execId,
          assigned_sales_exec_name: execName,
        }),
      });
    } catch {
      try {
        const validExecId = execId && execId.includes('-') ? execId : null;
        await supabase.from('leads').update({ assigned_sales_exec_id: validExecId }).eq('id', leadId);
      } catch {}
      return { id: leadId, assigned_sales_exec_id: execId };
    }
  },

  async updateLead(leadId: string, updates: any) {
    const payload: Record<string, any> = {};
    if (updates.name !== undefined) payload.name = updates.name;
    if (updates.phone !== undefined) payload.phone = updates.phone;
    if (updates.email !== undefined) payload.email = updates.email;

    const validProjId = toValidUUID(updates.projectId || updates.project_id);
    if (validProjId) payload.projectId = validProjId;

    if (updates.budget !== undefined || updates.budget_range_str !== undefined) {
      payload.budget = updates.budget ?? updates.budget_range_str;
    }
    if (updates.preferredConfig !== undefined || updates.preferred_config !== undefined) {
      payload.preferredConfig = updates.preferredConfig ?? updates.preferred_config;
    }
    if (updates.leadScore !== undefined || updates.lead_score !== undefined) {
      payload.leadScore = updates.leadScore ?? updates.lead_score;
    }
    if (updates.source !== undefined) payload.source = updates.source;
    if (updates.status !== undefined) payload.status = updates.status;
    if (updates.scoreReason !== undefined || updates.score_reason !== undefined) {
      payload.scoreReason = updates.scoreReason ?? updates.score_reason;
    }
    if (updates.conversationSummary !== undefined || updates.conversation_summary !== undefined) {
      payload.conversationSummary = updates.conversationSummary ?? updates.conversation_summary;
    }
    if (updates.assignedSalesExecId !== undefined || updates.assigned_sales_exec_id !== undefined) {
      payload.assignedSalesExecId = updates.assignedSalesExecId ?? updates.assigned_sales_exec_id;
    }
    if (updates.assignedSalesExecName !== undefined || updates.assigned_sales_exec_name !== undefined) {
      payload.assignedSalesExecName = updates.assignedSalesExecName ?? updates.assigned_sales_exec_name;
    }
    if (updates.visitDate !== undefined || updates.visit_date !== undefined) {
      payload.visitDate = updates.visitDate ?? updates.visit_date;
    }

    try {
      const updated = await authenticatedFetch(`/leads/${leadId}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      if (updated) return updated;
    } catch (apiErr) {
      console.warn('[apiService] FastAPI updateLead notice, falling back to direct Supabase:', apiErr);
    }

    if (leadId && !leadId.startsWith('lead-')) {
      const dbPayload: any = {};
      if (payload.name !== undefined) dbPayload.name = payload.name;
      if (payload.phone !== undefined) dbPayload.phone = payload.phone;
      if (payload.email !== undefined) dbPayload.email = payload.email;
      if (payload.projectId) dbPayload.project_id = payload.projectId;
      if (payload.budget !== undefined) dbPayload.budget_range_str = payload.budget;
      if (payload.preferredConfig !== undefined) dbPayload.preferred_config = payload.preferredConfig;
      if (payload.leadScore !== undefined) dbPayload.lead_score = payload.leadScore;
      if (payload.source !== undefined) dbPayload.source = payload.source;
      if (payload.status !== undefined) dbPayload.status = payload.status;
      if (payload.conversationSummary !== undefined) dbPayload.conversation_summary = payload.conversationSummary;
      const validExecId = toValidUUID(payload.assignedSalesExecId);
      if (validExecId) dbPayload.assigned_sales_exec_id = validExecId;
      else if (payload.assignedSalesExecId === '') dbPayload.assigned_sales_exec_id = null;
      if (payload.visitDate !== undefined) dbPayload.visit_date = payload.visitDate || null;

      const { data } = await supabase.from('leads').update(dbPayload).eq('id', leadId).select().maybeSingle();
      if (data) return data;
    }

    return { id: leadId, ...payload };
  },

  async deleteLead(leadId: string) {
    if (!leadId || leadId.startsWith('lead-')) return true;
    try {
      return await authenticatedFetch(`/leads/${leadId}`, {
        method: 'DELETE',
      });
    } catch {
      await supabase.from('leads').delete().eq('id', leadId);
      return true;
    }
  },

  // --- SITE VISITS ---
  async getSiteVisitBookings(tenantId?: string) {
    const validId = toValidUUID(tenantId);
    try {
      return await authenticatedFetch(`/site-visits?tenant_id=${validId}`);
    } catch {
      const { data } = await supabase.from('site_visit_bookings').select('*').eq('tenant_id', validId).order('created_at', { ascending: false });
      return data;
    }
  },

  async getSiteVisits(tenantId?: string) {
    return this.getSiteVisitBookings(tenantId);
  },

  async createSiteVisit(bookingData: any) {
    try {
      return await authenticatedFetch('/site-visits', {
        method: 'POST',
        body: JSON.stringify(bookingData)
      });
    } catch {
      const validTenantId = toValidUUID(bookingData.tenant_id || bookingData.tenantId);
      const validProjectId = toValidUUID(bookingData.project_id || bookingData.projectId);
      const validLeadId = toValidUUID(bookingData.lead_id || bookingData.leadId);
      const dbPayload: any = {
        id: crypto.randomUUID(),
        tenant_id: validTenantId || undefined,
        project_id: validProjectId || undefined,
        buyer_name: bookingData.buyer_name || bookingData.buyerName || 'Valued Buyer',
        buyer_phone: bookingData.buyer_phone || bookingData.buyerPhone || '+91 98765 43210',
        buyer_email: bookingData.buyer_email || bookingData.buyerEmail || 'buyer@example.com',
        visit_date: bookingData.visit_date || bookingData.visitDate || '2026-08-05',
        visit_time: bookingData.visit_time || bookingData.visitTime || '03:00 PM',
        visitors_count: Number(bookingData.visitors_count || bookingData.visitorsCount || 2),
        preferred_config: bookingData.preferred_config || bookingData.preferredConfig || '3 BHK',
        status: bookingData.status || 'Confirmed',
        booking_type: bookingData.booking_type || bookingData.bookingType || 'Manual',
        notes: bookingData.notes || 'Scheduled site visit'
      };
      if (validLeadId) dbPayload.lead_id = validLeadId;
      const { data } = await supabase.from('site_visit_bookings').upsert([dbPayload]).select().maybeSingle();
      return data || dbPayload;
    }
  },

  async updateSiteVisit(bookingId: string, updates: any) {
    try {
      return await authenticatedFetch(`/site-visits/${bookingId}`, {
        method: 'PUT',
        body: JSON.stringify(updates)
      });
    } catch (apiErr) {
      const validExecId = (updates.assignedSalesExecId || updates.assigned_sales_exec_id) ? toValidUUID(updates.assignedSalesExecId || updates.assigned_sales_exec_id) : undefined;
      const dbPayload: any = {};
      if (updates.visitDate || updates.visit_date) dbPayload.visit_date = updates.visitDate || updates.visit_date;
      if (updates.visitTime || updates.visit_time) dbPayload.visit_time = updates.visitTime || updates.visit_time;
      if (updates.visitorsCount !== undefined || updates.visitors_count !== undefined) dbPayload.visitors_count = Number(updates.visitorsCount ?? updates.visitors_count);
      if (updates.preferredConfig || updates.preferred_config) dbPayload.preferred_config = updates.preferredConfig || updates.preferred_config;
      if (updates.notes !== undefined) dbPayload.notes = updates.notes;
      if (updates.status !== undefined) dbPayload.status = updates.status;
      if (validExecId) dbPayload.assigned_sales_exec_id = validExecId;

      const { data, error } = await supabase.from('site_visit_bookings').update(dbPayload).eq('id', bookingId).select().maybeSingle();
      if (error) throw apiErr;
      return data || { id: bookingId, ...dbPayload };
    }
  },

  async assignSalesExecToBooking(bookingId: string, execName: string, execId?: string) {
    try {
      return await authenticatedFetch(`/site-visits/${bookingId}/assign-exec`, {
        method: 'PATCH',
        body: JSON.stringify({ exec_id: execId, exec_name: execName })
      });
    } catch (apiErr) {
      const validExecId = execId ? toValidUUID(execId) : undefined;
      if (!validExecId) throw apiErr;
      const { data, error } = await supabase.from('site_visit_bookings').update({ assigned_sales_exec_id: validExecId }).eq('id', bookingId).select().maybeSingle();
      if (error) throw apiErr;
      return data || { id: bookingId, assigned_sales_exec_id: validExecId };
    }
  },

  async rescheduleSiteVisit(bookingId: string, newDate: string, newTime: string) {
    try {
      return await authenticatedFetch(`/site-visits/${bookingId}/reschedule`, {
        method: 'PATCH',
        body: JSON.stringify({ new_date: newDate, new_time: newTime })
      });
    } catch (apiErr) {
      const { data, error } = await supabase.from('site_visit_bookings').update({ visit_date: newDate, visit_time: newTime, status: 'Rescheduled' }).eq('id', bookingId).select().maybeSingle();
      if (error) throw apiErr;
      return data || { id: bookingId, visit_date: newDate, visit_time: newTime, status: 'Rescheduled' };
    }
  },

  async cancelSiteVisit(bookingId: string, reason: string = 'Cancelled by User') {
    try {
      return await authenticatedFetch(`/site-visits/${bookingId}/cancel`, {
        method: 'PATCH',
        body: JSON.stringify({ reason })
      });
    } catch (apiErr) {
      const { data, error } = await supabase.from('site_visit_bookings').update({ status: 'Cancelled' }).eq('id', bookingId).select().maybeSingle();
      if (error) throw apiErr;
      return data || { id: bookingId, status: 'Cancelled' };
    }
  },

  async deleteSiteVisit(bookingId: string) {
    if (!bookingId || bookingId.startsWith('bk-')) return true;
    try {
      return await authenticatedFetch(`/site-visits/${bookingId}`, {
        method: 'DELETE',
      });
    } catch {
      await supabase.from('site_visit_bookings').delete().eq('id', bookingId);
      return true;
    }
  },

  async getSiteVisitAvailability(tenantId?: string, visitDate?: string) {
    const validId = toValidUUID(tenantId);
    const params = new URLSearchParams();
    if (validId) params.set('tenant_id', validId);
    if (visitDate) params.set('date', visitDate);
    try {
      return await authenticatedFetch(`/site-visits/availability?${params.toString()}`);
    } catch {
      return { tenant_id: validId, holidays: {}, blocked_slots: {} };
    }
  },

  async setSiteVisitAvailability(payload: {
    tenantId?: string;
    execId: string;
    date: string;
    time: string;
    blocked: boolean;
    reason?: string;
  }) {
    const validId = toValidUUID(payload.tenantId);
    try {
      return await authenticatedFetch('/site-visits/availability', {
        method: 'POST',
        body: JSON.stringify({
          tenant_id: validId,
          exec_id: payload.execId || 'ALL_TEAM',
          date: payload.date,
          time: payload.time || 'ALL',
          blocked: payload.blocked,
          reason: payload.reason || '',
        }),
      });
    } catch {
      return null;
    }
  },

  // --- SALES TEAM EXECUTIVES ---
  async getSalesExecutives(tenantId?: string) {
    const validTenantId = toValidUUID(tenantId);
    try {
      return await authenticatedFetch(`/team?tenant_id=${validTenantId}`);
    } catch {
      const { data } = await supabase.from('tenant_sales_executives').select('*').order('created_at', { ascending: false });
      return data || [];
    }
  },

  async createSalesExecutive(execData: any) {
    try {
      return await authenticatedFetch('/team', {
        method: 'POST',
        body: JSON.stringify(execData)
      });
    } catch {
      const validTenantId = toValidUUID(execData.tenantId);
      const execPayload = {
        id: crypto.randomUUID(),
        tenant_id: validTenantId,
        name: execData.name,
        role: execData.role || 'Senior Executive',
        avatar_url: execData.avatar || execData.avatar_url || '',
        deals_closed: Number(execData.dealsClosed) || 0,
        sales_revenue_cr: Number(execData.salesRevenueCr) || 0,
        conversion_rate: execData.conversionRate || '0%',
        avg_response_time: execData.avgResponseTime || '-',
        badge: execData.badge || ''
      };
      const { data } = await supabase.from('tenant_sales_executives').upsert([execPayload]).select().maybeSingle();
      return data || execPayload;
    }
  },

  async updateSalesExecutive(execId: string, execData: any) {
    const payload: Record<string, any> = {};
    if (execData.name !== undefined) payload.name = execData.name;
    if (execData.email !== undefined) payload.email = execData.email;
    if (execData.phone !== undefined) payload.phone = execData.phone;
    if (execData.role !== undefined) payload.role = execData.role;
    if (execData.systemRole !== undefined || execData.system_role !== undefined) {
      payload.systemRole = execData.systemRole ?? execData.system_role;
    }
    if (execData.status !== undefined) payload.status = execData.status;
    if (execData.avatar !== undefined || execData.avatar_url !== undefined) {
      payload.avatar = execData.avatar ?? execData.avatar_url;
    }
    if (execData.badge !== undefined) payload.badge = execData.badge;
    if (execData.dealsClosed !== undefined || execData.deals_closed !== undefined) {
      payload.dealsClosed = Number(execData.dealsClosed ?? execData.deals_closed ?? 0);
    }
    if (execData.salesRevenue !== undefined || execData.salesRevenueCr !== undefined || execData.sales_revenue_cr !== undefined) {
      const rawRev = execData.salesRevenueCr ?? execData.sales_revenue_cr ?? parseFloat(String(execData.salesRevenue || '0').replace(/[^0-9.]/g, '') || '0');
      payload.salesRevenueCr = Number(rawRev) || 0;
    }
    if (execData.conversionRate !== undefined || execData.conversion_rate !== undefined) {
      payload.conversionRate = execData.conversionRate ?? execData.conversion_rate;
    }
    if (execData.avgResponseTime !== undefined || execData.avg_response_time !== undefined) {
      payload.avgResponseTime = execData.avgResponseTime ?? execData.avg_response_time;
    }

    try {
      return await authenticatedFetch(`/team/${execId}`, {
        method: 'PUT',
        body: JSON.stringify(payload)
      });
    } catch {
      const { data } = await supabase.from('tenant_sales_executives').update({
        name: execData.name,
        role: execData.role,
        avatar_url: execData.avatar
      }).eq('id', execId).select().maybeSingle();
      return data;
    }
  },

  async deleteSalesExecutive(execId: string) {
    try {
      return await authenticatedFetch(`/team/${execId}`, {
        method: 'DELETE'
      });
    } catch {
      await supabase.from('tenant_sales_executives').delete().eq('id', execId);
      return true;
    }
  },

  // --- WIDGET CONFIGURATION ---
  async getWidgetConfig(tenantId?: string) {
    const validTenantId = toValidUUID(tenantId);
    try {
      const res = await authenticatedFetch(`/widget/?tenant_id=${validTenantId}`);
      if (res && res.themeColor) return res;
      if (res && res.config) return res.config;
      return res;
    } catch {
      try {
        const { data } = await supabase.from('widget_configs').select('*').eq('tenant_id', validTenantId).maybeSingle();
        if (data) {
          return {
            themeColor: data.theme_color || 'brand',
            position: data.position || 'bottom-right',
            agentName: data.agent_name || 'PropOS',
            greetingText: data.greeting_text || 'Hello! Looking for your dream property?',
            primaryHex: data.primary_hex || '#2563EB',
            enabledFeatures: data.enabled_features || { chat: true, voice: true, recommend: true, compare: true, booking: true }
          };
        }
      } catch (err) {}

      return {
        themeColor: "brand",
        position: "bottom-right",
        agentName: "PropOS",
        greetingText: "Hello! Looking for your dream property?",
        primaryHex: "#2563EB",
        enabledFeatures: { chat: true, voice: true, recommend: true, compare: true, booking: true }
      };
    }
  },

  async updateWidgetConfig(configData: any, tenantId?: string) {
    const validTenantId = toValidUUID(tenantId);
    const res = await authenticatedFetch(`/widget/?tenant_id=${validTenantId}`, {
      method: 'PUT',
      body: JSON.stringify(configData)
    });
    if (res && res.config) return res.config;
    return res || configData;
  },

  // --- AI ASSISTANT CHAT ENGINE (STM + HUMAN-IN-THE-LOOP) ---
  async sendChatMessage(message: string, history: any[] = [], projectId?: string, sessionId?: string, tenantId?: string) {
    try {
      const activeTenant = toValidUUID(tenantId) || await getActiveTenantUUID();
      return await authenticatedFetch('/ai/chat', {
        method: 'POST',
        body: JSON.stringify({
          message,
          conversation_history: history,
          project_id: projectId,
          session_id: sessionId,
          tenant_id: activeTenant || undefined,
        })
      });
    } catch {
      return {
        reply: `Thank you for your inquiry about ${message}. Our AI sales team is processing your request.`,
        suggested_actions: ["Book Site Visit", "View Floor Plans", "Calculate EMI"]
      };
    }
  },

  async getChatSession(sessionId: string, tenantId?: string) {
    const validTenantId = toValidUUID(tenantId) || await getActiveTenantUUID();
    const qs = validTenantId ? `?tenant_id=${encodeURIComponent(validTenantId)}` : '';
    return await authenticatedFetch(`/ai/chat/session/${encodeURIComponent(sessionId)}${qs}`, {
      method: 'GET',
    });
  },

  async clearChatSession(sessionId: string) {
    return await authenticatedFetch(`/ai/chat/session/${encodeURIComponent(sessionId)}`, {
      method: 'DELETE',
    }).catch(() => null);
  },

  async escalateChatToHuman(params: {
    sessionId: string;
    tenantId?: string;
    reason?: string;
    buyerName?: string;
    buyerPhone?: string;
  }) {
    const validTenantId = toValidUUID(params.tenantId) || await getActiveTenantUUID();
    return await authenticatedFetch('/ai/chat/hitl/escalate', {
      method: 'POST',
      body: JSON.stringify({
        session_id: params.sessionId,
        tenant_id: validTenantId || undefined,
        reason: params.reason || 'buyer_requested_human',
        buyer_name: params.buyerName,
        buyer_phone: params.buyerPhone,
      }),
    });
  },

  async listHitlSessions(tenantId?: string) {
    const validTenantId = toValidUUID(tenantId) || await getActiveTenantUUID();
    const qs = validTenantId ? `?tenant_id=${encodeURIComponent(validTenantId)}` : '';
    return await authenticatedFetch(`/ai/chat/hitl/sessions${qs}`, {
      method: 'GET',
    });
  },

  async sendHitlReply(params: {
    sessionId: string;
    message: string;
    tenantId?: string;
    agentName?: string;
    agentRole?: string;
  }) {
    const validTenantId = toValidUUID(params.tenantId) || await getActiveTenantUUID();
    return await authenticatedFetch(`/ai/chat/hitl/${encodeURIComponent(params.sessionId)}/reply`, {
      method: 'POST',
      body: JSON.stringify({
        message: params.message,
        tenant_id: validTenantId || undefined,
        agent_name: params.agentName || 'Sales Executive',
        agent_role: params.agentRole || 'Senior Sales Executive',
      }),
    });
  },

  async resolveHitlSession(sessionId: string, tenantId?: string, agentName?: string) {
    const validTenantId = toValidUUID(tenantId) || await getActiveTenantUUID();
    return await authenticatedFetch(`/ai/chat/hitl/${encodeURIComponent(sessionId)}/resolve`, {
      method: 'POST',
      body: JSON.stringify({
        tenant_id: validTenantId || undefined,
        agent_name: agentName || 'Sales Executive',
      }),
    });
  },

  async synthesizeSpeech(text: string, voice?: string) {
    try {
      const response = await fetch(`${API_BASE_URL}/ai/tts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, voice })
      });
      if (response.ok) {
        return await response.json();
      }
    } catch (e) {
      console.warn('Backend synthesizeSpeech error:', e);
    }
    return null;
  },

  async sendSpeechToSpeech(audioBlob: Blob) {
    try {
      const formData = new FormData();
      formData.append('file', audioBlob, 'buyer_voice.webm');
      const response = await fetch(`${API_BASE_URL}/ai/speech-to-speech`, {
        method: 'POST',
        body: formData
      });
      if (response.ok) {
        return await response.json();
      }
    } catch (e) {
      console.warn('Backend sendSpeechToSpeech error:', e);
    }
    return null;
  },

  async sendChatMessageStream(
    message: string, 
    onToken: (token: string) => void,
    onMetadata?: (meta: any) => void,
    sessionId?: string,
    tenantId?: string,
    projectId?: string
  ) {
    const { data: { session } } = await supabase.auth.getSession();
    const token = session?.access_token || (typeof window !== 'undefined' ? localStorage.getItem('propsales_auth_token') : null);
    const activeTenant = tenantId || await getActiveTenantUUID();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const url = `${API_BASE_URL}/ai/chat/stream`;
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          message,
          tenant_id: activeTenant,
          session_id: sessionId,
          project_id: projectId && UUID_REGEX.test(projectId) ? projectId : undefined,
        })
      });

      if (!response.ok || !response.body) {
        throw new Error(`HTTP error ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const dataStr = line.slice(6).trim();
            if (dataStr === '[DONE]') break;
            try {
              const parsed = JSON.parse(dataStr);
              if (parsed.type === 'metadata' && onMetadata) {
                onMetadata(parsed);
              } else if (parsed.type === 'token' && parsed.token) {
                onToken(parsed.token);
              }
            } catch (e) {}
          }
        }
      }
    } catch (err) {
      console.warn('Streaming error, fallback to standard fetch:', err);
      const fallback = await this.sendChatMessage(message, [], undefined, sessionId);
      if (fallback?.reply) {
        onToken(fallback.reply);
      }
    }
  },

  async getTranslations(lang: string = 'en') {
    try {
      const response = await fetch(`${API_BASE_URL}/translations?lang=${encodeURIComponent(lang)}`);
      if (response.ok) {
        const data = await response.json();
        return data?.translations || {};
      }
    } catch (e) {
      console.warn('Backend getTranslations notice:', e);
    }
    return {};
  },

  async detectGeoLocation() {
    try {
      const response = await fetch(`${API_BASE_URL}/translations/detect-geo`);
      if (response.ok) {
        return await response.json();
      }
    } catch (e) {
      console.warn('Backend detectGeoLocation notice:', e);
    }
    try {
      const fallbackRes = await fetch('https://ipapi.co/json/').catch(() => null);
      if (fallbackRes && fallbackRes.ok) {
        const geo = await fallbackRes.json();
        return {
          status: 'success',
          country_code: geo.country_code,
          country_name: geo.country_name,
          detected_lang: geo.country_code?.toLowerCase() || 'en'
        };
      }
    } catch {}
    return null;
  },

  async getWhatsAppConfig(tenantId?: string) {
    const resolvedTenantId = tenantId || (typeof window !== 'undefined' ? localStorage.getItem('propsales_active_tenant_id') || '' : '') || 'tenant_default';
    const validTenantId = toValidUUID(resolvedTenantId);

    // 1. Try FastAPI endpoint
    try {
      const response = await fetch(`${API_BASE_URL}/whatsapp/config/${validTenantId}`);
      if (response.ok) {
        const data = await response.json();
        if (data?.config) {
          try {
            if (typeof window !== 'undefined') {
              const serialized = JSON.stringify(data.config);
              localStorage.setItem(`propsales_whatsapp_config_${validTenantId}`, serialized);
              localStorage.setItem(`propsales_whatsapp_config_${resolvedTenantId}`, serialized);
            }
          } catch {}
          return data.config;
        }
      }
    } catch (e) {
      console.warn('Backend getWhatsAppConfig error:', e);
    }

    // 2. Try Supabase DB 'whatsapp_configs' table for this tenant only
    try {
      const { data } = await supabase
        .from('whatsapp_configs')
        .select('*')
        .eq('tenant_id', validTenantId)
        .maybeSingle();

      if (data) {
        const mapped = {
          tenant_id: validTenantId,
          phone_number: data.phone_number || '',
          business_display_name: data.business_display_name || '',
          welcome_message: data.welcome_message || '',
          prebuilt_messages: data.prebuilt_messages || []
        };
        try {
          if (typeof window !== 'undefined') {
            localStorage.setItem(`propsales_whatsapp_config_${validTenantId}`, JSON.stringify(mapped));
          }
        } catch {}
        return mapped;
      }
    } catch (err) {}

    // 3. Try tenant-scoped LocalStorage fallback
    try {
      const local =
        localStorage.getItem(`propsales_whatsapp_config_${validTenantId}`) ||
        localStorage.getItem(`propsales_whatsapp_config_${resolvedTenantId}`);
      if (local) {
        return JSON.parse(local);
      }
    } catch (err) {}

    return null;
  },

  async saveWhatsAppConfig(config: any) {
    const rawTenantId =
      config.tenant_id ||
      config.tenantId ||
      (typeof window !== 'undefined' ? localStorage.getItem('propsales_active_tenant_id') || '' : '') ||
      'tenant_default';
    const validTenantId = toValidUUID(rawTenantId);
    const normalizedPayload = {
      ...config,
      tenant_id: validTenantId,
      phone_number: (config.phone_number ?? config.phoneNumber ?? '').toString().trim(),
      business_display_name: (config.business_display_name ?? config.businessDisplayName ?? '').toString().trim(),
      welcome_message: (config.welcome_message ?? config.welcomeMessage ?? '').toString(),
    };

    // 1. LocalStorage immediate tenant-scoped persistence
    try {
      const stringified = JSON.stringify(normalizedPayload);
      localStorage.setItem(`propsales_whatsapp_config_${rawTenantId}`, stringified);
      localStorage.setItem(`propsales_whatsapp_config_${validTenantId}`, stringified);
    } catch (err) {}

    // 2. Direct Supabase DB upsert
    try {
      const dbPayload = {
        tenant_id: validTenantId,
        phone_number: normalizedPayload.phone_number,
        business_display_name: normalizedPayload.business_display_name,
        welcome_message: normalizedPayload.welcome_message,
        prebuilt_messages: normalizedPayload.prebuilt_messages || []
      };
      await supabase.from('whatsapp_configs').upsert(dbPayload, { onConflict: 'tenant_id' });
    } catch (err) {
      console.warn('Supabase whatsapp_configs notice:', err);
    }

    // 3. FastAPI backend endpoint call
    let finalResult: any = { status: 'success', config: normalizedPayload };
    try {
      const response = await fetch(`${API_BASE_URL}/whatsapp/config`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(normalizedPayload)
      });
      if (response.ok) {
        const resJson = await response.json();
        if (resJson) finalResult = resJson;
      }
    } catch (e) {
      console.warn('Backend saveWhatsAppConfig error:', e);
    }

    // Broadcast live update so floating widgets & landing links switch to user's number immediately
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('propos:whatsapp-config-updated', {
          detail: { tenantId: validTenantId, config: finalResult?.config || normalizedPayload }
        })
      );
    }

    return finalResult;
  },

  async sendWhatsAppTemplate(recipientPhone: string, templateName: string = 'site_visit_confirmation', tenantId?: string) {
    const resolvedTenantId = tenantId || (typeof window !== 'undefined' ? localStorage.getItem('propsales_active_tenant_id') || '' : '') || 'tenant_default';
    const validTenantId = toValidUUID(resolvedTenantId);
    try {
      const response = await fetch(`${API_BASE_URL}/whatsapp/send-template`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenant_id: validTenantId,
          recipient_phone: recipientPhone,
          template_name: templateName
        })
      });
      if (response.ok) {
        return await response.json();
      }
    } catch (e) {
      console.warn('Backend sendWhatsAppTemplate error:', e);
    }
    return null;
  },

  async getFlats(tenantId?: string, projectId?: string) {
    try {
      let url = `${API_BASE_URL}/flats/`;
      const params = new URLSearchParams();
      if (tenantId) params.append('tenant_id', tenantId);
      if (projectId) params.append('project_id', projectId);
      if (params.toString()) url += `?${params.toString()}`;

      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        return Array.isArray(data) ? data : [];
      }
    } catch (e) {
      console.warn('Backend getFlats error:', e);
    }
    return [];
  },

  async createFlat(flatData: any, tenantId?: string) {
    try {
      const activeTenantId = tenantId || (typeof window !== 'undefined' ? localStorage.getItem('propsales_active_tenant_id') : null) || '4ed8bb2f-5a33-4a22-84ed-feea10232039';
      const flatId = flatData.id || crypto.randomUUID();

      const payload = {
        id: flatId,
        tenant_id: activeTenantId,
        project_id: flatData.projectId || flatData.project_id || 'proj-default',
        unit_number: flatData.unitNumber || flatData.unit_number || 'A-101',
        tower: flatData.tower || 'Tower A',
        floor: flatData.floor || 1,
        config: flatData.config || '3 BHK',
        area_sq_ft: flatData.areaSqFt || flatData.area_sq_ft || 1200,
        price_lakhs: flatData.priceLakhs || flatData.price_lakhs || 100,
        facing: flatData.facing || 'East',
        balconies: flatData.balconies || 2,
        parking_spots: flatData.parkingSpots || flatData.parking_spots || 1,
        view_type: flatData.view || flatData.view_type || 'Garden View',
        status: flatData.status || 'Available',
        floor_plan_url: toStoredCdnPath(flatData.floorPlanUrl || flatData.floor_plan_url || ''),
        images: Array.isArray(flatData.images) ? flatData.images.map((u: string) => toStoredCdnPath(u)).filter(Boolean) : [],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      // 1. Direct Supabase SDK insert/upsert
      const { error: sbErr } = await supabase.from('flats').upsert(payload);
      if (sbErr) console.warn('Supabase SDK createFlat notice:', sbErr.message);

      // 2. FastAPI backend endpoint call
      const response = await fetch(`${API_BASE_URL}/flats/?tenant_id=${activeTenantId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(flatData)
      });
      if (response.ok) {
        return await response.json();
      }
      return payload;
    } catch (e) {
      console.warn('Backend createFlat error:', e);
    }
    return null;
  },

  getBulkFlatsTemplateUrl(format: 'xlsx' | 'csv' = 'xlsx') {
    return `${API_BASE_URL}/flats/bulk-template?format=${format}`;
  },

  getBulkLeadsTemplateUrl(format: 'xlsx' | 'csv' = 'xlsx') {
    return `${API_BASE_URL}/leads/bulk-template?format=${format}`;
  },

  async bulkUploadLeads(file: File, params: { projectId?: string; tenantId?: string }) {
    const MAX_BYTES = 5 * 1024 * 1024;
    if (file.size > MAX_BYTES) {
      const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
      throw new Error(`File "${file.name}" (${sizeMb} MB) exceeds the 5 MB maximum upload limit.`);
    }

    const activeTenantId =
      params.tenantId || localStorage.getItem('propsales_active_tenant_id') || '';

    const formData = new FormData();
    formData.append('file', file);
    if (params.projectId) formData.append('project_id', params.projectId);
    if (activeTenantId) formData.append('tenant_id', activeTenantId);

    const response = await fetch(`${API_BASE_URL}/leads/bulk-upload`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      let detail = `Bulk lead import failed (${response.status})`;
      try {
        const errJson = await response.json();
        detail = errJson?.detail || detail;
      } catch {
        // ignore JSON parse error
      }
      throw new Error(detail);
    }

    return await response.json();
  },

  async bulkUploadFlats(file: File, params: { projectId?: string; tenantId?: string }) {
    const MAX_BYTES = 5 * 1024 * 1024;
    if (file.size > MAX_BYTES) {
      const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
      throw new Error(`File "${file.name}" (${sizeMb} MB) exceeds the 5 MB maximum upload limit.`);
    }

    const activeTenantId =
      params.tenantId || localStorage.getItem('propsales_active_tenant_id') || '';

    const formData = new FormData();
    formData.append('file', file);
    if (params.projectId) formData.append('project_id', params.projectId);
    if (activeTenantId) formData.append('tenant_id', activeTenantId);

    const response = await fetch(`${API_BASE_URL}/flats/bulk-upload`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      let detail = `Bulk upload failed (${response.status})`;
      try {
        const errJson = await response.json();
        detail = errJson?.detail || detail;
      } catch {
        // ignore JSON parse error
      }
      throw new Error(detail);
    }

    return await response.json();
  },

  async updateFlat(flatId: string, flatData: any) {
    const response = await fetch(`${API_BASE_URL}/flats/${flatId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(flatData)
    });
    if (!response.ok) {
      let detail = `Failed to update unit in database (${response.status})`;
      try {
        const errJson = await response.json();
        detail = errJson?.detail || detail;
      } catch {
        // ignore JSON parse error
      }
      throw new Error(detail);
    }
    return await response.json();
  },

  async deleteFlat(flatId: string) {
    try {
      // 1. Direct Supabase SDK Delete
      const { error: sbErr } = await supabase.from('flats').delete().eq('id', flatId);
      if (sbErr) console.warn('Supabase SDK deleteFlat notice:', sbErr.message);

      // 2. FastAPI backend endpoint DELETE call
      const response = await fetch(`${API_BASE_URL}/flats/${flatId}`, {
        method: 'DELETE'
      });
      if (response.ok) {
        return await response.json();
      }
    } catch (e) {
      console.warn('Backend deleteFlat notice:', e);
    }
    return null;
  },

  async getNotifications(tenantId?: string) {
    try {
      const url = tenantId ? `${API_BASE_URL}/notifications/?tenant_id=${tenantId}` : `${API_BASE_URL}/notifications/`;
      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        return Array.isArray(data) ? data : [];
      }
    } catch (e) {
      console.warn('Backend getNotifications error:', e);
    }
    return [];
  },

  async createNotification(notif: { title: string; message: string; type?: string; targetId?: string; linkPath?: string }, tenantId?: string) {
    try {
      const url = tenantId ? `${API_BASE_URL}/notifications/?tenant_id=${tenantId}` : `${API_BASE_URL}/notifications/`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: notif.title,
          message: notif.message,
          type: notif.type || 'system_auth',
          targetId: notif.targetId || '',
          linkPath: notif.linkPath || ''
        })
      });
      if (response.ok) {
        return await response.json();
      }
    } catch (e) {
      console.warn('Backend createNotification error:', e);
    }
    return null;
  },

  async markNotificationRead(notificationId: string) {
    try {
      const response = await fetch(`${API_BASE_URL}/notifications/${notificationId}/read`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ read: true })
      });
      if (response.ok) {
        return await response.json();
      }
    } catch (e) {
      console.warn('Backend markNotificationRead error:', e);
    }
    return null;
  },

  async markAllNotificationsRead(tenantId?: string) {
    try {
      const url = tenantId ? `${API_BASE_URL}/notifications/mark-all-read?tenant_id=${tenantId}` : `${API_BASE_URL}/notifications/mark-all-read`;
      const response = await fetch(url, {
        method: 'PUT'
      });
      if (response.ok) {
        return await response.json();
      }
    } catch (e) {
      console.warn('Backend markAllNotificationsRead error:', e);
    }
    return null;
  },

  // --- DATABASE IMAGE UPLOADS ---
  async uploadImage(input: File | string, category: string = 'general', entityId?: string, tenantId?: string) {
    const validTenantId = toValidUUID(tenantId);
    if (typeof input === 'string') {
      const existingCdn = toStoredCdnPath(input);
      if (existingCdn.startsWith('/api/v1/uploads/cdn/')) {
        return {
          status: 'success',
          id: existingCdn.split('/').pop(),
          image_url: existingCdn,
          cdn_url: existingCdn,
          url: existingCdn,
        };
      }
    }

    try {
      const formData = new FormData();
      if (input instanceof File) {
        formData.append('file', input);
      } else {
        formData.append('data_uri', input);
      }
      formData.append('category', category);
      if (entityId) formData.append('entity_id', entityId);
      if (validTenantId) formData.append('tenant_id', validTenantId);

      const res = await authenticatedFetch('/uploads/image', {
        method: 'POST',
        body: formData
      });
      if (res && res.status === 'success') return res;
    } catch (err) {
      console.warn('FastAPI uploadImage notice:', err);
    }

    // Direct Supabase DB stored_images fallback -> returns /api/v1/uploads/cdn/{id}
    const dataUri = input instanceof File
      ? await new Promise<string>((resolve) => {
          const r = new FileReader();
          r.onload = () => resolve(String(r.result || ''));
          r.readAsDataURL(input);
        })
      : input;
    const imageId = crypto.randomUUID();
    const { error } = await supabase.from('stored_images').insert([{
      id: imageId,
      tenant_id: validTenantId || undefined,
      category,
      entity_id: entityId || '',
      file_name: input instanceof File ? input.name : `image_${imageId.slice(0,8)}.png`,
      mime_type: input instanceof File ? (input.type || 'image/png') : 'image/png',
      image_data: dataUri
    }]);
    if (!error) {
      const cdnPath = `/api/v1/uploads/cdn/${imageId}`;
      return { status: 'success', id: imageId, image_url: cdnPath, cdn_url: cdnPath, url: cdnPath, data_uri: dataUri };
    }
    throw new Error('Failed to upload image to database.');
  },

  async uploadOrgLogo(input: File | string, tenantId?: string) {
    const validTenantId = toValidUUID(tenantId);
    if (typeof input === 'string') {
      const existingCdn = toStoredCdnPath(input);
      if (existingCdn.startsWith('/api/v1/uploads/cdn/')) {
        return { status: 'success', logo_url: existingCdn, cdn_url: existingCdn, image_url: existingCdn };
      }
    }
    try {
      const formData = new FormData();
      if (input instanceof File) {
        formData.append('file', input);
      } else {
        formData.append('data_uri', input);
      }
      if (validTenantId) formData.append('tenant_id', validTenantId);

      const res = await authenticatedFetch('/uploads/organization-logo', {
        method: 'POST',
        body: formData
      });
      if (res && res.logo_url) {
        return res;
      }
    } catch (err) {
      console.warn('FastAPI uploadOrgLogo notice:', err);
    }

    const up = await this.uploadImage(input, 'logo', validTenantId || undefined, validTenantId || undefined);
    const cdnPath = toStoredCdnPath(up.cdn_url || up.image_url);
    if (validTenantId && cdnPath) {
      await supabase.from('tenants').update({ logo_url: cdnPath }).eq('id', validTenantId);
    }
    return { status: 'success', logo_url: cdnPath, cdn_url: cdnPath, image_url: cdnPath };
  },

  async uploadSalesExecPhoto(execId: string, input: File | string, tenantId?: string) {
    const validTenantId = toValidUUID(tenantId);
    if (typeof input === 'string') {
      const existingCdn = toStoredCdnPath(input);
      if (existingCdn.startsWith('/api/v1/uploads/cdn/')) {
        return { status: 'success', avatar_url: existingCdn, cdn_url: existingCdn, image_url: existingCdn };
      }
    }
    try {
      const formData = new FormData();
      if (input instanceof File) {
        formData.append('file', input);
      } else {
        formData.append('data_uri', input);
      }
      if (validTenantId) formData.append('tenant_id', validTenantId);

      const res = await authenticatedFetch(`/uploads/sales-exec-photo/${execId}`, {
        method: 'POST',
        body: formData
      });
      if (res && res.avatar_url) {
        return res;
      }
    } catch (err) {
      console.warn('FastAPI uploadSalesExecPhoto notice:', err);
    }

    const up = await this.uploadImage(input, 'sales_exec', execId, validTenantId || undefined);
    const cdnPath = toStoredCdnPath(up.cdn_url || up.image_url);
    await supabase.from('tenant_sales_executives').update({ avatar_url: cdnPath }).eq('id', execId);
    await supabase.from('users').update({ avatar_url: cdnPath }).eq('id', execId);
    return { status: 'success', avatar_url: cdnPath, cdn_url: cdnPath, image_url: cdnPath };
  },

  async uploadProjectImage(projectId: string, input: File | string, tenantId?: string) {
    const validTenantId = toValidUUID(tenantId);
    if (typeof input === 'string') {
      const existingCdn = toStoredCdnPath(input);
      if (existingCdn.startsWith('/api/v1/uploads/cdn/')) {
        return { status: 'success', image_url: existingCdn, cdn_url: existingCdn };
      }
    }
    try {
      const formData = new FormData();
      if (input instanceof File) {
        formData.append('file', input);
      } else {
        formData.append('data_uri', input);
      }
      if (validTenantId) formData.append('tenant_id', validTenantId);

      const res = await authenticatedFetch(`/uploads/project-image/${projectId}`, {
        method: 'POST',
        body: formData
      });
      if (res && (res.image_url || res.cdn_url)) return res;
    } catch (err) {
      console.warn('FastAPI uploadProjectImage notice:', err);
    }

    const up = await this.uploadImage(input, 'project', projectId, validTenantId || undefined);
    const cdnPath = toStoredCdnPath(up.cdn_url || up.image_url);
    try {
      const { data } = await supabase.from('projects').select('gallery_images').eq('id', projectId).maybeSingle();
      const current = data?.gallery_images || [];
      const updated = Array.isArray(current) ? [...current, cdnPath] : [cdnPath];
      await supabase.from('projects').update({ gallery_images: updated }).eq('id', projectId);
    } catch {}
    return { status: 'success', image_url: cdnPath, cdn_url: cdnPath };
  },

  // --- LEAD -> QUOTE -> BUYER CONVERSION & BUILDER ADMIN ANALYTICS ---
  async getLeadQuotes(tenantId?: string) {
    const validId = toValidUUID(tenantId);
    if (!validId) return { quotes: [], timelineByLead: {} };
    try {
      return await authenticatedFetch(`/leads/quotes?tenant_id=${encodeURIComponent(validId)}`);
    } catch {
      return { quotes: [], timelineByLead: {} };
    }
  },

  async createLeadQuote(
    leadId: string,
    payload: {
      projectId?: string;
      unitId?: string;
      unitNumber?: string;
      config?: string;
      quotedPriceLakhs: number;
      discountLakhs?: number;
      tokenAmountLakhs?: number;
      paymentPlan?: string;
      validUntil?: string;
      notes?: string;
      reserveUnit?: boolean;
      nextStatus?: string;
      createdBy?: string;
    },
    tenantId?: string
  ) {
    const validId = toValidUUID(tenantId);
    const qs = validId ? `?tenant_id=${encodeURIComponent(validId)}` : '';
    return await authenticatedFetch(`/leads/${encodeURIComponent(leadId)}/quote${qs}`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async convertLeadToBuyer(
    leadId: string,
    payload: {
      dealValueLakhs?: number;
      unitId?: string;
      unitNumber?: string;
      tokenAmountLakhs?: number;
      paymentMode?: string;
      closingNotes?: string;
      markUnitSold?: boolean;
      convertedBy?: string;
    }
  ) {
    return await authenticatedFetch(`/leads/${encodeURIComponent(leadId)}/convert-buyer`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getBuilderAdminDashboard(
    tenantId?: string,
    options: { days?: number; projectId?: string | null } = {}
  ) {
    const validId = toValidUUID(tenantId);
    const params = new URLSearchParams();
    if (validId) params.set('tenant_id', validId);
    params.set('days', String(options.days ?? 30));
    if (options.projectId) params.set('project_id', options.projectId);
    const activeRole =
      (typeof window !== 'undefined' ? localStorage.getItem('propsales_active_role') : null) || 'builder_admin';
    let userId = '';
    try {
      const prof = typeof window !== 'undefined' ? localStorage.getItem('propsales_user_profile') : null;
      if (prof) userId = JSON.parse(prof)?.id || '';
    } catch {}
    return await authenticatedFetch(`/analytics/builder-admin-dashboard?${params.toString()}`, {
      headers: {
        'X-Active-Role': activeRole,
        ...(userId ? { 'X-User-Id': userId } : {}),
      },
    });
  },

  async markLeadContacted(
    leadId: string,
    payload: { channel?: string; note?: string; contactedBy?: string }
  ) {
    return await authenticatedFetch(`/leads/${encodeURIComponent(leadId)}/contacted`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async logQuoteShared(
    leadId: string,
    payload: { quoteId?: string; quoteRef?: string; channel?: string; sharedBy?: string }
  ) {
    return await authenticatedFetch(`/leads/${encodeURIComponent(leadId)}/quote-shared`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async setExecDashboardAccess(execId: string, allowed: boolean, tenantId?: string) {
    const validId = toValidUUID(tenantId);
    const qs = validId ? `?tenant_id=${encodeURIComponent(validId)}` : '';
    return await authenticatedFetch(`/team/${encodeURIComponent(execId)}/dashboard-access${qs}`, {
      method: 'PATCH',
      body: JSON.stringify({ allowed }),
    });
  },

  async uploadFlatPhoto(flatId: string, input: File | string, tenantId?: string) {
    const validTenantId = toValidUUID(tenantId);
    const formData = new FormData();
    if (input instanceof File) {
      formData.append('file', input);
    } else {
      formData.append('data_uri', input);
    }
    if (validTenantId) formData.append('tenant_id', validTenantId);
    return await authenticatedFetch(`/uploads/flat-photo/${encodeURIComponent(flatId)}`, {
      method: 'POST',
      body: formData,
    });
  },

  async uploadFlatFloorPlan(flatId: string, input: File | string, tenantId?: string) {
    const validTenantId = toValidUUID(tenantId);
    const formData = new FormData();
    if (input instanceof File) {
      formData.append('file', input);
    } else {
      formData.append('data_uri', input);
    }
    if (validTenantId) formData.append('tenant_id', validTenantId);
    return await authenticatedFetch(`/uploads/flat-floor-plan/${encodeURIComponent(flatId)}`, {
      method: 'POST',
      body: formData,
    });
  },

  async getTrialStatus(tenantId: string, email?: string) {
    const validId = toValidUUID(tenantId);
    if (!validId) return null;
    const qs = email ? `&email=${encodeURIComponent(email)}` : '';
    return await authenticatedFetch(`/auth/trial-status?tenant_id=${encodeURIComponent(validId)}${qs}`);
  },

  async sendTrialReminder(payload: { tenant_id: string; email: string; name?: string; phase?: string; days_remaining?: number }) {
    return await authenticatedFetch('/auth/trial-reminder', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async activateSubscriptionAfterTrial(payload: {
    tenant_id?: string;
    email?: string;
    plan_id: string;
    plan_name: string;
    amount: number;
    currency: string;
    payment_method: string;
  }) {
    return await authenticatedFetch('/auth/trial-activate', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async exportWorkspaceData(tenantId: string) {
    const validId = toValidUUID(tenantId);
    return await authenticatedFetch(`/auth/export-workspace?tenant_id=${encodeURIComponent(validId)}`);
  },

  async getPaymentConfig(countryCode: string = 'IN') {
    return await authenticatedFetch(`/payments/config?country_code=${encodeURIComponent(countryCode)}`);
  },

  async createPaymentOrder(payload: {
    tenant_id?: string;
    plan_id: string;
    plan_name: string;
    billing_cycle: 'monthly' | 'annually';
    country_code: string;
    currency: string;
    payment_method: string;
    base_amount: number;
    tax_amount: number;
    total_amount: number;
    customer_name?: string;
    customer_email?: string;
    customer_phone?: string;
    vpa_handle?: string;
  }) {
    return await authenticatedFetch('/payments/create-order', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async verifyPayment(payload: {
    tenant_id?: string;
    transaction_id?: string;
    invoice_no?: string;
    plan_id: string;
    plan_name: string;
    country_code: string;
    currency: string;
    payment_method: string;
    base_amount: number;
    tax_amount: number;
    total_amount: number;
    customer_name?: string;
    customer_email?: string;
    razorpay_order_id?: string;
    razorpay_payment_id?: string;
    razorpay_signature?: string;
  }) {
    return await authenticatedFetch('/payments/verify', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }
};


