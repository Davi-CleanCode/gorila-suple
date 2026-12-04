// @ts-check
/**
 * Preços e disponibilidade do painel, lidos no servidor (função pública public_catalog do Supabase).
 * Cache de 30 s por instância. Se o banco não responder, segue com os últimos valores (ou os do código).
 */
import { applyLiveCatalog, AVAILABILITY, CATALOG } from './_catalog.mjs';
import { SUPABASE_KEY, SUPABASE_URL } from './_supabase.mjs';

const TTL_MS = 30_000;
let loadedAt = 0;
/** @type {Promise<void> | null} */
let inflight = null;

export async function loadLiveCatalog() {
  if (Date.now() - loadedAt < TTL_MS) return;
  inflight ??= (async () => {
    try {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/public_catalog`, {
        method: 'POST',
        headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
        body: '{}',
        signal: AbortSignal.timeout(3000),
      });
      if (r.ok) {
        applyLiveCatalog(await r.json());
        loadedAt = Date.now();
      } else console.error('[catalogo] Supabase respondeu', r.status);
    } catch {
      console.error('[catalogo] Supabase fora do ar; usando os últimos preços');
    } finally {
      inflight = null;
    }
  })();
  await inflight;
}

/** Catálogo público para o site (só o que pode aparecer). */
export function publicCatalog() {
  return Object.values(CATALOG).map((item) => ({
    id: item.id,
    kind: item.kind,
    name: item.name,
    brand: item.brand,
    description: item.description ?? '',
    category: item.category ?? '',
    image_url: item.image ?? '',
    price: item.price,
    available: AVAILABILITY[item.id]?.available !== false,
    visible: AVAILABILITY[item.id]?.visible !== false,
  }));
}
