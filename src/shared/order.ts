/**
 * Último pedido enviado ao Mercado Pago, guardado no navegador para a página de obrigado
 * mostrar o resumo e montar a mensagem de WhatsApp. Só dados que o próprio cliente digitou.
 */
export interface OrderItem {
  readonly id: string;
  readonly name: string;
  readonly qty: number;
  readonly price: number; // centavos, unitário
}

export interface LastOrder {
  readonly id: string;
  readonly createdAt: string;
  readonly items: readonly OrderItem[];
  readonly subtotal: number;
  readonly shipping: number;
  readonly total: number;
  readonly customer: { readonly name: string; readonly phone: string };
  readonly address: string;
  readonly purchaseTracked?: boolean;
}

const STORAGE_KEY = 'ff-last-order-v1';
const MAX_AGE_MS = 3 * 24 * 60 * 60 * 1000;

export function saveLastOrder(order: LastOrder): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(order));
  } catch {
    /* sem armazenamento: a página de obrigado mostra só o status */
  }
}

function isOrder(value: unknown): value is LastOrder {
  if (!value || typeof value !== 'object') return false;
  const o = value as Record<string, unknown>;
  return (
    typeof o.id === 'string' &&
    /^FF-[A-Z0-9-]{4,40}$/.test(o.id) &&
    Array.isArray(o.items) &&
    o.items.every((i) => i && typeof i === 'object' && typeof (i as OrderItem).name === 'string' && Number.isInteger((i as OrderItem).qty)) &&
    Number.isInteger(o.total) &&
    Number.isInteger(o.shipping) &&
    typeof o.address === 'string' &&
    typeof o.createdAt === 'string' &&
    Date.now() - Date.parse(o.createdAt) < MAX_AGE_MS
  );
}

/** Lê o último pedido; se a URL trouxer o número (external_reference), só aceita se bater. */
export function readLastOrder(expectedId?: string | null): LastOrder | null {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (!isOrder(parsed)) return null;
    if (expectedId && expectedId !== parsed.id) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function markPurchaseTracked(order: LastOrder): void {
  saveLastOrder({ ...order, purchaseTracked: true });
}
