// @ts-check
/**
 * POST /api/mp-webhook
 * Notificação do Mercado Pago (configurada em notification_url na criação do pagamento).
 * Não confia no corpo da notificação: busca o pagamento na API do Mercado Pago com o token da loja.
 * Pagamento aprovado + cliente autorizou cookies de anúncio → envia Purchase para a API de Conversões da Meta.
 */
import { createHmac, timingSafeEqual } from 'node:crypto';
import { rateLimited } from './_guard.mjs';
import { sendPurchase } from './_meta.mjs';

/**
 * Confere a assinatura do Mercado Pago (cabeçalho x-signature) quando MP_WEBHOOK_SECRET está configurado.
 * Sem o segredo, a rota segue segura porque nunca confia no corpo: busca o pagamento na API do Mercado Pago.
 * @param {import('node:http').IncomingMessage} req
 * @param {string} dataId
 */
function validSignature(req, dataId) {
  const secret = process.env.MP_WEBHOOK_SECRET;
  if (!secret) return true;
  const header = String(req.headers['x-signature'] ?? '');
  const parts = Object.fromEntries(header.split(',').map((p) => p.trim().split('=').map((v) => v.trim())));
  const ts = parts.ts ?? '';
  const v1 = parts.v1 ?? '';
  if (!ts || !/^[a-f0-9]{64}$/.test(v1)) return false;
  const requestId = String(req.headers['x-request-id'] ?? '');
  const manifest = `id:${dataId.toLowerCase()};${requestId ? `request-id:${requestId};` : ''}ts:${ts};`;
  const expected = createHmac('sha256', secret).update(manifest).digest('hex');
  return timingSafeEqual(Buffer.from(expected), Buffer.from(v1));
}

/** @param {import('node:http').ServerResponse} res @param {number} status @param {unknown} body */
function send(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

/** @param {import('node:http').IncomingMessage} req */
async function readBody(req) {
  /** @type {Buffer[]} */
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 16 * 1024) break;
    chunks.push(chunk);
  }
  try {
    return /** @type {Record<string, any>} */ (JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
  } catch {
    return {};
  }
}

/** @param {unknown} v */
const str = (v) => (typeof v === 'string' ? v : '');

/**
 * @param {import('node:http').IncomingMessage} req
 * @param {import('node:http').ServerResponse} res
 */
export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'method_not_allowed' });
  if (rateLimited(req, 'mp-webhook', 120)) return send(res, 429, { error: 'too_many_requests' });
  const token = process.env.MP_ACCESS_TOKEN;
  if (!token) return send(res, 200, { ok: true, skipped: 'not_configured' });

  const url = new URL(req.url ?? '/', 'http://localhost');
  const body = await readBody(req);
  const type = str(body.type) || url.searchParams.get('type') || url.searchParams.get('topic') || '';
  const id = String(body?.data?.id ?? url.searchParams.get('data.id') ?? url.searchParams.get('id') ?? '');
  if (type !== 'payment' || !/^\d{1,20}$/.test(id)) return send(res, 200, { ok: true, skipped: 'not_payment' });
  if (!validSignature(req, url.searchParams.get('data.id') ?? id)) return send(res, 401, { error: 'invalid_signature' });

  let payment;
  try {
    const r = await fetch(`https://api.mercadopago.com/v1/payments/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) return send(res, 200, { ok: true, skipped: 'payment_not_found' });
    payment = /** @type {Record<string, any>} */ (await r.json());
  } catch {
    return send(res, 500, { error: 'payment_provider_unreachable' }); // o Mercado Pago tenta de novo
  }

  if (payment.status !== 'approved') return send(res, 200, { ok: true, status: str(payment.status) });
  const meta = /** @type {Record<string, unknown>} */ (payment.metadata ?? {});
  if (meta.ads_consent !== true) return send(res, 200, { ok: true, skipped: 'no_ads_consent' });

  const orderId = str(payment.external_reference) || str(meta.pedido);
  const [firstName, ...rest] = str(meta.cliente_nome).split(' ');
  const contents = str(meta.itens)
    .split(',')
    .map((pair) => pair.split(':'))
    .filter(([pid, qty]) => pid && Number(qty) > 0)
    .map(([pid, qty]) => ({ id: pid, quantity: Number(qty) }));
  const approvedAt = Date.parse(str(payment.date_approved));
  const site = (process.env.SITE_URL ?? '').replace(/\/+$/, '');

  const result = await sendPurchase({
    orderId,
    value: Number(payment.transaction_amount) || 0,
    email: str(meta.cliente_email),
    phone: str(meta.whatsapp),
    firstName,
    lastName: rest.join(' '),
    city: str(meta.cidade),
    zip: str(meta.cep),
    fbp: str(meta.fbp),
    fbc: str(meta.fbc),
    ip: str(meta.client_ip),
    userAgent: str(meta.client_ua),
    eventTime: Number.isFinite(approvedAt) ? Math.floor(approvedAt / 1000) : undefined,
    contents,
    sourceUrl: site ? `${site}/pedido` : undefined,
  });
  return send(res, 200, { ok: true, meta: result.sent ? 'sent' : result.reason });
}
