// @ts-check
/**
 * Frete por distância (só no servidor).
 * 1. Consulta o CEP na BrasilAPI (gratuita, sem chave): endereço + latitude/longitude.
 * 2. Mede a distância entre o CEP de saída (variável ORIGEM_CEP) e o cliente.
 * 3. Preço = taxa base + valor por km (motoboy), com mínimo e máximo.
 * Se a API não trouxer coordenadas, cai na tabela por região de api/_catalog.mjs.
 */
import { FREE_SHIPPING_FROM, normalizeCep, shippingFor } from './_catalog.mjs';

/** Tarifa do motoboy (centavos). Ajuste conforme o custo real. */
export const MOTOBOY_RATE = Object.freeze({
  base: 700, // saída
  perKm: 140, // por km rodado
  min: 990, // R$ 9,90
  max: 3490, // R$ 34,90
  roadFactor: 1.35, // a rua é mais longa que a linha reta
});

const LOOKUP_TIMEOUT_MS = 4000;

/**
 * @typedef {{ cep: string, street: string, district: string, city: string, state: string,
 *             lat: number | null, lng: number | null }} CepInfo
 */

/** @type {Map<string, { at: number, value: CepInfo | null }>} */
const cache = new Map();
const CACHE_MS = 6 * 60 * 60 * 1000;

/** @param {unknown} v */
const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n !== 0 ? n : null;
};

/**
 * @param {string} cep 8 dígitos
 * @returns {Promise<CepInfo | null>}
 */
export async function lookupCep(cep) {
  const hit = cache.get(cep);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.value;

  /** @type {CepInfo | null} */
  let value = null;
  try {
    const res = await fetch(`https://brasilapi.com.br/api/cep/v2/${cep}`, { signal: AbortSignal.timeout(LOOKUP_TIMEOUT_MS) });
    if (res.ok) {
      const d = /** @type {any} */ (await res.json());
      const coords = d?.location?.coordinates ?? {};
      value = {
        cep,
        street: String(d.street ?? ''),
        district: String(d.neighborhood ?? ''),
        city: String(d.city ?? ''),
        state: String(d.state ?? ''),
        lat: num(coords.latitude),
        lng: num(coords.longitude),
      };
    }
  } catch {
    /* tenta o ViaCEP abaixo */
  }
  if (!value) {
    try {
      const res = await fetch(`https://viacep.com.br/ws/${cep}/json/`, { signal: AbortSignal.timeout(LOOKUP_TIMEOUT_MS) });
      if (res.ok) {
        const d = /** @type {any} */ (await res.json());
        if (!d.erro) value = { cep, street: String(d.logradouro ?? ''), district: String(d.bairro ?? ''), city: String(d.localidade ?? ''), state: String(d.uf ?? ''), lat: null, lng: null };
      }
    } catch {
      /* sem endereço */
    }
  }
  cache.set(cep, { at: Date.now(), value });
  return value;
}

/** @param {number} lat1 @param {number} lng1 @param {number} lat2 @param {number} lng2 */
function haversineKm(lat1, lng1, lat2, lng2) {
  /** @param {number} d */
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(a));
}

/** Arredonda para cima em ,90 (ex.: 1534 → 1590). @param {number} cents */
function roundPrice(cents) {
  return Math.ceil((cents + 10) / 100) * 100 - 10;
}

/** @param {string} s */
const normalize = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/**
 * @typedef {{ price: number, basePrice: number, free: boolean, region: string, km: number | null,
 *             method: 'distancia' | 'regiao', address: { street: string, district: string, city: string } }} ShippingQuote
 */

/**
 * Calcula o frete para o CEP. Retorna null se o CEP não existir ou estiver fora da cidade de São Paulo.
 * @param {string} rawCep
 * @param {number} subtotal centavos
 * @returns {Promise<ShippingQuote | null>}
 */
export async function quoteShipping(rawCep, subtotal) {
  const cep = normalizeCep(rawCep);
  if (!cep) return null;
  const zone = shippingFor(cep, subtotal); // também garante faixa de CEP da capital
  const dest = await lookupCep(cep);

  if (dest && (dest.state !== 'SP' || normalize(dest.city) !== 'sao paulo')) return null;
  if (!dest && !zone) return null;

  const address = { street: dest?.street ?? '', district: dest?.district ?? '', city: dest?.city || 'São Paulo' };
  const free = subtotal >= FREE_SHIPPING_FROM;

  const originCep = normalizeCep(process.env.ORIGEM_CEP ?? '');
  const origin = originCep ? await lookupCep(originCep) : null;
  if (dest?.lat != null && dest.lng != null && origin?.lat != null && origin.lng != null) {
    const km = haversineKm(origin.lat, origin.lng, dest.lat, dest.lng) * MOTOBOY_RATE.roadFactor;
    const raw = MOTOBOY_RATE.base + MOTOBOY_RATE.perKm * km;
    const basePrice = Math.min(MOTOBOY_RATE.max, Math.max(MOTOBOY_RATE.min, roundPrice(raw)));
    return {
      price: free ? 0 : basePrice,
      basePrice,
      free,
      region: `${dest.district || 'São Paulo'} · ${km.toFixed(1).replace('.', ',')} km`,
      km: Math.round(km * 10) / 10,
      method: 'distancia',
      address,
    };
  }

  if (!zone) return null;
  const basePrice = zone.free ? (shippingFor(cep, 0)?.price ?? 0) : zone.price;
  return { price: free ? 0 : basePrice, basePrice, free, region: dest?.district || zone.region, km: null, method: 'regiao', address };
}
