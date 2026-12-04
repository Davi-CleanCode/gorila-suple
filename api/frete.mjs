// @ts-check
/**
 * GET /api/frete?cep=00000000&subtotal=15990
 * Cotação de frete para mostrar no carrinho (e endereço para preencher o formulário).
 * O valor cobrado de verdade é recalculado em /api/checkout.
 */
import { quoteShipping } from './_shipping.mjs';
import { normalizeCep } from './_catalog.mjs';
import { rateLimited } from './_guard.mjs';

/**
 * @param {import('node:http').IncomingMessage} req
 * @param {import('node:http').ServerResponse} res
 * @returns {Promise<void>}
 */
export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (req.method !== 'GET') {
    res.statusCode = 405;
    res.setHeader('Allow', 'GET');
    res.end('{"error":"method_not_allowed"}');
    return;
  }
  if (rateLimited(req, 'frete', 40)) {
    res.statusCode = 429;
    res.setHeader('Retry-After', '60');
    res.end('{"error":"too_many_requests"}');
    return;
  }
  const url = new URL(req.url ?? '/', 'http://localhost');
  const cep = normalizeCep(url.searchParams.get('cep') ?? '');
  const subtotal = Math.max(0, Math.min(10_000_000, Math.trunc(Number(url.searchParams.get('subtotal')) || 0)));
  if (!cep) {
    res.statusCode = 400;
    res.end('{"error":"invalid_cep"}');
    return;
  }
  const quote = await quoteShipping(cep, subtotal);
  if (!quote) {
    res.statusCode = 422;
    res.setHeader('Cache-Control', 'no-store');
    res.end('{"error":"outside_delivery_area"}');
    return;
  }
  res.statusCode = 200;
  res.setHeader('Cache-Control', 'private, max-age=300');
  res.end(JSON.stringify(quote));
}
