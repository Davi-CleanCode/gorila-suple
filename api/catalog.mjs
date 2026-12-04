// @ts-check
/**
 * GET /api/catalog
 * Preços, nomes e disponibilidade atuais (vindos do painel) para o site atualizar as páginas.
 * Cache na borda de 30 s: uma mudança no painel aparece no site em até 1 minuto.
 */
import { loadLiveCatalog, publicCatalog } from './_live-catalog.mjs';

/**
 * @param {import('node:http').IncomingMessage} req
 * @param {import('node:http').ServerResponse} res
 */
export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.statusCode = 405;
    res.setHeader('Allow', 'GET');
    return res.end('{"error":"method_not_allowed"}');
  }
  await loadLiveCatalog();
  res.statusCode = 200;
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=30, stale-while-revalidate=300');
  return res.end(JSON.stringify({ items: publicCatalog() }));
}
