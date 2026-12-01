/** Cores da marca usadas nos estados dinâmicos (selecionado / não selecionado). */
export const COLORS = {
  wine: '#42121A',
  cream: '#F1EADC',
  ink: '#1D1512',
  brandRed: '#D30310',
  transparent: 'transparent',
  creamBorder: 'rgba(241,234,220,.25)',
  creamBorderSoft: 'rgba(241,234,220,.2)',
  redTint: 'rgba(211,3,16,.12)',
  redTintStrong: 'rgba(211,3,16,.15)',
} as const;

/** Visual de pílula/aba: fundo vinho quando ativa, transparente quando não. */
export function pillColors(active: boolean): { bg: string; fg: string } {
  return active
    ? { bg: COLORS.wine, fg: COLORS.cream }
    : { bg: COLORS.transparent, fg: COLORS.ink };
}
