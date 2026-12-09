/**
 * Menu lateral "Compre por categoria": abre pelo "Todos os produtos" do cabeçalho e pelo botão de menu do celular.
 * Montado aqui (igual em todas as páginas), sem innerHTML.
 */
const COMMUNITY_URL = 'https://chat.whatsapp.com/G61d4XzN63wAC1IecRwwFD';
const onHome = (): boolean => Boolean(document.querySelector('[data-catalog]'));
const homeLink = (hash: string): string => (onHome() ? hash : `index.html${hash}`);

const CATEGORIES: readonly { label: string; hash: string; image: string }[] = [
  { label: 'Pré-treino', hash: '#produtos-pre-treino', image: 'assets/produtos/bope-black-skull-300g.webp' },
  { label: 'Proteínas', hash: '#produtos-proteina', image: 'assets/produtos/whey-synthesize-907g.webp' },
  { label: 'Creatina', hash: '#produtos-creatina', image: 'assets/produtos/creatina-hardcore-300g.webp' },
  { label: 'Barras de proteína', hash: '#produtos-barras', image: 'assets/produtos/protein-crisp-bar.webp' },
];

function el<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, ...children: (Node | string)[]): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
  node.append(...children);
  return node;
}

let drawer: HTMLDialogElement | null = null;
let lastTrigger: HTMLElement | null = null;

function build(): HTMLDialogElement {
  const close = el('button', { type: 'button', class: 'dw-close', 'aria-label': 'Fechar menu' }, '×');
  const dialog = el(
    'dialog',
    { class: 'dw', 'aria-labelledby': 'dw-title' },
    el(
      'div',
      { class: 'dw-in' },
      el('div', { class: 'dw-head' }, el('h2', { id: 'dw-title' }, 'Compre por categoria'), close),
      el(
        'ul',
        { class: 'dw-cats' },
        ...CATEGORIES.map((c) =>
          el('li', {}, el('a', { href: homeLink(c.hash), class: 'dw-cat' }, el('span', { class: 'dw-ring' }, el('img', { src: c.image, alt: '', width: '56', height: '56' })), el('span', {}, c.label))),
        ),
      ),
      el(
        'ul',
        { class: 'dw-links' },
        el('li', {}, el('a', { href: homeLink('#produtos') }, 'Todos os produtos')),
        el('li', {}, el('a', { href: 'kits.html', class: 'dw-hot' }, 'Kits e promoções')),
        el('li', {}, el('a', { href: 'treinos.html' }, 'Treinos')),
        el('li', {}, el('a', { href: 'conta.html' }, 'Minha conta')),
        el('li', {}, el('a', { href: 'carrinho.html' }, 'Carrinho')),
      ),
      el('a', { class: 'dw-community', href: COMMUNITY_URL, target: '_blank', rel: 'noopener' }, el('strong', {}, 'Final Form Community'), el('span', {}, 'Cupons e promoções no WhatsApp')),
    ),
  );
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close(); // clique fora do painel
    if (event.target instanceof Element && event.target.closest('a')) dialog.close();
  });
  dialog.addEventListener('close', () => {
    document.documentElement.classList.remove('dw-open');
    lastTrigger?.focus();
  });
  document.body.append(dialog);
  return dialog;
}

function open(trigger: HTMLElement): void {
  drawer ??= build();
  lastTrigger = trigger;
  document.documentElement.classList.add('dw-open');
  drawer.showModal();
}

export function initDrawer(): void {
  document.addEventListener('click', (event) => {
    const trigger = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-drawer], [data-menu]') : null;
    if (!trigger || typeof HTMLDialogElement !== 'function') return;
    event.preventDefault();
    event.stopPropagation();
    open(trigger);
  }, true);
}
