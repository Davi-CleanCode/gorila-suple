/**
 * Botões "Comprar"/"Adicionar ao carrinho" ([data-add-to-cart="id"]) e contador do carrinho no cabeçalho.
 * Adiciona o item e leva para o carrinho.
 */
import { addToCart, cartCount, CART_EVENT } from '../shared/cart';

const ADD_SELECTOR = '[data-add-to-cart]';
const COUNT_SELECTOR = '[data-cart-count]';
const CART_LINK_SELECTOR = 'a[href="carrinho.html"][aria-label^="Carrinho"]';
const CART_PAGE = 'carrinho.html';

function renderCount(): void {
  const count = cartCount();
  document.querySelectorAll<HTMLElement>(COUNT_SELECTOR).forEach((el) => {
    el.textContent = String(count);
  });
  document.querySelectorAll<HTMLElement>(CART_LINK_SELECTOR).forEach((link) => {
    link.setAttribute('aria-label', `Carrinho, ${count} ${count === 1 ? 'item' : 'itens'}`);
  });
}

export function initCartButtons(): void {
  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest<HTMLElement>(ADD_SELECTOR);
    const id = button?.dataset.addToCart;
    if (!button || !id) return;
    event.preventDefault();
    addToCart(id, 1);
    window.location.assign(CART_PAGE);
  });
  window.addEventListener(CART_EVENT, renderCount);
  window.addEventListener('ff:catalog', renderCount); // produtos novos do painel entram na contagem
  window.addEventListener('storage', renderCount);
  renderCount();
}
