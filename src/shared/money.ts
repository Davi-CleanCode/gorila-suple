/**
 * Valores em centavos (inteiros) para evitar erro de ponto flutuante (ex.: 0,1 + 0,2).
 */
export type Cents = number & { readonly __brand: 'Cents' };

export function cents(value: number): Cents {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`Valor em centavos inválido: ${value}`);
  }
  return value as Cents;
}

export function multiply(price: Cents, quantity: number): Cents {
  return cents(price * quantity);
}

export function sum(values: readonly Cents[]): Cents {
  return cents(values.reduce<number>((total, value) => total + value, 0));
}

const brlFormatter = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function formatBRL(value: Cents): string {
  return brlFormatter.format(value / 100);
}
