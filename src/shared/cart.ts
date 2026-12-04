/**
 * Carrinho guardado no navegador (localStorage). Só ids e quantidades: preço sempre vem do catálogo.
 * Avisa as outras partes da página pelo evento "ff:cart".
 */
import { CATALOG, isAvailable, MAX_QUANTITY, sanitizeLines } from '../../api/_catalog.mjs';
import { track } from './track';

export interface CartLine {
  readonly id: string;
  readonly qty: number;
}

const STORAGE_KEY = 'ff-cart-v1';
export const CART_EVENT = 'ff:cart';

export function readCart(): CartLine[] {
  try {
    return sanitizeLines(JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '[]'));
  } catch {
    return [];
  }
}

export function writeCart(lines: readonly CartLine[]): CartLine[] {
  const clean = sanitizeLines(lines);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
  } catch {
    /* modo privado ou armazenamento cheio: o carrinho vale só nesta página */
  }
  window.dispatchEvent(new CustomEvent(CART_EVENT));
  return clean;
}

export function addToCart(id: string, qty = 1): CartLine[] {
  if (!Object.prototype.hasOwnProperty.call(CATALOG, id) || !isAvailable(id)) return readCart();
  const lines = readCart();
  const existing = lines.find((line) => line.id === id);
  const next = existing
    ? lines.map((line) => (line.id === id ? { id, qty: Math.min(MAX_QUANTITY, line.qty + qty) } : line))
    : [...lines, { id, qty }];
  track({ name: 'AddToCart', params: { content_ids: [id], content_type: 'product', currency: 'BRL', value: (CATALOG[id].price * qty) / 100 } });
  return writeCart(next);
}

export function setQuantity(id: string, qty: number): CartLine[] {
  const lines = readCart();
  if (qty < 1) return writeCart(lines.filter((line) => line.id !== id));
  return writeCart(lines.map((line) => (line.id === id ? { id, qty: Math.min(MAX_QUANTITY, qty) } : line)));
}

export function clearCart(): void {
  writeCart([]);
}

export function cartCount(lines: readonly CartLine[] = readCart()): number {
  return lines.reduce((total, line) => total + line.qty, 0);
}
