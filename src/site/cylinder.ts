/**
 * Carrossel em cilindro 3D para o catálogo da Home.
 * Os cards visíveis (sem [hidden]) são distribuídos em volta de um cilindro; girar = trocar o card da frente.
 * Controles: setas, teclado (← →), arrastar com mouse/dedo e clique no card lateral.
 * Sem JS, o catálogo continua em grade (a classe .cyl-on só entra aqui).
 */
const ROOT = '[data-cylinder]';
const RING = '[data-cylinder-ring]';
const ITEM = '[data-cat]';
const PREV = '[data-cyl-prev]';
const NEXT = '[data-cyl-next]';
const COUNT = '[data-cyl-count]';
const ON_CLASS = 'cyl-on';
const FRONT_CLASS = 'is-front';
const AUTOPLAY_MS = 4500;
const DRAG_STEP_PX = 70;

interface CylinderState {
  root: HTMLElement;
  ring: HTMLElement;
  index: number;
  radius: number;
  step: number;
  items: HTMLElement[];
  timer: number | undefined;
  userTouched: boolean;
  /** true quando os cards fecham a volta completa; false quando formam só um arco (catálogo pequeno). */
  loop: boolean;
  /** Seção que gira o cilindro conforme a rolagem da página (null = controle manual). */
  scrollSection: HTMLElement | null;
}

function cardWidth(root: HTMLElement): number {
  const w = root.clientWidth;
  if (w < 560) return Math.min(250, Math.round(w * 0.64));
  if (w >= 1100 && window.innerHeight >= 840) return 330;
  return 290;
}

function visibleItems(ring: HTMLElement): HTMLElement[] {
  return Array.from(ring.querySelectorAll<HTMLElement>(ITEM)).filter((item) => !item.hidden);
}

function render(state: CylinderState): void {
  const { ring, items, step, radius } = state;
  const n = items.length;
  ring.style.transform = `translateZ(${-radius}px) rotateY(${-state.index * step}deg)`;

  items.forEach((item, i) => {
    // Distância angular até a frente, normalizada para -180..180
    let delta = state.loop ? ((((i - state.index) * step) % 360) + 540) % 360 - 180 : (i - state.index) * step;
    if (n === 1) delta = 0;
    const isFront = Math.abs(delta) < step / 2;
    item.classList.toggle(FRONT_CLASS, isFront);
    if (state.scrollSection && step > 0) {
      // Na rolagem, o próximo produto vai surgindo e os anteriores somem aos poucos
      const steps = delta / step;
      const fade = steps > 0 ? 1 - Math.max(0, steps - 0.15) / 1.1 : 1 - Math.max(0, -steps - 0.6) / 1.4;
      item.style.opacity = String(Math.max(0, Math.min(1, fade)));
    } else {
      item.style.opacity = String(Math.max(0, 1 - Math.abs(delta) / 110));
    }
    // Só o card da frente recebe foco pelo teclado
    item.querySelectorAll<HTMLElement>('a,button').forEach((el) => {
      if (isFront) el.removeAttribute('tabindex');
      else el.setAttribute('tabindex', '-1');
    });
    item.setAttribute('aria-hidden', String(!isFront));
  });

  const count = state.root.querySelector<HTMLElement>(COUNT);
  const shown = Math.round(state.index);
  if (count) count.textContent = n ? `${(((shown % n) + n) % n) + 1} / ${n}` : '0 / 0';
}

function layout(state: CylinderState, resetIndex: boolean): void {
  const { root, ring } = state;
  const width = cardWidth(root);
  const items = visibleItems(ring);
  const n = items.length;
  state.items = items;
  // Ângulo fixo entre cards: com poucos produtos vira um arco de cilindro (laterais bem visíveis)
  const maxStep = root.clientWidth < 560 ? 40 : 34;
  state.loop = !state.scrollSection && n > 1 && 360 / n <= maxStep;
  state.step = n > 1 ? Math.min(360 / n, maxStep) : 0;
  if (resetIndex) state.index = 0;

  ring.querySelectorAll<HTMLElement>(ITEM).forEach((item) => {
    item.style.width = `${width}px`;
    item.style.transform = '';
  });

  // Raio para os cards encostarem lado a lado, com um respiro
  const gap = 24;
  state.radius = n <= 1 ? 0 : (width / 2 + gap / 2) / Math.tan((state.step * Math.PI) / 360);

  let height = 0;
  items.forEach((item, i) => {
    height = Math.max(height, item.offsetHeight);
    item.style.transform = `rotateY(${i * state.step}deg) translateZ(${state.radius}px)`;
  });
  ring.style.width = `${width}px`;
  ring.style.height = `${height}px`;
  root.style.setProperty('--cyl-h', `${height}px`);
  if (state.scrollSection) {
    state.scrollSection.style.setProperty('--n', String(Math.max(1, n)));
    const header = document.querySelector('header');
    state.scrollSection.style.setProperty('--hd-h', `${header ? header.offsetHeight : 0}px`);
    syncWithScroll(state);
  }
  render(state);
}

/** Converte a posição de rolagem dentro da seção em posição do cilindro (0 → primeiro, 1 → último). */
function scrollRange(section: HTMLElement): number {
  return Math.max(1, section.offsetHeight - window.innerHeight);
}

function syncWithScroll(state: CylinderState): void {
  const section = state.scrollSection;
  if (!section) return;
  const n = state.items.length;
  const progress = Math.min(1, Math.max(0, -section.getBoundingClientRect().top / scrollRange(section)));
  state.index = n > 1 ? progress * (n - 1) : 0;
}

function scrollToIndex(state: CylinderState, target: number): void {
  const section = state.scrollSection;
  const n = state.items.length;
  if (!section || n < 2) return;
  const index = Math.max(0, Math.min(n - 1, target));
  const top = section.getBoundingClientRect().top + window.scrollY + (index / (n - 1)) * scrollRange(section);
  window.scrollTo({ top, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

function go(state: CylinderState, delta: number): void {
  const n = state.items.length;
  if (n < 2) return;
  if (state.scrollSection) {
    scrollToIndex(state, Math.round(state.index) + delta);
    return;
  }
  state.index = state.loop ? state.index + delta : Math.max(0, Math.min(n - 1, state.index + delta));
  render(state);
}

function stopAutoplay(state: CylinderState): void {
  state.userTouched = true;
  if (state.timer !== undefined) window.clearInterval(state.timer);
  state.timer = undefined;
}

function startAutoplay(state: CylinderState): void {
  if (state.scrollSection) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  state.timer = window.setInterval(() => {
    if (state.userTouched || document.visibilityState !== 'visible') return;
    const atEnd = !state.loop && state.index >= state.items.length - 1;
    if (atEnd) {
      state.index = 0;
      render(state);
    } else go(state, 1);
  }, AUTOPLAY_MS);
}

function bindDrag(state: CylinderState): void {
  const { root } = state;
  let startX = 0;
  let dragging = false;
  let moved = false;

  root.addEventListener('pointerdown', (event) => {
    if (state.scrollSection) return;
    if ((event.target as Element).closest(`${PREV},${NEXT}`)) return;
    dragging = true;
    moved = false;
    startX = event.clientX;
  });
  root.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const dx = event.clientX - startX;
    if (Math.abs(dx) >= DRAG_STEP_PX) {
      stopAutoplay(state);
      go(state, dx < 0 ? 1 : -1);
      startX = event.clientX;
      moved = true;
    }
  });
  const end = (): void => {
    dragging = false;
  };
  root.addEventListener('pointerup', end);
  root.addEventListener('pointercancel', end);
  root.addEventListener('pointerleave', end);

  // Depois de arrastar, não abre o link; clique em card lateral gira até ele
  root.addEventListener(
    'click',
    (event) => {
      if (moved) {
        event.preventDefault();
        event.stopPropagation();
        moved = false;
        return;
      }
      const item = (event.target as Element).closest<HTMLElement>(ITEM);
      if (!item || item.classList.contains(FRONT_CLASS)) return;
      event.preventDefault();
      stopAutoplay(state);
      const i = state.items.indexOf(item);
      if (i < 0) return;
      const n = state.items.length;
      if (state.scrollSection) {
        scrollToIndex(state, i);
        return;
      }
      const current = ((state.index % n) + n) % n;
      let delta = i - current;
      if (state.loop) {
        if (delta > n / 2) delta -= n;
        if (delta < -n / 2) delta += n;
      }
      go(state, delta);
    },
    true,
  );
}

function initOne(root: HTMLElement): void {
  const ring = root.querySelector<HTMLElement>(RING);
  if (!ring) return;
  root.classList.add(ON_CLASS);
  const scrollSection = root.closest<HTMLElement>('[data-cylinder-scroll]');
  if (scrollSection) scrollSection.classList.add('cyl-scroll-on');
  const state: CylinderState = { root, ring, index: 0, radius: 0, step: 0, items: [], timer: undefined, userTouched: false, loop: true, scrollSection };

  layout(state, true);
  root.querySelector(PREV)?.addEventListener('click', () => {
    stopAutoplay(state);
    go(state, -1);
  });
  root.querySelector(NEXT)?.addEventListener('click', () => {
    stopAutoplay(state);
    go(state, 1);
  });
  root.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') {
      stopAutoplay(state);
      go(state, -1);
    } else if (event.key === 'ArrowRight') {
      stopAutoplay(state);
      go(state, 1);
    }
  });
  root.addEventListener('mouseenter', () => stopAutoplay(state));
  bindDrag(state);

  // Filtro/busca mudam o [hidden] dos cards: remonta o cilindro
  new MutationObserver(() => layout(state, true)).observe(ring, { attributes: true, attributeFilter: ['hidden'], subtree: true, childList: true });
  let resizeFrame = 0;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(() => layout(state, false));
  });
  document.fonts?.ready.then(() => layout(state, false));
  if (scrollSection) {
    let scrollFrame = 0;
    window.addEventListener(
      'scroll',
      () => {
        cancelAnimationFrame(scrollFrame);
        scrollFrame = requestAnimationFrame(() => {
          syncWithScroll(state);
          render(state);
        });
      },
      { passive: true },
    );
  }
  startAutoplay(state);
}

export function initCylinders(): void {
  document.querySelectorAll<HTMLElement>(ROOT).forEach(initOne);
}
