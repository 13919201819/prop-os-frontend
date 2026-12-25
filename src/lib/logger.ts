import { ENV } from './env';

const API_BASE_URL = ENV.API_URL;

export type LogLevel = 'INFO' | 'WARN' | 'ERROR';

export function logStep(step: string, details?: Record<string, any>, level: LogLevel = 'INFO') {
  const prefix = `[PropOS][${level}] ${step}`;
  if (level === 'ERROR') {
    console.error(prefix, details || '');
  } else if (level === 'WARN') {
    console.warn(prefix, details || '');
  } else {
    console.info(prefix, details || '');
  }

  if (typeof window === 'undefined') return;

  try {
    const payload = JSON.stringify({ step, level, details });
    fetch(`${API_BASE_URL}/logs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
      keepalive: true,
    }).catch(() => {});
  } catch {}
}
