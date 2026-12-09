/**
 * Conta do cliente: login com Google pelo Supabase Auth, sessão no navegador e leitura/gravação
 * dos dados de entrega e dos pedidos. O banco só libera a cada pessoa os próprios dados.
 */
import { SUPABASE_KEY, SUPABASE_URL } from '../../api/_supabase.mjs';

export interface AccountSession {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  email: string;
  name: string;
  avatar: string;
  id: string;
}

export interface CustomerProfile {
  name: string;
  phone: string;
  cep: string;
  street: string;
  number: string;
  complement: string;
  district: string;
}

const KEY = 'ff-account-v1';
export const ACCOUNT_EVENT = 'ff:account';

function decodeJwt(token: string): Record<string, unknown> {
  try {
    const part = token.split('.')[1] ?? '';
    const json = atob(part.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(decodeURIComponent(Array.from(json, (c) => `%${c.charCodeAt(0).toString(16).padStart(2, '0')}`).join(''))) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function fromTokens(access: string, refresh: string, expiresIn: number): AccountSession {
  const claims = decodeJwt(access);
  const meta = (claims.user_metadata ?? {}) as Record<string, unknown>;
  return {
    access_token: access,
    refresh_token: refresh,
    expires_at: Math.floor(Date.now() / 1000) + expiresIn,
    email: String(claims.email ?? ''),
    name: String(meta.full_name ?? meta.name ?? ''),
    avatar: /^https:\/\/lh\d\.googleusercontent\.com\//.test(String(meta.avatar_url ?? '')) ? String(meta.avatar_url) : '',
    id: String(claims.sub ?? ''),
  };
}

function read(): AccountSession | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as AccountSession | null;
    return s && typeof s.access_token === 'string' ? s : null;
  } catch {
    return null;
  }
}

function save(s: AccountSession | null): void {
  try {
    if (s) localStorage.setItem(KEY, JSON.stringify(s));
    else localStorage.removeItem(KEY);
  } catch {
    /* sem armazenamento */
  }
  window.dispatchEvent(new CustomEvent(ACCOUNT_EVENT));
}

/** Volta do Google: o Supabase devolve os tokens no fragmento (#access_token=…). */
export function captureLoginRedirect(): boolean {
  if (!location.hash.includes('access_token=')) return false;
  const params = new URLSearchParams(location.hash.slice(1));
  const access = params.get('access_token');
  const refresh = params.get('refresh_token');
  history.replaceState(null, '', location.pathname + location.search);
  if (!access || !refresh) return false;
  save(fromTokens(access, refresh, Number(params.get('expires_in') ?? 3600)));
  return true;
}

export function loginWithGoogle(returnPath = '/conta'): void {
  const redirect = `${location.origin}${returnPath}`;
  location.assign(`${SUPABASE_URL}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(redirect)}`);
}

export function currentAccount(): AccountSession | null {
  return read();
}

export function logout(): void {
  const s = read();
  save(null);
  if (s) void fetch(`${SUPABASE_URL}/auth/v1/logout`, { method: 'POST', headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${s.access_token}` } }).catch(() => {});
}

/** Token válido (renova se estiver para vencer). null se não houver conta. */
export async function accountToken(): Promise<string | null> {
  const s = read();
  if (!s) return null;
  if (s.expires_at - 60 > Date.now() / 1000) return s.access_token;
  try {
    const r = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: s.refresh_token }),
    });
    if (!r.ok) throw new Error('refresh');
    const data = (await r.json()) as { access_token: string; refresh_token: string; expires_in: number };
    const next = fromTokens(data.access_token, data.refresh_token, data.expires_in);
    save(next);
    return next.access_token;
  } catch {
    save(null);
    return null;
  }
}

async function rest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await accountToken();
  if (!token) throw new Error('login');
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...(init.headers ?? {}) },
  });
  if (!r.ok) throw new Error(`rest ${r.status}`);
  const text = await r.text();
  return (text ? JSON.parse(text) : null) as T;
}

export async function loadProfile(): Promise<CustomerProfile | null> {
  const s = read();
  if (!s) return null;
  const rows = await rest<CustomerProfile[]>(`customers?id=eq.${encodeURIComponent(s.id)}&select=name,phone,cep,street,number,complement,district`);
  return rows[0] ?? null;
}

export async function saveProfile(profile: CustomerProfile): Promise<void> {
  const s = read();
  if (!s) throw new Error('login');
  await rest('customers?on_conflict=id', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({ id: s.id, ...profile, updated_at: new Date().toISOString() }),
  });
}

export interface AccountOrder {
  id: string;
  status: string;
  total: number;
  shipping: number;
  created_at: string;
  address: string;
  order_items: { name: string; qty: number; unit_price: number }[];
}

export function loadOrders(): Promise<AccountOrder[]> {
  return rest<AccountOrder[]>('orders?select=id,status,total,shipping,created_at,address,order_items(name,qty,unit_price)&order=created_at.desc&limit=50');
}
