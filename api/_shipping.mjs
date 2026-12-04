// @ts-check
/**
 * Frete por distância (só no servidor).
 * 1. Consulta o CEP na BrasilAPI (gratuita, sem chave): endereço + latitude/longitude.
 *    Se a BrasilAPI não tiver coordenadas, busca a rua no OpenStreetMap (Nominatim).
 * 2. Mede a distância entre o ponto de saída e o cliente.
 *    Ponto de saída: ORIGEM_COORDS ("lat,lng") ou, se não houver, o CEP de ORIGEM_CEP.
 * 3. Preço = taxa base + valor por km (motoboy), com mínimo e sem teto.
 * Sem coordenadas, cai na tabela por faixa de CEP de api/_catalog.mjs.
 */
import { FREE_SHIPPING_FROM, normalizeCep, shippingFor } from './_catalog.mjs';

/** Tarifa do motoboy (centavos). Ajuste conforme o custo real. */
export const MOTOBOY_RATE = Object.freeze({
  base: 700, // saída
  perKm: 140, // por km rodado
  min: 990, // R$ 9,90
  max: Number.POSITIVE_INFINITY, // sem teto
  roadFactor: 1.35, // a rua é mais longa que a linha reta
});

const LOOKUP_TIMEOUT_MS = 4000;

/** Cidades atendidas (comparadas sem acento e em minúsculas). */
export const DELIVERY_CITIES = Object.freeze([
  'sao paulo',
  'itaquaquecetuba',
  'aruja',
  'poa',
  'ferraz de vasconcelos',
  'suzano',
  'mogi das cruzes',
  'guarulhos',
]);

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
  if (value && (value.lat == null || value.lng == null) && value.city) {
    const point = await geocode(value);
    if (point) Object.assign(value, point);
  }
  cache.set(cep, { at: Date.now(), value });
  return value;
}

/**
 * Coordenadas da rua (ou do bairro) pelo Nominatim, do OpenStreetMap.
 * @param {CepInfo} info
 * @returns {Promise<{ lat: number, lng: number } | null>}
 */
async function geocode(info) {
  const attempts = [
    info.street && { street: info.street, city: info.city },
    info.district && { q: `${info.district}, ${info.city}` },
  ].filter(Boolean);
  for (const params of /** @type {Record<string, string>[]} */ (attempts)) {
    try {
      const qs = new URLSearchParams({ ...params, state: 'SP', country: 'Brasil', format: 'json', limit: '1' });
      if (params.q) qs.delete('state');
      const res = await fetch(`https://nominatim.openstreetmap.org/search?${qs}`, {
        signal: AbortSignal.timeout(LOOKUP_TIMEOUT_MS),
        headers: { 'User-Agent': 'FinalFormSuplementos/1.0 (frete; gorila-suple.vercel.app)', 'Accept-Language': 'pt-BR' },
      });
      if (!res.ok) continue;
      const list = /** @type {any[]} */ (await res.json());
      const lat = num(list?.[0]?.lat);
      const lng = num(list?.[0]?.lon);
      if (lat != null && lng != null) return { lat, lng };
    } catch {
      /* tenta a próxima forma */
    }
  }
  return null;
}

/** Ponto de saída do motoboy. @returns {Promise<{ lat: number, lng: number } | null>} */
async function originPoint() {
  const [lat, lng] = String(process.env.ORIGEM_COORDS ?? '').split(',').map((v) => num(v.trim()));
  if (lat != null && lng != null) return { lat, lng };
  const originCep = normalizeCep(process.env.ORIGEM_CEP ?? '');
  const info = originCep ? await lookupCep(originCep) : null;
  return info?.lat != null && info.lng != null ? { lat: info.lat, lng: info.lng } : null;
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
 * Calcula o frete para o CEP. Retorna null se o CEP não existir ou estiver fora da área de entrega.
 * @param {string} rawCep
 * @param {number} subtotal centavos
 * @returns {Promise<ShippingQuote | null>}
 */
export async function quoteShipping(rawCep, subtotal) {
  const cep = normalizeCep(rawCep);
  if (!cep) return null;
  const zone = shippingFor(cep, subtotal); // também garante a faixa de CEP da área atendida
  const dest = await lookupCep(cep);

  if (dest && (dest.state !== 'SP' || !DELIVERY_CITIES.includes(normalize(dest.city)))) return null;
  if (!dest && !zone) return null;

  const address = { street: dest?.street ?? '', district: dest?.district ?? '', city: dest?.city || 'São Paulo' };
  const free = subtotal >= FREE_SHIPPING_FROM;

  const origin = await originPoint();
  if (dest?.lat != null && dest.lng != null && origin) {
    const km = haversineKm(origin.lat, origin.lng, dest.lat, dest.lng) * MOTOBOY_RATE.roadFactor;
    const raw = MOTOBOY_RATE.base + MOTOBOY_RATE.perKm * km;
    const basePrice = Math.min(MOTOBOY_RATE.max, Math.max(MOTOBOY_RATE.min, roundPrice(raw)));
    return {
      price: free ? 0 : basePrice,
      basePrice,
      free,
      region: `${[dest.district, normalize(dest.city) === 'sao paulo' ? '' : dest.city].filter(Boolean).join(', ') || dest.city} · ${km.toFixed(1).replace('.', ',')} km`,
      km: Math.round(km * 10) / 10,
      method: 'distancia',
      address,
    };
  }

  if (!zone) return null;
  const basePrice = zone.free ? (shippingFor(cep, 0)?.price ?? 0) : zone.price;
  return { price: free ? 0 : basePrice, basePrice, free, region: dest?.district ? (normalize(dest.city) === 'sao paulo' ? dest.district : `${dest.district}, ${dest.city}`) : zone.region, km: null, method: 'regiao', address };
}
