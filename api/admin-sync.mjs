// @ts-check
/**
 * POST /api/admin-sync
 * Chamado pelo painel com o login do admin (Authorization: Bearer <token do Supabase>).
 * Busca os pagamentos recentes no Mercado Pago e grava cada um no banco pela função sync_payment,
 * que cria o pedido, baixa o estoque e lança a conta a receber.
 * O servidor não tem chave de serviço: grava com o próprio login do admin, e o banco confere se é admin.
 */
import { CATALOG } from './_catalog.mjs';
import { SUPABASE_KEY, SUPABASE_URL } from './_supabase.mjs';
import { rateLimited, sameOrigin } from './_guard.mjs';

const DAYS = 60;
const PAGE = 100;
const MAX_PAGES = 5;

/** @param {import('node:http').ServerResponse} res @param {number} status @param {unknown} body */
function send(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

/** @param {unknown} v */
const str = (v) => (typeof v === 'string' ? v : '');
/** @param {unknown} v */
const toCents = (v) => Math.round((Number(v) || 0) * 100);

/** Data (AAAA-MM-DD) no fuso de São Paulo. @param {string} iso */
function spDate(iso) {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return null;
  return new Date(t - 3 * 3600 * 1000).toISOString().slice(0, 10);
}

/**
 * Converte um pagamento do Mercado Pago no formato da função sync_payment.
 * @param {Record<string, any>} pay
 */
export function toSyncPayload(pay) {
  const meta = /** @type {Record<string, any>} */ (pay.metadata ?? {});
  /** @type {{ product_id: string, name: string, qty: number, unit_price: number }[]} */
  let items = (pay.additional_info?.items ?? []).map((/** @type {any} */ i) => ({
    product_id: str(i.id),
    name: str(i.title) || CATALOG[str(i.id)]?.name || 'Item',
    qty: Math.max(1, parseInt(i.quantity, 10) || 1),
    unit_price: toCents(i.unit_price),
  }));
  if (!items.length && str(meta.itens)) {
    items = str(meta.itens).split(',').map((pair) => {
      const [id, qty] = pair.split(':');
      const item = CATALOG[id ?? ''];
      return { product_id: id ?? '', name: item?.name ?? id ?? 'Item', qty: Math.max(1, Number(qty) || 1), unit_price: item?.price ?? 0 };
    });
  }
  const subtotal = items.reduce((sum, i) => sum + i.qty * i.unit_price, 0);
  const total = toCents(pay.transaction_amount);
  const fee = (pay.fee_details ?? []).reduce((/** @type {number} */ sum, /** @type {any} */ f) => sum + toCents(f.amount), 0);
  const netRaw = pay.transaction_details?.net_received_amount;
  return {
    order_id: str(pay.external_reference),
    payment_id: pay.id,
    mp_status: str(pay.status),
    method: str(pay.payment_type_id) === 'bank_transfer' ? 'pix' : str(pay.payment_type_id) || str(pay.payment_method_id),
    customer_name: str(meta.cliente_nome) || [pay.payer?.first_name, pay.payer?.last_name].filter(Boolean).join(' '),
    customer_email: str(meta.cliente_email) || str(pay.payer?.email),
    customer_phone: str(meta.whatsapp),
    address: str(meta.entrega),
    region: str(meta.regiao),
    items,
    subtotal,
    shipping: Math.max(0, total - subtotal),
    total,
    fee,
    net: netRaw != null ? toCents(netRaw) : total - fee,
    paid_at: str(pay.date_approved) || null,
    release_at: pay.money_release_date ? spDate(str(pay.money_release_date)) : null,
    created_at: str(pay.date_created) || null,
    customer_id: str(meta.cliente_id),
  };
}

/**
 * @param {import('node:http').IncomingMessage} req
 * @param {import('node:http').ServerResponse} res
 */
export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'method_not_allowed' });
  if (!sameOrigin(req)) return send(res, 403, { error: 'forbidden_origin' });
  if (rateLimited(req, 'admin-sync', 6)) return send(res, 429, { error: 'too_many_requests' });
  const auth = String(req.headers.authorization ?? '');
  const jwt = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(jwt)) return send(res, 401, { error: 'login_required' });

  const sb = { apikey: SUPABASE_KEY, Authorization: `Bearer ${jwt}` };
  const who = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: sb, signal: AbortSignal.timeout(8000) }).catch(() => null);
  if (!who || !who.ok) return send(res, 401, { error: 'login_required' });

  const token = process.env.MP_ACCESS_TOKEN;
  if (!token) return send(res, 503, { error: 'mp_not_configured' });

  /** @type {Record<string, any>[]} */
  const payments = [];
  for (let page = 0; page < MAX_PAGES; page++) {
    const qs = new URLSearchParams({
      sort: 'date_created', criteria: 'asc', range: 'date_created',
      begin_date: `NOW-${DAYS}DAYS`, end_date: 'NOW', limit: String(PAGE), offset: String(page * PAGE),
    });
    const r = await fetch(`https://api.mercadopago.com/v1/payments/search?${qs}`, {
      headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(10000),
    }).catch(() => null);
    if (!r || !r.ok) return send(res, 502, { error: 'mp_unreachable' });
    const data = /** @type {{ results?: Record<string, any>[], paging?: { total?: number } }} */ (await r.json());
    payments.push(...(data.results ?? []));
    if ((data.results ?? []).length < PAGE) break;
  }

  const counts = { lidos: payments.length, pedidos: 0, ignorados: 0, erros: 0 };
  for (const pay of payments) {
    if (!/^FF-[A-Z0-9-]{4,40}$/.test(str(pay.external_reference))) { counts.ignorados++; continue; }
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/sync_payment`, {
      method: 'POST',
      headers: { ...sb, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p: toSyncPayload(pay) }),
      signal: AbortSignal.timeout(8000),
    }).catch(() => null);
    if (!r) { counts.erros++; continue; }
    if (r.status === 401 || r.status === 403) return send(res, 403, { error: 'not_admin' });
    if (!r.ok) { counts.erros++; console.error('[admin-sync]', r.status, (await r.text()).slice(0, 200)); continue; }
    const result = await r.json();
    if (result === 'ignorado') counts.ignorados++; else counts.pedidos++;
  }
  return send(res, 200, counts);
}
