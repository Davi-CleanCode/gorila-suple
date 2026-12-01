/**
 * Carrossel de produtos. A rolagem e o encaixe são CSS puro (funciona sem JS e no toque);
 * aqui só ficam as setas, a barra de progresso e o estado de início/fim.
 * Usa delegação de eventos porque as páginas dinâmicas re-renderizam o carrossel.
 */
const CAROUSEL = '[data-carousel]';
const TRACK = '[data-carousel-track]';
const PREV = '[data-carousel-prev]';
const NEXT = '[data-carousel-next]';
const PROGRESS = '[data-carousel-progress]';

/** Tolerância em px para arredondamentos de subpixel ao detectar início/fim. */
const EDGE_TOLERANCE_PX = 2;

type Direction = -1 | 1;

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Largura de um "passo": quantos cards inteiros cabem na área visível. */
function pageWidth(track: HTMLElement): number {
  const firstCard = track.firstElementChild;
  if (!(firstCard instanceof HTMLElement)) return track.clientWidth;

  const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
  const step = firstCard.offsetWidth + gap;
  const cardsPerPage = Math.max(1, Math.floor((track.clientWidth + gap) / step));
  return cardsPerPage * step;
}

function scrollPage(track: HTMLElement, direction: Direction): void {
  track.scrollBy({ left: direction * pageWidth(track), behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
}

function syncCarousel(carousel: Element): void {
  const track = carousel.querySelector<HTMLElement>(TRACK);
  if (!track) return;

  const { scrollLeft, scrollWidth, clientWidth } = track;
  const scrollable = scrollWidth - clientWidth > EDGE_TOLERANCE_PX;
  carousel.setAttribute('data-scrollable', String(scrollable));

  const prev = carousel.querySelector<HTMLButtonElement>(PREV);
  const next = carousel.querySelector<HTMLButtonElement>(NEXT);
  if (prev) prev.disabled = scrollLeft <= EDGE_TOLERANCE_PX;
  if (next) next.disabled = scrollLeft + clientWidth >= scrollWidth - EDGE_TOLERANCE_PX;

  const progress = carousel.querySelector<HTMLElement>(PROGRESS);
  if (progress && scrollWidth > 0 && clientWidth > 0) {
    progress.style.setProperty('--carousel-size', String(clientWidth / scrollWidth));
    progress.style.setProperty('--carousel-offset', String(scrollLeft / clientWidth));
  }
}

function syncAll(): void {
  document.querySelectorAll(CAROUSEL).forEach(syncCarousel);
}

/** Agrupa várias chamadas no mesmo frame (scroll e resize disparam muitas vezes). */
function onNextFrame(task: () => void): () => void {
  let scheduled = false;
  return () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      task();
    });
  };
}

function handleArrowClick(event: MouseEvent): void {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest(`${PREV},${NEXT}`);
  const track = button?.closest(CAROUSEL)?.querySelector<HTMLElement>(TRACK);
  if (!button || !track) return;
  scrollPage(track, button.matches(PREV) ? -1 : 1);
}

export function initCarousels(): void {
  const scheduleSync = onNextFrame(syncAll);

  document.addEventListener('click', handleArrowClick);
  // "scroll" não sobe na árvore; na fase de captura dá para ouvir todas as trilhas de uma vez.
  document.addEventListener(
    'scroll',
    (event) => {
      if (event.target instanceof Element && event.target.matches(TRACK)) scheduleSync();
    },
    { capture: true, passive: true },
  );
  window.addEventListener('resize', scheduleSync, { passive: true });

  const app = document.getElementById('app');
  if (app) new MutationObserver(scheduleSync).observe(app, { childList: true, subtree: true });

  syncAll();
}
