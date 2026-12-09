// @ts-check
/**
 * Fonte única de preços e frete da loja, usada pelo site (carrinho) e pelo servidor (checkout).
 * Para mudar um preço ou o frete, edite só este arquivo e publique.
 * Valores em centavos (inteiros): 6000 = R$ 60,00.
 *
 * Arquivos de /api que começam com "_" não viram endpoint na Vercel.
 */

/**
 * @typedef {{ id: string, kind: 'product' | 'kit', brand: string, name: string, price: number,
 *             image?: string, includes?: readonly string[], parts?: readonly string[],
 *             description?: string, category?: string, fromPanel?: boolean }} CatalogItem
 */

/**
 * Produtos com página e foto no código. Produtos novos criados no painel entram aqui em tempo de execução
 * (applyLiveCatalog), por isso o objeto não é congelado.
 * @type {Record<string, CatalogItem>}
 */
export const CATALOG = {
  cre: { id: 'cre', kind: 'product', brand: 'Integralmédica', name: 'Creatina Hardcore 300g', price: 6000, image: 'assets/produtos/creatina-hardcore-300g.webp' },
  whey: { id: 'whey', kind: 'product', brand: 'Synthesize', name: 'Whey 100% Concentrado 907g', price: 12990, image: 'assets/produtos/whey-synthesize-907g.webp' },
  pre: { id: 'pre', kind: 'product', brand: 'Darkness', name: 'Pré-treino Évora XT 300g', price: 9990, image: 'assets/produtos/evora-xt-300g.webp' },
  bope: { id: 'bope', kind: 'product', brand: 'Black Skull', name: 'Pré-treino B.O.P.E 300g', price: 5000, image: 'assets/produtos/bope-black-skull-300g.webp' },
  crisp: { id: 'crisp', kind: 'product', brand: 'Integralmédica', name: 'Protein Crisp Bar 45g', price: 990, image: 'assets/produtos/protein-crisp-bar.webp' },
  'kit-alta': {
    id: 'kit-alta', kind: 'kit', brand: 'Kit com 10% OFF', name: 'Kit Alta Performance', price: 26082,
    image: 'assets/kits/kit-alta.webp', includes: ['Pré-treino Évora XT 300g', 'Creatina Hardcore 300g', 'Whey 100% Concentrado 907g'], parts: ['pre', 'cre', 'whey'],
  },
  'kit-iniciante': {
    id: 'kit-iniciante', kind: 'kit', brand: 'Kit com 10% OFF', name: 'Kit Iniciante', price: 17091,
    image: 'assets/kits/kit-iniciante.webp', includes: ['Whey 100% Concentrado 907g', 'Creatina Hardcore 300g'], parts: ['whey', 'cre'],
  },
  'kit-40': {
    id: 'kit-40', kind: 'kit', brand: 'Kit com 10% OFF', name: 'Kit 40+', price: 32382,
    image: 'assets/kits/kit-40.webp', includes: ['Creatina Hardcore 300g', 'Whey 100% Concentrado 907g', 'Ômega 3 120 cápsulas'], parts: ['cre', 'whey', 'omega-3'],
  },
};

/**
 * Disponibilidade vinda do painel (/admin). Vazio = tudo à venda (ex.: sem conexão com o banco).
 * @type {Record<string, { available: boolean, visible: boolean }>}
 */
export const AVAILABILITY = {};

const ID_RE = /^[a-z0-9-]{2,40}$/;
const IMAGE_RE = /^(assets\/produtos\/[a-z0-9._-]+|https:\/\/xkrhxzvxglszswxfudun\.supabase\.co\/storage\/v1\/object\/public\/produtos\/[A-Za-z0-9._-]+)$/;
const CATEGORIES = ['pre-treino', 'proteina', 'creatina', 'barras', 'outros'];
/** @param {unknown} v @param {number} max */
const txt = (v, max) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max) : '');

/**
 * Aplica o painel sobre o catálogo: preço, nome, marca, descrição, categoria, foto e disponibilidade.
 * Produtos novos (criados no painel) entram no catálogo e ganham card na Home.
 * @param {unknown} rows
 */
export function applyLiveCatalog(rows) {
  if (!Array.isArray(rows)) return;
  for (const row of rows) {
    const r = /** @type {Record<string, unknown>} */ (row ?? {});
    if (typeof r.id !== 'string' || !ID_RE.test(r.id)) continue;
    let item = Object.prototype.hasOwnProperty.call(CATALOG, r.id) ? CATALOG[r.id] : undefined;
    if (!item) {
      // Produto novo do painel: só produtos simples (kits precisam de montagem no código)
      if (r.kind !== 'product' || !Number.isInteger(r.price)) continue;
      item = { id: r.id, kind: 'product', brand: '', name: r.id, price: 0, fromPanel: true };
      CATALOG[r.id] = item;
    }
    const brand = txt(r.brand, 60);
    if (brand) item.brand = brand;
    const description = txt(r.description, 140);
    if (description) item.description = description;
    if (typeof r.category === 'string' && CATEGORIES.includes(r.category)) item.category = r.category;
    if (typeof r.image_url === 'string' && IMAGE_RE.test(r.image_url)) item.image = r.image_url;
    if (Number.isInteger(r.price) && /** @type {number} */ (r.price) > 0 && /** @type {number} */ (r.price) < 10_000_000) item.price = /** @type {number} */ (r.price);
    if (typeof r.name === 'string' && r.name.trim()) item.name = r.name.trim().slice(0, 120);
    AVAILABILITY[item.id] = { available: r.available !== false, visible: r.visible !== false };
  }
}

/** @param {string} id */
export const isAvailable = (id) => AVAILABILITY[id]?.available !== false && AVAILABILITY[id]?.visible !== false;

export const MAX_QUANTITY = 20;
export const MAX_CART_LINES = 15;

/** Frete grátis a partir deste subtotal (centavos). */
export const FREE_SHIPPING_FROM = 20000;

/**
 * Frete de reserva por faixa de CEP (5 primeiros dígitos), usado quando não há coordenadas.
 * Valores calculados com a mesma tarifa por km, saindo de Itaquaquecetuba.
 * A área de entrega é a cidade de São Paulo e o Alto Tietê (lista em api/_shipping.mjs).
 */
export const SHIPPING_ZONES = Object.freeze([
  { from: 1000, to: 1599, region: 'Centro', price: 7090 },
  { from: 1600, to: 1999, region: 'Centro expandido', price: 8190 },
  { from: 2000, to: 2999, region: 'Zona Norte', price: 6690 },
  { from: 3000, to: 3999, region: 'Zona Leste', price: 5590 },
  { from: 4000, to: 4999, region: 'Zona Sul', price: 8990 },
  { from: 5000, to: 5899, region: 'Zona Oeste', price: 8190 },
  { from: 8000, to: 8499, region: 'Zona Leste (extremo)', price: 3490 },
  { from: 7000, to: 7399, region: 'Guarulhos', price: 4790 },
  { from: 7400, to: 7499, region: 'Arujá', price: 2090 },
  { from: 8500, to: 8549, region: 'Ferraz de Vasconcelos', price: 2690 },
  { from: 8550, to: 8569, region: 'Poá', price: 2290 },
  { from: 8570, to: 8599, region: 'Itaquaquecetuba', price: 1490 },
  { from: 8600, to: 8699, region: 'Suzano', price: 2490 },
  { from: 8700, to: 8899, region: 'Mogi das Cruzes', price: 3690 },
]);

/** @param {string} cep */
export function normalizeCep(cep) {
  const digits = String(cep ?? '').replace(/\D/g, '');
  return digits.length === 8 ? digits : null;
}

/**
 * Calcula o frete. Retorna null quando o CEP está fora da área de entrega.
 * @param {string} cep
 * @param {number} subtotal centavos
 * @returns {{ price: number, region: string, free: boolean } | null}
 */
export function shippingFor(cep, subtotal) {
  const digits = normalizeCep(cep);
  if (!digits) return null;
  const prefix = Number(digits.slice(0, 5));
  const zone = SHIPPING_ZONES.find((z) => prefix >= z.from && prefix <= z.to);
  if (!zone) return null;
  const free = subtotal >= FREE_SHIPPING_FROM;
  return { price: free ? 0 : zone.price, region: zone.region, free };
}

/**
 * Valida as linhas do carrinho contra o catálogo e devolve só o que é válido.
 * @param {unknown} lines
 * @returns {{ id: string, qty: number }[]}
 */
export function sanitizeLines(lines) {
  if (!Array.isArray(lines)) return [];
  /** @type {Map<string, number>} */
  const merged = new Map();
  for (const line of lines.slice(0, MAX_CART_LINES)) {
    if (!line || typeof line !== 'object') continue;
    const id = /** @type {{ id?: unknown }} */ (line).id;
    const qty = Number(/** @type {{ qty?: unknown }} */ (line).qty);
    if (typeof id !== 'string' || !Object.prototype.hasOwnProperty.call(CATALOG, id)) continue;
    if (!Number.isInteger(qty) || qty < 1) continue;
    merged.set(id, Math.min(MAX_QUANTITY, (merged.get(id) ?? 0) + qty));
  }
  return [...merged].map(([id, qty]) => ({ id, qty }));
}

/** @param {{ id: string, qty: number }[]} lines */
export function subtotalOf(lines) {
  return lines.reduce((total, line) => total + CATALOG[line.id].price * line.qty, 0);
}
