/**
 * Cliente mínimo do Supabase (Auth + REST) para o painel, sem biblioteca externa.
 * A sessão fica no navegador; o banco só libera dados para os e-mails cadastrados como admin.
 */
import { SUPABASE_KEY, SUPABASE_URL } from '../../api/_supabase.mjs';

interface Session {
  access_token: string;
  refresh_token: string;
  expires_at: number; // segundos
  email: string;
}

const STORAGE_KEY = 'ff-admin-session-v1';
let session: Session | null = load();

function load(): Session | null {
  try {
    const s = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Session | null;
    return s && typeof s.access_token === 'string' && typeof s.refresh_token === 'string' ? s : null;
  } catch {
    return null;
  }
}

function save(s: Session | null): void {
  session = s;
  try {
    if (s) localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* sem armazenamento: a sessão vale só nesta aba */
  }
}

export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly code = '') {
    super(message);
  }
}

async function authCall(path: string, body: unknown): Promise<Record<string, any>> {
  const r = await fetch(`${SUPABASE_URL}/auth/v1/${path}`, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = (await r.json().catch(() => ({}))) as Record<string, any>;
  if (!r.ok) throw new ApiError(String(data.msg ?? data.error_description ?? data.message ?? 'Erro de login'), r.status, String(data.error_code ?? data.error ?? ''));
  return data;
}

function fromToken(data: Record<string, any>): Session {
  return {
    access_token: String(data.access_token),
    refresh_token: String(data.refresh_token),
    expires_at: Math.floor(Date.now() / 1000) + Number(data.expires_in ?? 3600),
    email: String(data.user?.email ?? ''),
  };
}

export const auth = {
  get email(): string {
    return session?.email ?? '';
  },
  get loggedIn(): boolean {
    return Boolean(session);
  },
  async signIn(email: string, password: string): Promise<void> {
    save(fromToken(await authCall('token?grant_type=password', { email, password })));
  },
  /** Cria o acesso. O Supabase manda um e-mail de confirmação antes do primeiro login. */
  async signUp(email: string, password: string): Promise<boolean> {
    const data = await authCall('signup', { email, password });
    if (data.access_token) {
      save(fromToken(data));
      return true;
    }
    return false;
  },
  async recover(email: string): Promise<void> {
    await authCall('recover', { email });
  },
  signOut(): void {
    const s = session;
    save(null);
    if (s) void fetch(`${SUPABASE_URL}/auth/v1/logout`, { method: 'POST', headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${s.access_token}` } }).catch(() => {});
  },
  async token(): Promise<string> {
    if (!session) throw new ApiError('Faça login', 401);
    if (session.expires_at - 60 < Date.now() / 1000) {
      try {
        save({ ...fromToken(await authCall('token?grant_type=refresh_token', { refresh_token: session.refresh_token })), email: session.email });
      } catch {
        save(null);
        throw new ApiError('Sessão expirada. Entre de novo.', 401);
      }
    }
    return session!.access_token;
  },
};

async function call<T>(path: string, init: { method?: string; body?: unknown; prefer?: string } = {}): Promise<T> {
  const token = await auth.token();
  const headers: Record<string, string> = { apikey: SUPABASE_KEY, Authorization: `Bearer ${token}` };
  if (init.body !== undefined) headers['Content-Type'] = 'application/json';
  if (init.prefer) headers.Prefer = init.prefer;
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    method: init.method ?? 'GET',
    headers,
    ...(init.body !== undefined ? { body: JSON.stringify(init.body) } : {}),
  });
  if (r.status === 401) {
    auth.signOut();
    throw new ApiError('Sessão expirada. Entre de novo.', 401);
  }
  const text = await r.text();
  const data = text ? (JSON.parse(text) as unknown) : null;
  if (!r.ok) {
    const d = (data ?? {}) as Record<string, string>;
    throw new ApiError(d.message || 'Não foi possível salvar', r.status, d.code ?? '');
  }
  return data as T;
}

export const db = {
  select: <T>(table: string, query = ''): Promise<T[]> => call<T[]>(`${table}?${query}`),
  insert: <T>(table: string, rows: unknown): Promise<T[]> => call<T[]>(table, { method: 'POST', body: rows, prefer: 'return=representation' }),
  update: <T>(table: string, filter: string, patch: unknown): Promise<T[]> =>
    call<T[]>(`${table}?${filter}`, { method: 'PATCH', body: patch, prefer: 'return=representation' }),
  rpc: <T>(fn: string, args: Record<string, unknown>): Promise<T> => call<T>(`rpc/${fn}`, { method: 'POST', body: args }),
};

/** Puxa os pagamentos do Mercado Pago para o banco (servidor do site, com o login atual). */
export async function syncMercadoPago(): Promise<{ lidos: number; pedidos: number; ignorados: number; erros: number }> {
  const token = await auth.token();
  const r = await fetch('/api/admin-sync', { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
  const data = (await r.json().catch(() => ({}))) as Record<string, any>;
  if (!r.ok) throw new ApiError(String(data.error ?? 'Falha ao sincronizar'), r.status);
  return data as { lidos: number; pedidos: number; ignorados: number; erros: number };
}
