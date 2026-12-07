/**
 * Efeitos de rolagem da Home: cada seção [data-scrub] recebe --p (0 a 1) conforme a rolagem,
 * e o CSS (assets/fx.css) faz o resto. Também: cabeçalho em pílula, números que contam e brilho que segue o cursor.
 * Com "reduzir movimento", nada disso roda e as seções aparecem no estado final.
 */
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

function progress(section: HTMLElement): number {
  const rect = section.getBoundingClientRect();
  const vh = window.innerHeight;
  switch (section.dataset.scrub) {
    case 'hero':
      return -rect.top / Math.max(1, rect.height * 0.9);
    case 'pin':
      return -rect.top / Math.max(1, rect.height - vh);
    default:
      return (vh - rect.top) / Math.max(1, vh + rect.height);
  }
}

function initScrub(): void {
  const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-scrub]'));
  const header = document.documentElement;
  let frame = 0;
  const update = (): void => {
    frame = 0;
    header.classList.toggle('hdr-float', window.scrollY > 140);
    if (reduce.matches) return;
    for (const section of sections) {
      const rect = section.getBoundingClientRect();
      if (rect.bottom < -200 || rect.top > window.innerHeight + 200) continue;
      const p = Math.min(1, Math.max(0, progress(section)));
      section.style.setProperty('--p', p.toFixed(4));
    }
  };
  const schedule = (): void => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  update();
}

function format(value: number, decimals: number): string {
  return value.toLocaleString('pt-BR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

/** Números [data-count-from/to] contam quando aparecem na tela. */
function initCounters(): void {
  const nodes = Array.from(document.querySelectorAll<HTMLElement>('[data-count-to]'));
  if (!nodes.length || reduce.matches || !('IntersectionObserver' in window)) return;
  const run = (el: HTMLElement): void => {
    const from = Number(el.dataset.countFrom ?? 0);
    const to = Number(el.dataset.countTo ?? 0);
    const decimals = Number(el.dataset.countDecimals ?? 0);
    const prefix = el.dataset.countPrefix ?? '';
    const suffix = el.dataset.countSuffix ?? '';
    const start = performance.now();
    const duration = 1400;
    const step = (now: number): void => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = `${prefix}${format(from + (to - from) * eased, decimals)}${suffix}`;
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        io.unobserve(entry.target);
        run(entry.target as HTMLElement);
      });
    },
    { threshold: 0.6 },
  );
  nodes.forEach((el) => io.observe(el));
}

/** Brilho que acompanha o cursor nos cards [data-glow]. */
function initGlow(): void {
  document.querySelectorAll<HTMLElement>('[data-glow]').forEach((card) => {
    card.addEventListener('pointermove', (event) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${event.clientX - rect.left}px`);
      card.style.setProperty('--my', `${event.clientY - rect.top}px`);
    });
  });
}

export function initScrollFx(): void {
  if (!document.querySelector('[data-scrub], [data-count-to], [data-glow]')) return;
  initScrub();
  initCounters();
  initGlow();
}
