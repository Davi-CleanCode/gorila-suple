// @ts-check
/**
 * API de Conversões da Meta (só no servidor).
 * Envia o evento Purchase quando o Mercado Pago confirma o pagamento.
 * Usa o mesmo event_id do Pixel no navegador (o número do pedido) para a Meta não contar em dobro.
 *
 * Variáveis de ambiente:
 *   META_CAPI_TOKEN  Token da API de Conversões (Gerenciador de Eventos → Configurações)
 *   META_PIXEL_ID    opcional; o padrão é o pixel da Final Form
 */
import { createHash } from 'node:crypto';

export const DEFAULT_PIXEL_ID = '4424416794447577';
const GRAPH_VERSION = 'v21.0';

/** @param {string} value */
const sha256 = (value) => createHash('sha256').update(value).digest('hex');

/** @param {string} value */
const plain = (value) =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

/** @param {unknown} value */
const str = (value) => (typeof value === 'string' ? value.trim() : '');

/**
 * @typedef {{ orderId: string, value: number, email?: string, phone?: string, firstName?: string, lastName?: string,
 *             city?: string, zip?: string, fbp?: string, fbc?: string, ip?: string, userAgent?: string,
 *             eventTime?: number | undefined, contents?: { id: string, quantity: number }[], sourceUrl?: string | undefined }} PurchaseInput
 */

/**
 * Monta o corpo do evento. Separado para poder testar sem rede.
 * @param {PurchaseInput} p
 */
export function buildPurchaseEvent(p) {
  /** @type {Record<string, unknown>} */
  const user = { country: [sha256('br')], st: [sha256('sp')], external_id: [sha256(p.orderId)] };
  const email = str(p.email).toLowerCase();
  if (email) user.em = [sha256(email)];
  let phone = str(p.phone).replace(/\D/g, '');
  if (phone.length === 10 || phone.length === 11) phone = `55${phone}`;
  if (phone) user.ph = [sha256(phone)];
  if (p.firstName) user.fn = [sha256(plain(p.firstName))];
  if (p.lastName) user.ln = [sha256(plain(p.lastName))];
  if (p.city) user.ct = [sha256(plain(p.city))];
  const zip = str(p.zip).replace(/\D/g, '');
  if (zip) user.zp = [sha256(zip)];
  if (p.fbp) user.fbp = p.fbp;
  if (p.fbc) user.fbc = p.fbc;
  if (p.ip) user.client_ip_address = p.ip;
  if (p.userAgent) user.client_user_agent = p.userAgent;

  return {
    event_name: 'Purchase',
    event_time: p.eventTime ?? Math.floor(Date.now() / 1000),
    event_id: p.orderId,
    action_source: 'website',
    event_source_url: p.sourceUrl,
    user_data: user,
    custom_data: {
      currency: 'BRL',
      value: Math.round(p.value * 100) / 100,
      order_id: p.orderId,
      content_type: 'product',
      contents: p.contents ?? [],
    },
  };
}

/**
 * @param {PurchaseInput} input
 * @returns {Promise<{ sent: boolean, reason?: string }>}
 */
export async function sendPurchase(input) {
  const token = process.env.META_CAPI_TOKEN;
  const pixel = process.env.META_PIXEL_ID || DEFAULT_PIXEL_ID;
  if (!token) return { sent: false, reason: 'not_configured' };
  try {
    const res = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${pixel}/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: [buildPurchaseEvent(input)], access_token: token }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      console.error('[meta] API de Conversões respondeu', res.status, (await res.text().catch(() => '')).slice(0, 300));
      return { sent: false, reason: 'meta_error' };
    }
    return { sent: true };
  } catch {
    return { sent: false, reason: 'meta_unreachable' };
  }
}
