/**
 * Preços e disponibilidade atuais (alterados no painel /admin), lidos de /api/catalog.
 * Atualiza o catálogo da página e avisa com o evento "ff:catalog". Guarda 60 s na aba para não repetir a busca.
 */
import { applyLiveCatalog, isAvailable } from '../../api/_catalog.mjs';

export const CATALOG_EVENT = 'ff:catalog';
const CACHE_KEY = 'ff-catalog-v1';
const CACHE_MS = 60_000;
let pending: Promise<void> | null = null;

function apply(items: unknown): void {
  applyLiveCatalog(items);
  window.dispatchEvent(new CustomEvent(CATALOG_EVENT));
}

export function loadLiveCatalog(): Promise<void> {
  if (pending) return pending;
  pending = (async () => {
    try {
      const cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) ?? 'null') as { at: number; items: unknown } | null;
      if (cached && Date.now() - cached.at < CACHE_MS) return apply(cached.items);
    } catch {
      /* sem cache */
    }
    try {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 5000);
      const r = await fetch('/api/catalog', { signal: controller.signal });
      window.clearTimeout(timer);
      if (!r.ok) return;
      const data = (await r.json()) as { items?: unknown };
      try {
        sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), items: data.items }));
      } catch {
        /* sem armazenamento */
      }
      apply(data.items);
    } catch {
      /* sem conexão: ficam os preços do código */
    }
  })();
  return pending;
}

export { isAvailable };
