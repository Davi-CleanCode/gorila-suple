// @ts-check
/**
 * Proteções comuns das rotas /api: limite de pedidos por IP (por instância, melhor esforço)
 * e conferência de origem para rotas chamadas só pelo próprio site.
 */

/** @type {Map<string, number[]>} */
const hits = new Map();

/** @param {import('node:http').IncomingMessage} req */
export function clientIp(req) {
  return String(req.headers['x-real-ip'] ?? req.headers['x-forwarded-for'] ?? '').split(',')[0].trim() || 'desconhecido';
}

/**
 * true se o IP passou do limite na janela.
 * @param {import('node:http').IncomingMessage} req
 * @param {string} bucket
 * @param {number} max
 * @param {number} windowMs
 */
export function rateLimited(req, bucket, max, windowMs = 60_000) {
  const key = `${bucket}:${clientIp(req)}`;
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  list.push(now);
  hits.set(key, list);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k);
  return list.length > max;
}

/**
 * Confere se o pedido veio do próprio site (cabeçalho Origin ou Referer).
 * @param {import('node:http').IncomingMessage} req
 */
export function sameOrigin(req) {
  const site = (process.env.SITE_URL ?? '').replace(/\/+$/, '');
  if (!site) return false;
  const origin = String(req.headers.origin ?? '');
  if (origin) return origin === site;
  const referer = String(req.headers.referer ?? '');
  return referer.startsWith(`${site}/`);
}
