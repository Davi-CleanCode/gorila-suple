/** Animação de entrada ao rolar, para navegadores sem CSS scroll-driven animations. */
const REVEAL_SELECTOR = '.rv,.rvs,.rvx';
const PENDING_SELECTOR = '.rv:not(.on),.rvs:not(.on),.rvx:not(.on)';
const VISIBLE_CLASS = 'on';

function supportsScrollTimeline(): boolean {
  return typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('animation-timeline: view()');
}

function showAllImmediately(): void {
  document.querySelectorAll(REVEAL_SELECTOR).forEach((element) => element.classList.add(VISIBLE_CLASS));
}

function observeOnScroll(): void {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add(VISIBLE_CLASS);
        observer.unobserve(entry.target);
      });
    },
    { rootMargin: '0px 0px -8% 0px' },
  );

  const watchPending = (): void => {
    document.querySelectorAll(PENDING_SELECTOR).forEach((element) => observer.observe(element));
  };

  watchPending();
  // As páginas dinâmicas re-renderizam #app; novos elementos também precisam ser observados.
  const app = document.getElementById('app');
  if (app) new MutationObserver(watchPending).observe(app, { childList: true, subtree: true });
}

export function initScrollReveal(): void {
  if (supportsScrollTimeline()) return;
  if ('IntersectionObserver' in window) observeOnScroll();
  else showAllImmediately();
}

/**
 * Entrada escalonada para [data-reveal] (funciona em qualquer navegador).
 * Filhos com [data-reveal-item] entram em sequência; o atraso vem de --i, definido aqui.
 */
const STAGGER_SELECTOR = '[data-reveal]';
const STAGGER_ITEM_SELECTOR = '[data-reveal-item]';
const IN_CLASS = 'is-in';

export function initStaggerReveal(): void {
  const targets = document.querySelectorAll<HTMLElement>(STAGGER_SELECTOR);
  targets.forEach((target) => {
    target.querySelectorAll<HTMLElement>(STAGGER_ITEM_SELECTOR).forEach((item, index) => {
      item.style.setProperty('--i', String(Math.min(index, 8)));
    });
  });

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || !('IntersectionObserver' in window)) {
    targets.forEach((target) => target.classList.add(IN_CLASS));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add(IN_CLASS);
        observer.unobserve(entry.target);
      });
    },
    { rootMargin: '0px 0px -12% 0px', threshold: 0.05 },
  );
  targets.forEach((target) => observer.observe(target));
}
