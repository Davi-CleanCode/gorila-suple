/**
 * Atualiza as páginas com o que foi mudado no painel: preço ([data-price]), preço "De" dos kits
 * ([data-price-old], soma dos itens), produto esgotado (botões de compra) e produto oculto ([data-product]).
 */
import { AVAILABILITY, CATALOG } from '../../api/_catalog.mjs';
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

function update(): void {
  document.querySelectorAll<HTMLElement>('[data-price]').forEach((el) => {
    const item = CATALOG[el.dataset.price ?? ''];
    if (item) el.textContent = `${el.dataset.pricePrefix ?? ''}${brl(item.price)}`;
  });
  document.querySelectorAll<HTMLElement>('[data-price-old]').forEach((el) => {
    const full = fullPrice(el.dataset.priceOld ?? '');
    if (full) el.textContent = `${el.dataset.pricePrefix ?? 'De '}${brl(full)}`;
  });
  document.querySelectorAll<HTMLElement>('[data-product]').forEach((el) => {
    el.hidden = AVAILABILITY[el.dataset.product ?? '']?.visible === false;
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
