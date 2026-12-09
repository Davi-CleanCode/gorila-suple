/**
 * Minha conta (/conta): entrar com Google, ver os pedidos e salvar os dados de entrega,
 * que preenchem o carrinho na próxima compra. Sem conta, a pessoa continua podendo comprar.
 */
import { cents, formatBRL } from '../shared/money';
import { currentAccount, loadOrders, loadProfile, loginWithGoogle, logout, saveProfile, type AccountOrder, type CustomerProfile } from '../shared/account';

type Child = Node | string | null | undefined | false;

function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, string | boolean | undefined> = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === false) continue;
    if (key === 'class') el.className = String(value);
    else el.setAttribute(key, value === true ? '' : value);
  }
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    el.append(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return el;
}

const brl = (v: number): string => formatBRL(cents(v));
const STATUS: Record<string, string> = {
  pendente: 'Aguardando pagamento',
  pago: 'Pagamento aprovado',
  separado: 'Em separação',
  enviado: 'Saiu para entrega',
  entregue: 'Entregue',
  cancelado: 'Cancelado',
};
const date = (iso: string): string => new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'America/Sao_Paulo' }).format(new Date(iso));
const digits = (v: string): string => v.replace(/\D/g, '');
function formatPhone(v: string): string {
  const d = digits(v).slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}
const formatCep = (v: string): string => {
  const d = digits(v).slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
};

const GOOGLE_ICON = (): SVGSVGElement => {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 48 48');
  svg.setAttribute('width', '20');
  svg.setAttribute('height', '20');
  svg.setAttribute('aria-hidden', 'true');
  [
    ['#FFC107', 'M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z'],
    ['#FF3D00', 'M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z'],
    ['#4CAF50', 'M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z'],
    ['#1976D2', 'M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z'],
  ].forEach(([fill, d]) => {
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('fill', fill!);
    path.setAttribute('d', d!);
    svg.append(path);
  });
  return svg;
};

function googleButton(): HTMLButtonElement {
  const b = h('button', { type: 'button', class: 'ac-google' }, GOOGLE_ICON(), 'Continuar com Google');
  b.addEventListener('click', () => loginWithGoogle('/conta'));
  return b;
}

function renderLoggedOut(root: HTMLElement, note = ''): void {
  root.replaceChildren(
    h(
      'section',
      { class: 'co-wrap ac-login' },
      h('h1', { class: 'co-h1' }, 'Minha conta'),
      h('p', { class: 'co-lede' }, 'Entre com o Google para salvar seu endereço, comprar mais rápido e acompanhar seus pedidos.'),
      note ? h('p', { class: 'co-error', role: 'alert' }, note) : null,
      googleButton(),
      h('p', { class: 'co-meta' }, 'Não quer criar conta? Tudo bem: dá para comprar direto pelo carrinho.'),
    ),
  );
}

function orderCard(o: AccountOrder): HTMLElement {
  return h(
    'li',
    { class: 'ac-order' },
    h('div', { class: 'ac-order-top' }, h('strong', {}, o.id), h('span', { class: `ac-badge ac-badge--${o.status}` }, STATUS[o.status] ?? o.status)),
    h('span', { class: 'co-meta' }, date(o.created_at)),
    h('span', {}, o.order_items.map((i) => `${i.qty}x ${i.name}`).join(', ')),
    h('span', { class: 'ac-order-total' }, `Total ${brl(o.total)}`),
  );
}

function profileForm(profile: CustomerProfile | null, fallbackName: string): HTMLFormElement {
  const p: CustomerProfile = profile ?? { name: fallbackName, phone: '', cep: '', street: '', number: '', complement: '', district: '' };
  const input = (name: keyof CustomerProfile, label: string, attrs: Record<string, string | boolean> = {}): HTMLElement =>
    h('div', { class: 'co-field' }, h('label', { class: 'co-label', for: `ac-${name}` }, label), h('input', { id: `ac-${name}`, name, value: p[name], ...attrs }));
  const status = h('p', { class: 'co-meta', role: 'status' });
  const form = h(
    'form',
    { class: 'co-form ac-form', novalidate: true },
    h('h2', { class: 'co-h2' }, 'Dados de entrega'),
    h('p', { class: 'co-meta' }, 'Usamos para preencher o carrinho. Ficam guardados só na sua conta.'),
    input('name', 'Nome e sobrenome', { autocomplete: 'name', maxlength: '80' }),
    input('phone', 'WhatsApp com DDD', { type: 'tel', autocomplete: 'tel-national', inputmode: 'tel', maxlength: '16', value: formatPhone(p.phone) }),
    input('cep', 'CEP', { inputmode: 'numeric', autocomplete: 'postal-code', maxlength: '9', value: formatCep(p.cep) }),
    input('street', 'Rua', { autocomplete: 'address-line1', maxlength: '120' }),
    h('div', { class: 'co-two' }, input('number', 'Número', { maxlength: '12', inputmode: 'numeric' }), input('complement', 'Complemento', { maxlength: '60' })),
    input('district', 'Bairro', { autocomplete: 'address-level3', maxlength: '60' }),
    h('button', { type: 'submit', class: 'co-btn' }, 'Salvar dados'),
    status,
  );
  const phone = form.querySelector<HTMLInputElement>('#ac-phone')!;
  phone.addEventListener('input', () => (phone.value = formatPhone(phone.value)));
  const cep = form.querySelector<HTMLInputElement>('#ac-cep')!;
  cep.addEventListener('input', async () => {
    cep.value = formatCep(cep.value);
    if (digits(cep.value).length !== 8) return;
    try {
      const r = await fetch(`/api/frete?cep=${digits(cep.value)}&subtotal=0`);
      const data = (await r.json()) as { address?: { street?: string; district?: string } };
      const street = form.querySelector<HTMLInputElement>('#ac-street')!;
      const district = form.querySelector<HTMLInputElement>('#ac-district')!;
      if (data.address?.street && !street.value) street.value = data.address.street;
      if (data.address?.district && !district.value) district.value = data.address.district;
      if (r.status === 422) status.textContent = 'Por enquanto entregamos só na capital e no Alto Tietê.';
    } catch {
      /* preenche à mão */
    }
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const v = (name: string): string => String(new FormData(form).get(name) ?? '').trim();
    status.textContent = 'Salvando…';
    try {
      await saveProfile({
        name: v('name').slice(0, 120),
        phone: digits(v('phone')).slice(0, 11),
        cep: digits(v('cep')).slice(0, 8),
        street: v('street').slice(0, 160),
        number: v('number').slice(0, 20),
        complement: v('complement').slice(0, 80),
        district: v('district').slice(0, 80),
      });
      status.textContent = 'Dados salvos. Eles vão aparecer preenchidos no carrinho.';
    } catch {
      status.textContent = 'Não foi possível salvar. Confira os campos e tente de novo.';
    }
  });
  return form;
}

async function render(root: HTMLElement): Promise<void> {
  const account = currentAccount();
  const error = new URLSearchParams(location.search).get('error_description');
  if (!account) {
    renderLoggedOut(root, error ? 'Não foi possível entrar com o Google. Tente de novo.' : '');
    return;
  }
  const out = h('button', { type: 'button', class: 'co-link ac-out' }, 'Sair');
  out.addEventListener('click', () => {
    logout();
    renderLoggedOut(root);
  });
  const avatar = account.avatar ? h('img', { class: 'ac-avatar', src: account.avatar, alt: '', width: '56', height: '56', referrerpolicy: 'no-referrer' }) : h('span', { class: 'ac-avatar ac-avatar--empty' }, (account.name || account.email).slice(0, 1).toUpperCase());
  const ordersBox = h('section', { class: 'ac-orders', 'aria-labelledby': 'ac-orders-t' }, h('h2', { class: 'co-h2', id: 'ac-orders-t' }, 'Meus pedidos'), h('p', { class: 'co-meta' }, 'Carregando…'));
  const formBox = h('div', { class: 'co-summary ac-panel' }, h('p', { class: 'co-meta' }, 'Carregando…'));
  root.replaceChildren(
    h(
      'section',
      { class: 'co-wrap' },
      h('div', { class: 'ac-head' }, avatar, h('div', {}, h('h1', { class: 'co-h1 ac-h1' }, account.name ? `Olá, ${account.name.split(' ')[0]}` : 'Minha conta'), h('p', { class: 'co-meta' }, account.email)), out),
      h('div', { class: 'ac-grid' }, ordersBox, formBox),
    ),
  );
  const [orders, profile] = await Promise.allSettled([loadOrders(), loadProfile()]);
  if (!currentAccount()) return renderLoggedOut(root, 'Sua sessão expirou. Entre de novo.');
  const list = orders.status === 'fulfilled' ? orders.value : [];
  ordersBox.replaceChildren(
    h('h2', { class: 'co-h2', id: 'ac-orders-t' }, 'Meus pedidos'),
    list.length
      ? h('ul', { class: 'ac-order-list' }, ...list.map(orderCard))
      : h('p', { class: 'co-meta' }, orders.status === 'rejected' ? 'Não foi possível carregar seus pedidos agora.' : 'Você ainda não tem pedidos nesta conta. As compras feitas com este e-mail aparecem aqui.'),
    h('a', { class: 'co-btn ac-shop', href: 'index.html#produtos' }, 'Ver produtos'),
  );
  formBox.replaceChildren(profileForm(profile.status === 'fulfilled' ? profile.value : null, account.name));
}

const root = document.getElementById('conta-root');
if (root) void render(root);
