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

/** Reduz a foto (máx. 800 px, WebP) e envia para o armazenamento do Supabase. Devolve o endereço público. */
/** Deixa transparente o fundo branco que encosta nas bordas da foto (comum em foto de loja). */
function removeWhiteBackground(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const data = ctx.getImageData(0, 0, w, h);
  const p = data.data;
  const seen = new Uint8Array(w * h);
  const stack: number[] = [];
  const isWhite = (i: number): boolean => p[i * 4]! > 232 && p[i * 4 + 1]! > 232 && p[i * 4 + 2]! > 232;
  for (let x = 0; x < w; x++) stack.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) stack.push(y * w, y * w + w - 1);
  while (stack.length) {
    const k = stack.pop()!;
    if (seen[k] || !isWhite(k)) continue;
    seen[k] = 1;
    p[k * 4 + 3] = 0;
    const x = k % w;
    if (x > 0) stack.push(k - 1);
    if (x < w - 1) stack.push(k + 1);
    if (k >= w) stack.push(k - w);
    if (k < w * (h - 1)) stack.push(k + w);
  }
  ctx.putImageData(data, 0, 0);
}

export async function uploadProductPhoto(file: File, productId: string, clearWhite = true): Promise<string> {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) throw new ApiError('Use uma foto JPG, PNG ou WebP.', 400);
  if (file.size > 15 * 1024 * 1024) throw new ApiError('Foto muito grande (máximo 15 MB).', 400);
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 800 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  if (clearWhite) removeWhiteBackground(ctx, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.86));
  if (!blob) throw new ApiError('Não foi possível preparar a foto.', 400);
  const name = `${productId}-${Date.now().toString(36)}.webp`;
  const token = await auth.token();
  const r = await fetch(`${SUPABASE_URL}/storage/v1/object/produtos/${name}`, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${token}`, 'Content-Type': 'image/webp', 'x-upsert': 'false', 'cache-control': '31536000' },
    body: blob,
  });
  if (!r.ok) throw new ApiError('Não foi possível enviar a foto.', r.status);
  return `${SUPABASE_URL}/storage/v1/object/public/produtos/${name}`;
}
