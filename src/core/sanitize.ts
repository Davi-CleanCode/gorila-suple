/**
 * Regras de saneamento aplicadas a tudo que o template escreve no DOM.
 * O texto sempre vira nó de texto (nunca HTML), então o risco está nos atributos.
 */

/** Chaves que dariam acesso ao protótipo dos objetos (prototype pollution). */
const FORBIDDEN_PATH_KEYS: ReadonlySet<string> = new Set(['__proto__', 'prototype', 'constructor']);

const URL_ATTRIBUTES: ReadonlySet<string> = new Set([
  'href', 'src', 'action', 'formaction', 'srcset', 'poster', 'xlink:href',
]);

/** Só links relativos, âncoras e esquemas seguros. Bloqueia javascript:, data:, vbscript: etc. */
const SAFE_URL = /^(?:(?:https?|mailto|tel):|[^&:/?#]*(?:[/?#]|$))/i;

/** Caracteres que permitiriam sair do valor e injetar outras declarações CSS. */
const UNSAFE_CSS_VALUE = /[;{}<>"'\\]|url\s*\(|expression\s*\(|@import/gi;

export function isForbiddenPathKey(key: string): boolean {
  return FORBIDDEN_PATH_KEYS.has(key);
}

export function isEventHandlerAttribute(name: string): boolean {
  return /^on/i.test(name);
}

export function isUrlAttribute(name: string): boolean {
  return URL_ATTRIBUTES.has(name.toLowerCase());
}

export function sanitizeUrl(value: string): string {
  const trimmed = value.trim();
  return SAFE_URL.test(trimmed) ? trimmed : '#';
}

export function sanitizeCssValue(value: string): string {
  return value.replace(UNSAFE_CSS_VALUE, '');
}
