export const MIN_QUANTITY = 1;
/** Limite por item: evita valores absurdos no carrinho. */
export const MAX_QUANTITY = 20;

export function clampQuantity(quantity: number): number {
  if (!Number.isFinite(quantity)) return MIN_QUANTITY;
  return Math.min(MAX_QUANTITY, Math.max(MIN_QUANTITY, Math.trunc(quantity)));
}
