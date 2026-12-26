import { ENV } from './env';
import type { UserRole } from '../types';

export const WORKSPACE_SLUGS = [
  'dashboard',
  'admin-metrics',
  'conversion',
  'projects',
  'project-editor',
  'documents',
  'inventory',
  'leads',
  'bookings',
  'demand-intelligence',
  'whatsapp',
  'team',
  'subscription',
  'widget-settings',
  'settings',
  'super-admin',
  'sales-portal',
  'buyer',
  'checkout',
] as const;

export type WorkspaceSlug = (typeof WORKSPACE_SLUGS)[number];

const TAB_TO_SLUG: Record<string, WorkspaceSlug> = {
  b_dashboard: 'dashboard',
  b_admin_metrics: 'admin-metrics',
  b_conversion: 'conversion',
  b_projects: 'projects',
  b_project_editor: 'project-editor',
  b_documents: 'documents',
  b_inventory: 'inventory',
  b_leads: 'leads',
  b_bookings: 'bookings',
  b_analytics: 'demand-intelligence',
  b_growth: 'demand-intelligence',
  b_whatsapp: 'whatsapp',
  b_team: 'team',
  b_subscription: 'subscription',
  b_widget_settings: 'widget-settings',
  b_settings: 'settings',
  super_admin_portal: 'super-admin',
  super_admin_dashboard: 'super-admin',
};

const SLUG_TO_TAB: Record<string, string> = {
  dashboard: 'b_dashboard',
  'admin-metrics': 'b_admin_metrics',
  conversion: 'b_conversion',
  projects: 'b_projects',
  'project-editor': 'b_project_editor',
  documents: 'b_documents',
  inventory: 'b_inventory',
  leads: 'b_leads',
  bookings: 'b_bookings',
  'demand-intelligence': 'b_analytics',
  whatsapp: 'b_whatsapp',
  team: 'b_team',
  subscription: 'b_subscription',
  'widget-settings': 'b_widget_settings',
  settings: 'b_settings',
  'super-admin': 'super_admin_portal',
};

export function extractAppSlug(pathname: string): string {
  let clean = (pathname || '/').split('?')[0].split('#')[0];
  if (ENV.BASE_PATH && clean.startsWith(ENV.BASE_PATH)) {
    clean = clean.slice(ENV.BASE_PATH.length) || '/';
  }
  return clean.replace(/^\/+|\/+$/g, '').toLowerCase();
}

export function tabFromPathname(pathname: string): string | null {
  const slug = extractAppSlug(pathname);
  return SLUG_TO_TAB[slug] || null;
}

export function resolveWorkspaceSlug(params: {
  showSaaSLanding: boolean;
  isAuthenticated: boolean;
  activeRole: UserRole;
  activeTab: string;
  isPaymentModalOpen: boolean;
}): WorkspaceSlug | '' {
  const { showSaaSLanding, isAuthenticated, activeRole, activeTab, isPaymentModalOpen } = params;

  if (isPaymentModalOpen) return 'checkout';
  if (activeTab === 'super_admin_portal') return 'super-admin';

  if (!isAuthenticated && (showSaaSLanding || activeRole !== 'buyer')) {
    return '';
  }
  if (showSaaSLanding) {
    return '';
  }
  if (activeRole === 'buyer') return 'buyer';
  if (activeRole === 'sales_exec') return 'sales-portal';
  if (activeRole === 'super_admin') return 'super-admin';

  return TAB_TO_SLUG[activeTab] || 'dashboard';
}

export function buildWorkspaceUrl(slug: WorkspaceSlug | ''): string {
  const base = ENV.BASE_PATH || '';
  if (!slug) {
    return base ? `${base}/` : '/';
  }
  return `${base}/${slug}`;
}
