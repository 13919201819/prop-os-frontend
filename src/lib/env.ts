/**
 * Centralized Next.js public environment configuration.
 * Uses static process.env.NEXT_PUBLIC_* references so Next.js inlines them into browser bundles cleanly.
 */
const basePathRaw = (process.env.NEXT_PUBLIC_BASE_PATH || '').trim().replace(/\/+$/, '');
const normalizedBasePath = basePathRaw && !basePathRaw.startsWith('/') ? `/${basePathRaw}` : basePathRaw;

export function publicAsset(assetPath: string): string {
  const clean = assetPath.startsWith('/') ? assetPath : `/${assetPath}`;
  return `${normalizedBasePath}${clean}`;
}

export const ENV = {
  BASE_PATH: normalizedBasePath,
  API_URL: (process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000/api/v1').replace(/\/+$/, ''),
  SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
  APP_DOMAIN: process.env.NEXT_PUBLIC_APP_DOMAIN || 'localhost',
  APP_NAME: process.env.NEXT_PUBLIC_APP_NAME || 'PropOS',
  SUPPORT_EMAIL: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'noreply@propos.ai',
  RAZORPAY_KEY_ID: (process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '').trim(),
  UPI_MERCHANT_VPA: (process.env.NEXT_PUBLIC_UPI_MERCHANT_VPA || 'propos@icici').trim(),
  UPI_MERCHANT_NAME: (process.env.NEXT_PUBLIC_UPI_MERCHANT_NAME || 'PropOS Platform').trim(),
} as const;
