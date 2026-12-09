/**
 * Atualiza as páginas com o que foi mudado no painel: preço ([data-price]), preço "De" dos kits
 * ([data-price-old], soma dos itens), produto esgotado (botões de compra) e produto oculto ([data-product]).
 */
import { AVAILABILITY, CATALOG, type CatalogItem } from '../../api/_catalog.mjs';
import { refreshCatalogFilter } from './catalog-filter';
import { loadLiveCatalog } from '../shared/live';
import { cents, formatBRL } from '../shared/money';

const brl = (value: number): string => formatBRL(cents(value));

/** Preço cheio de um kit: soma dos produtos que vêm nele. */
function fullPrice(kitId: string): number | null {
  const parts = CATALOG[kitId]?.parts;
  if (!parts) return null;
  const prices = parts.map((id) => CATALOG[id]?.price);
  return prices.every((p) => typeof p === 'number') ? (prices as number[]).reduce((a, b) => a + b, 0) : null;
}

const CATEGORY_LABEL: Record<string, string> = { 'pre-treino': 'Pré-treino', proteina: 'Proteínas', creatina: 'Creatina', barras: 'Barras', outros: 'Outros' };

function el<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string>, ...children: (Node | string)[]): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
  node.append(...children);
  return node;
}

/** Card igual aos da Home para um produto criado no painel. */
function productCard(item: CatalogItem): HTMLElement {
  const photo = item.image
    ? el('img', { class: 'pc-photo', src: item.image, alt: '', width: '300', height: '300', loading: 'lazy' })
    : el('span', { class: 'pc-noimg' }, 'Final Form');
  return el(
    'article',
    { class: 'pc', 'data-cat': item.category || 'outros', 'data-product': item.id },
    el('span', { class: 'pc-img', 'aria-hidden': 'true' }, photo),
    el(
      'div',
      { class: 'pc-body' },
      el('span', { class: 'pc-brand' }, item.brand),
      el('h3', { class: 'pc-name' }, item.name),
      el('span', { class: 'pc-desc' }, item.description ?? ''),
      el(
        'div',
        { class: 'pc-foot' },
        el('span', { class: 'pc-price', 'data-price': item.id }, brl(item.price)),
        el('button', { type: 'button', class: 'cta cta--sm', 'data-add-to-cart': item.id, 'aria-label': `Comprar ${item.name}` }, 'Comprar'),
      ),
    ),
  );
}

/** Coloca na Home os produtos novos do painel e atualiza textos e fotos dos cards que já existem. */
function syncCards(): boolean {
  const ring = document.querySelector<HTMLElement>('[data-catalog]');
  if (!ring) return false;
  let changed = false;
  Object.values(CATALOG).forEach((item) => {
    if (item.kind !== 'product') return;
    let card = ring.querySelector<HTMLElement>(`[data-product="${CSS.escape(item.id)}"]`);
    if (!card && item.fromPanel && item.price > 0) {
      card = productCard(item);
      ring.append(card);
      changed = true;
    }
    if (!card) return;
    const name = card.querySelector('.pc-name a') ?? card.querySelector('.pc-name');
    if (name && name.textContent !== item.name) name.textContent = item.name;
    const brand = card.querySelector('.pc-brand');
    if (brand && item.brand && brand.textContent !== item.brand) brand.textContent = item.brand;
    const desc = card.querySelector('.pc-desc');
    if (desc && item.description && desc.textContent !== item.description) desc.textContent = item.description;
    if (item.image) {
      const img = card.querySelector<HTMLImageElement>('img.pc-photo');
      if (img && img.getAttribute('src') !== item.image) img.src = item.image;
      else if (!img) card.querySelector('.pc-img')?.replaceChildren(el('img', { class: 'pc-photo', src: item.image, alt: '', width: '300', height: '300', loading: 'lazy' }));
    }
    if (item.category && card.dataset.cat !== item.category) {
      card.dataset.cat = item.category;
      changed = true;
    }
    const off = AVAILABILITY[item.id]?.visible === false ? '1' : '';
    if ((card.dataset.off ?? '') !== off) {
      if (off) card.dataset.off = off;
      else delete card.dataset.off;
      changed = true;
    }
  });
  // Chip da categoria "Outros" só aparece se houver produto nela
  const chips = document.querySelector('.chips2');
  const hasOther = Object.values(CATALOG).some((i) => i.kind === 'product' && i.category === 'outros' && AVAILABILITY[i.id]?.visible !== false);
  if (chips && hasOther && !chips.querySelector('[data-filter="outros"]')) {
    chips.append(el('button', { type: 'button', class: 'chip', 'data-filter': 'outros', 'aria-pressed': 'false' }, CATEGORY_LABEL.outros ?? 'Outros'));
  }
  return changed;
}

function update(): void {
  if (syncCards()) refreshCatalogFilter();
  // Fotos enviadas no painel (ex.: Destaque da semana)
  document.querySelectorAll<HTMLImageElement>('img[data-product-image]').forEach((img) => {
    const src = CATALOG[img.dataset.productImage ?? '']?.image;
    if (!src) return;
    if (img.getAttribute('src') !== src) img.src = src;
    img.hidden = false;
    document.querySelector<HTMLElement>(`[data-product-image-empty="${CSS.escape(img.dataset.productImage ?? '')}"]`)?.setAttribute('hidden', '');
  });
  document.querySelectorAll<HTMLElement>('[data-price]').forEach((el) => {
    const item = CATALOG[el.dataset.price ?? ''];
    if (item) el.textContent = `${el.dataset.pricePrefix ?? ''}${brl(item.price)}`;
  });
  document.querySelectorAll<HTMLElement>('[data-price-old]').forEach((el) => {
    const full = fullPrice(el.dataset.priceOld ?? '');
    if (full) el.textContent = `${el.dataset.pricePrefix ?? 'De '}${brl(full)}`;
  });
  // Fora do catálogo da Home (ex.: kits), produto escondido some direto
  document.querySelectorAll<HTMLElement>('[data-product]:not([data-cat])').forEach((node) => {
    node.hidden = AVAILABILITY[node.dataset.product ?? '']?.visible === false;
  });
  document.querySelectorAll<HTMLButtonElement | HTMLAnchorElement>('[data-add-to-cart], [data-buy]').forEach((el) => {
    const id = el.dataset.addToCart ?? el.dataset.buy ?? '';
    const soldOut = AVAILABILITY[id]?.available === false;
    if (soldOut && !el.dataset.soldOut) {
      el.dataset.soldOut = '1';
      el.dataset.label = el.textContent ?? '';
      el.textContent = 'Esgotado';
      el.setAttribute('aria-disabled', 'true');
      if (el instanceof HTMLButtonElement) el.disabled = true;
      el.classList.add('is-sold-out');
    } else if (!soldOut && el.dataset.soldOut) {
      el.textContent = el.dataset.label ?? el.textContent;
      delete el.dataset.soldOut;
      el.removeAttribute('aria-disabled');
      if (el instanceof HTMLButtonElement) el.disabled = false;
      el.classList.remove('is-sold-out');
    }
  });
}

export function initLivePrices(): void {
  window.addEventListener('ff:catalog', update);
  void loadLiveCatalog();
  // links de compra esgotados não navegam
  document.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target.closest('[data-sold-out]') : null;
    if (target) {
      event.preventDefault();
      event.stopPropagation();
    }
  }, true);
}
