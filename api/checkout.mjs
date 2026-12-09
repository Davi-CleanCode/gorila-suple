// @ts-check
/**
 * POST /api/checkout
 * Recebe o carrinho e os dados de entrega, recalcula tudo com os preços do servidor
 * e cria uma preferência no Mercado Pago (Checkout Pro). Devolve o link de pagamento.
 *
 * Variáveis de ambiente (Vercel → Settings → Environment Variables):
 *   MP_ACCESS_TOKEN  Access Token do Mercado Pago (credencial de teste ou de produção; contas novas usam APP_USR- nas duas)
 *   SITE_URL         Endereço público do site, ex.: https://gorila-suple.vercel.app
 *   ORIGEM_CEP       CEP de onde o motoboy sai (frete por distância)
 *   ORIGEM_COORDS    opcional: "lat,lng" do ponto de saída, se a API de CEP não tiver coordenadas
 *   META_CAPI_TOKEN  opcional: token da API de Conversões da Meta (usado em api/mp-webhook.mjs)
 *
 * O navegador nunca define preço, frete ou total: só envia ids e quantidades.
 */
import { randomUUID } from 'node:crypto';
import { CATALOG, isAvailable, sanitizeLines, subtotalOf, normalizeCep } from './_catalog.mjs';
import { rateLimited } from './_guard.mjs';
import { loadLiveCatalog } from './_live-catalog.mjs';
import { SUPABASE_KEY, SUPABASE_URL } from './_supabase.mjs';
import { quoteShipping } from './_shipping.mjs';

const MP_PREFERENCES_URL = 'https://api.mercadopago.com/checkout/preferences';
const MAX_BODY_BYTES = 8 * 1024;
const ALLOWED_PAYMENT_HOSTS = ['www.mercadopago.com.br', 'mercadopago.com.br', 'sandbox.mercadopago.com.br'];

/** @param {unknown} value @param {number} max */
function text(value, max) {
  if (typeof value !== 'string') return '';
  // remove caracteres de controle e espaços extras
  return value.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

/** @param {unknown} raw */
function parseCustomer(raw) {
  const c = /** @type {Record<string, unknown>} */ (raw && typeof raw === 'object' ? raw : {});
  const name = text(c.name, 80);
  const email = text(c.email, 120).toLowerCase();
  const phone = String(c.phone ?? '').replace(/\D/g, '').slice(0, 13);
  const cep = normalizeCep(String(c.cep ?? ''));
  const street = text(c.street, 120);
  const number = text(c.number, 12);
  const complement = text(c.complement, 60);
  const district = text(c.district, 60);

  /** @type {string[]} */
  const errors = [];
  if (name.split(' ').length < 2) errors.push('name');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) errors.push('email');
  if (phone.length < 10 || phone.length > 11) errors.push('phone');
  if (!cep) errors.push('cep');
  if (street.length < 3) errors.push('street');
  if (!number) errors.push('number');
  if (district.length < 2) errors.push('district');
  return { errors, data: { name, email, phone, cep: cep ?? '', street, number, complement, district } };
}

/**
 * Dados de medição de anúncios. Só são guardados se o cliente aceitou os cookies de anúncio.
 * @param {unknown} raw
 * @param {import('node:http').IncomingMessage} req
 */
function parseTracking(raw, req) {
  const t = /** @type {Record<string, unknown>} */ (raw && typeof raw === 'object' ? raw : {});
  if (t.consent !== true) return { ads_consent: false };
  const cookie = (/** @type {unknown} */ v) => (typeof v === 'string' && /^fb\.\d\.\d{10,16}\.[\w-]{1,500}$/.test(v) ? v : '');
  const forwarded = String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim();
  return {
    ads_consent: true,
    fbp: cookie(t.fbp),
    fbc: cookie(t.fbc),
    client_ip: /^[\d.:a-fA-F]{3,45}$/.test(forwarded) ? forwarded : '',
    client_ua: text(req.headers['user-agent'], 300),
  };
}

/**
 * Conta do cliente (login Google): confere o token no Supabase e devolve o id, ou ''.
 * @param {unknown} token
 */
async function accountId(token) {
  if (typeof token !== 'string' || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token) || token.length > 4000) return '';
  try {
    const r = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(3000),
    });
    if (!r.ok) return '';
    const user = /** @type {{ id?: unknown }} */ (await r.json());
    return typeof user.id === 'string' ? user.id : '';
  } catch {
    return '';
  }
}

/** @param {import('node:http').IncomingMessage} req */
async function readJson(req) {
  /** @type {Buffer[]} */
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw Object.assign(new Error('too_large'), { status: 413 });
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw Object.assign(new Error('invalid_json'), { status: 400 });
  }
}

/**
 * @param {import('node:http').ServerResponse} res
 * @param {number} status
 * @param {Record<string, unknown>} body
 */
function send(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

/**
 * @param {import('node:http').IncomingMessage} req
 * @param {import('node:http').ServerResponse} res
 */
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return send(res, 405, { error: 'method_not_allowed' });
  }
  if (!String(req.headers['content-type'] ?? '').startsWith('application/json')) {
    return send(res, 415, { error: 'unsupported_media_type' });
  }

  const siteUrl = (process.env.SITE_URL ?? '').replace(/\/+$/, '');
  // Só aceita pedidos vindos do próprio site (o navegador sempre manda Origin num POST)
  const origin = String(req.headers.origin ?? '');
  if (siteUrl && origin !== siteUrl) return send(res, 403, { error: 'forbidden_origin' });
  if (rateLimited(req, 'checkout', 8)) return send(res, 429, { error: 'too_many_requests' });

  const token = process.env.MP_ACCESS_TOKEN;
  if (!token || !siteUrl) return send(res, 503, { error: 'checkout_not_configured' });

  /** @type {Record<string, unknown>} */
  let body;
  try {
    body = await readJson(req);
  } catch (error) {
    return send(res, /** @type {{ status?: number }} */ (error).status ?? 400, { error: 'invalid_request' });
  }

  await loadLiveCatalog(); // preços e disponibilidade do painel
  const lines = sanitizeLines(body.items);
  if (lines.length === 0) return send(res, 400, { error: 'empty_cart' });
  const unavailable = lines.filter((l) => !isAvailable(l.id)).map((l) => l.id);
  if (unavailable.length) return send(res, 409, { error: 'unavailable', items: unavailable });

  const customer = parseCustomer(body.customer);
  if (customer.errors.length) return send(res, 422, { error: 'invalid_customer', fields: customer.errors });

  const subtotal = subtotalOf(lines);
  const shipping = await quoteShipping(customer.data.cep, subtotal);
  if (!shipping) return send(res, 422, { error: 'outside_delivery_area', fields: ['cep'] });

  const orderId = `FF-${Date.now().toString(36).toUpperCase()}-${randomUUID().slice(0, 6).toUpperCase()}`;
  const { name, email, phone, cep, street, number, complement, district } = customer.data;
  const [firstName, ...rest] = name.split(' ');

  const preference = {
    items: lines.map(({ id, qty }) => ({
      id,
      title: CATALOG[id].name,
      description: CATALOG[id].includes ? `Inclui: ${CATALOG[id].includes.join(', ')}` : CATALOG[id].brand,
      category_id: 'others',
      quantity: qty,
      currency_id: 'BRL',
      unit_price: CATALOG[id].price / 100,
    })),
    payer: {
      name: firstName,
      surname: rest.join(' '),
      email,
      phone: { area_code: phone.slice(0, 2), number: phone.slice(2) },
      address: { zip_code: cep, street_name: street, street_number: number },
    },
    shipments: { mode: 'not_specified', cost: shipping.price / 100 },
    back_urls: {
      success: `${siteUrl}/pedido?status=aprovado`,
      pending: `${siteUrl}/pedido?status=pendente`,
      failure: `${siteUrl}/pedido?status=recusado`,
    },
    auto_return: 'approved',
    notification_url: `${siteUrl}/api/mp-webhook`,
    external_reference: orderId,
    statement_descriptor: 'FINALFORM',
    payment_methods: { installments: 12, excluded_payment_types: [{ id: 'ticket' }] },
    metadata: {
      pedido: orderId,
      entrega: `${street}, ${number}${complement ? ` - ${complement}` : ''} - ${district} - CEP ${cep}`,
      regiao: shipping.region,
      frete_calculo: shipping.method,
      whatsapp: phone,
      cliente_nome: name,
      cliente_email: email,
      cidade: shipping.address.city,
      cep,
      itens: lines.map(({ id, qty }) => `${id}:${qty}`).join(','),
      ...parseTracking(body.tracking, req),
      cliente_id: await accountId(body.account_token),
    },
  };

  let mpResponse;
  try {
    mpResponse = await fetch(MP_PREFERENCES_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        'X-Idempotency-Key': orderId,
      },
      body: JSON.stringify(preference),
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    return send(res, 502, { error: 'payment_provider_unreachable' });
  }

  if (!mpResponse.ok) {
    console.error('[checkout] Mercado Pago respondeu', mpResponse.status, await mpResponse.text().catch(() => ''));
    return send(res, 502, { error: 'payment_provider_error' });
  }

  const data = /** @type {{ init_point?: string, sandbox_init_point?: string }} */ (await mpResponse.json());
  const useSandbox = token.startsWith('TEST-');
  const url = useSandbox ? data.sandbox_init_point : data.init_point;
  let host = '';
  try {
    host = new URL(String(url)).hostname;
  } catch {
    /* url inválida */
  }
  if (!ALLOWED_PAYMENT_HOSTS.includes(host)) return send(res, 502, { error: 'payment_provider_error' });

  return send(res, 200, {
    url,
    order: orderId,
    totals: { subtotal, shipping: shipping.price, total: subtotal + shipping.price },
  });
}
