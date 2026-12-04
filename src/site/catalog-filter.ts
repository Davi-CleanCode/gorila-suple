/**
 * Busca do cabeçalho e filtro por categoria do catálogo da Home.
 * - Em outras páginas o formulário de busca faz GET para index.html?q=..., e a Home aplica ao carregar.
 * - Links de categoria usam #produtos-<categoria> (ex.: #produtos-creatina).
 */
const CATALOG = '[data-catalog]';
const CARD = '[data-cat]';
const CHIP = '[data-filter]';
const COUNT = '[data-catalog-count]';
const EMPTY = '[data-catalog-empty]';
const SEARCH_FORM = 'form[data-search]';
const HASH_PREFIX = '#produtos-';
const ALL = 'todos';

function normalize(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

function catalog(): HTMLElement | null {
  return document.querySelector<HTMLElement>(CATALOG);
}

let current = { category: ALL, query: '' };

function apply(category: string, query: string): void {
  const root = catalog();
  if (!root) return;
  current = { category, query };
  const q = normalize(query);
  let visible = 0;

  root.querySelectorAll<HTMLElement>(CARD).forEach((card) => {
    const inCategory = category === ALL || card.dataset.cat === category;
    const matches = !q || normalize(card.textContent ?? '').includes(q);
    const show = inCategory && matches && card.dataset.off !== '1'; // data-off: escondido no painel
    card.hidden = !show;
    if (show) visible += 1;
  });

  document.querySelectorAll<HTMLElement>(CHIP).forEach((chip) => {
    chip.setAttribute('aria-pressed', String(chip.dataset.filter === category && !q));
  });

  const count = document.querySelector<HTMLElement>(COUNT);
  if (count) {
    count.textContent = q
      ? `${visible} resultado${visible === 1 ? '' : 's'} para "${query.trim()}"`
      : `${visible} produto${visible === 1 ? '' : 's'}`;
  }
  const empty = document.querySelector<HTMLElement>(EMPTY);
  if (empty) empty.hidden = visible > 0;
}

function scrollToCatalog(): void {
  const section = document.getElementById('produtos');
  if (section) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function categoryFromHash(): string | null {
  return location.hash.startsWith(HASH_PREFIX) ? location.hash.slice(HASH_PREFIX.length) : null;
}

function syncSearchInputs(query: string): void {
  document.querySelectorAll<HTMLInputElement>(`${SEARCH_FORM} input[name="q"]`).forEach((input) => {
    input.value = query;
  });
}

/** Reaplica o filtro atual (ex.: depois que o painel adiciona ou esconde produtos). */
export function refreshCatalogFilter(): void {
  apply(current.category, current.query);
}

export function initCatalogFilter(): void {
  // Busca: na Home filtra sem recarregar; nas outras páginas o GET leva para a Home.
  document.addEventListener('submit', (event) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || !form.matches(SEARCH_FORM) || !catalog()) return;
    event.preventDefault();
    const query = String(new FormData(form).get('q') ?? '');
    history.replaceState(null, '', query ? `?q=${encodeURIComponent(query)}#produtos` : '#produtos');
    syncSearchInputs(query);
    apply(ALL, query);
    scrollToCatalog();
  });

  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const chip = event.target.closest<HTMLElement>(CHIP);
    if (!chip || !chip.dataset.filter) return;
    syncSearchInputs('');
    history.replaceState(null, '', chip.dataset.filter === ALL ? '#produtos' : `${HASH_PREFIX}${chip.dataset.filter}`);
    apply(chip.dataset.filter, '');
  });

  window.addEventListener('hashchange', () => {
    const category = categoryFromHash();
    if (category && catalog()) {
      syncSearchInputs('');
      apply(category, '');
      scrollToCatalog();
    }
  });

  if (!catalog()) return;
  const query = new URLSearchParams(location.search).get('q') ?? '';
  const category = categoryFromHash();
  if (query || category) {
    syncSearchInputs(query);
    apply(query ? ALL : (category ?? ALL), query);
    scrollToCatalog();
  } else {
    apply(ALL, '');
  }
}
