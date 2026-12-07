import { API_URL } from '@/lib/config';
import { getToken } from '@/lib/storage';

export class ApiError extends Error {
  status: number;
  data: any;
  offline: boolean;
  constructor(message: string, status = 0, data: any = null, offline = false) {
    super(message);
    this.status = status;
    this.data = data;
    this.offline = offline;
  }
}

type Listener = (e: 'unauthorized' | 'slow' | 'settled') => void;
const listeners = new Set<Listener>();
export const onApiEvent = (fn: Listener) => {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
};
const emit = (e: Parameters<Listener>[0]) => listeners.forEach((fn) => fn(e));

// The live backend runs on a free server that sleeps when idle – the first request after a break can take
// up to a minute. Requests therefore wait up to 75 s, and after 6 s the app shows "Connecting to Carevaa…".
const TIMEOUT_MS = 75_000;
const SLOW_MS = 6_000;
let pending = 0;

type Options = { method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'; body?: unknown; auth?: boolean; retries?: number };

export async function request<T = any>(path: string, { method = 'GET', body, auth = true, retries = method === 'GET' ? 1 : 0 }: Options = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = auth ? await getToken() : null;
  if (token) headers.Authorization = `Bearer ${token}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  pending += 1;
  const slow = setTimeout(() => emit('slow'), SLOW_MS);
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined, signal: controller.signal });
  } catch (err: any) {
    if (retries > 0) {
      await new Promise((r) => setTimeout(r, 1200));
      return request<T>(path, { method, body, auth, retries: retries - 1 });
    }
    const timedOut = err?.name === 'AbortError';
    throw new ApiError(
      timedOut ? 'The Carevaa server is taking too long to respond. Please try again.' : 'No internet connection, or the Carevaa server cannot be reached. Please check your connection and try again.',
      0,
      null,
      true,
    );
  } finally {
    clearTimeout(timer);
    clearTimeout(slow);
    pending -= 1;
    if (pending === 0) emit('settled');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) emit('unauthorized'); // expired or revoked session
    const message = (data && (data.message || data.error)) || (res.status >= 500 ? 'Something went wrong on our side. Please try again in a moment.' : `Request failed (${res.status})`);
    throw new ApiError(message, res.status, data);
  }
  return data as T;
}

export const qs = (params: Record<string, unknown> = {}) => {
  const p = Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '');
  return p.length ? `?${p.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`).join('&')}` : '';
};
