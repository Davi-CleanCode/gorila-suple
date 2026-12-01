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
