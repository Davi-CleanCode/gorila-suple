/**
 * Painel interno da Final Form (/admin): pedidos e notas, estoque, embalagens, caixa e contas.
 * Dados no Supabase; só e-mails cadastrados como admin conseguem ler ou gravar.
 */
import { ApiError, auth, db, syncMercadoPago, uploadProductPhoto } from './api';
import { addDays, dateBR, dateTimeBR, field, h, money, moneyInput, openDialog, parseMoney, select, toast, today, val, type Child } from './ui';

// ---------- Tipos ----------
interface Product { id: string; name: string; brand: string; kind: 'product' | 'kit'; price: number; cost: number; stock: number; min_stock: number; active: boolean; site_status: 'venda' | 'esgotado' | 'oculto'; auto_sold_out: boolean; description: string; category: string; image_url: string }
interface KitComponent { kit_id: string; product_id: string; qty: number }
interface Packaging { id: number; name: string; unit: string; stock: number; min_stock: number; unit_cost: number; active: boolean }
interface OrderItem { id: number; order_id: string; product_id: string | null; name: string; qty: number; unit_price: number }
interface Order {
  id: string; source: string; mp_payment_id: number | null; status: Status; payment_status: string | null; payment_method: string | null;
  customer_name: string; customer_email: string; customer_phone: string; address: string; region: string;
  subtotal: number; shipping: number; discount: number; total: number; fee: number; net: number;
  paid_at: string | null; release_at: string | null; nf_status: 'pendente' | 'emitida' | 'dispensada'; nf_number: string; nf_key: string; nf_url: string;
  notes: string; created_at: string; order_items?: OrderItem[];
}
interface Account { id: number; name: string; active: boolean }
interface Bill { id: number; type: 'pagar' | 'receber'; description: string; category: string; party: string; amount: number; due_date: string; status: 'aberto' | 'pago' | 'cancelado'; paid_at: string | null; account_id: number | null; order_id: string | null }
interface CashMove { id: number; account_id: number; direction: 'entrada' | 'saida'; amount: number; category: string; description: string; date: string; order_id: string | null }
interface StockMove { id: number; product_id: string; qty: number; kind: string; unit_cost: number | null; order_id: string | null; lot: string; expires_at: string | null; note: string; created_at: string }

type Status = 'pendente' | 'pago' | 'separado' | 'enviado' | 'entregue' | 'cancelado';
type View = 'inicio' | 'pedidos' | 'estoque' | 'embalagens' | 'caixa' | 'contas';

const STATUS_LABEL: Record<Status, string> = { pendente: 'Aguardando pagamento', pago: 'Pago · separar', separado: 'Separado', enviado: 'Saiu para entrega', entregue: 'Entregue', cancelado: 'Cancelado' };
const NEXT: Partial<Record<Status, [Status, string]>> = { pago: ['separado', 'Marcar como separado'], separado: ['enviado', 'Saiu para entrega'], enviado: ['entregue', 'Marcar como entregue'] };
const SOURCE_LABEL: Record<string, string> = { site: 'Site', whatsapp: 'WhatsApp', balcao: 'Balcão', instagram: 'Instagram', outro: 'Outro' };
const METHOD_LABEL: Record<string, string> = { pix: 'Pix', credit_card: 'Cartão de crédito', debit_card: 'Cartão de débito', account_money: 'Saldo MP', dinheiro: 'Dinheiro', cartao: 'Cartão' };
const BILL_CATEGORIES = ['Fornecedor', 'Embalagens', 'Frete/Motoboy', 'Anúncios', 'Taxas', 'Impostos (DAS)', 'Ferramentas', 'Vendas', 'Outros'] as const;

const NAV: readonly [View, string][] = [
  ['inicio', 'Início'], ['pedidos', 'Pedidos'], ['estoque', 'Estoque'], ['embalagens', 'Embalagens'], ['caixa', 'Caixa'], ['contas', 'Contas'],
];

// ---------- Estado ----------
const state = {
  view: 'inicio' as View,
  products: [] as Product[],
  kits: [] as KitComponent[],
  packaging: [] as Packaging[],
  accounts: [] as Account[],
  orderFilter: 'abertos' as string,
  billType: 'pagar' as 'pagar' | 'receber',
  billFilter: 'aberto' as string,
  cashMonth: today().slice(0, 7),
  synced: false,
};

const root = document.getElementById('admin-root')!;
const main = h('main', { class: 'ad-main', id: 'conteudo', tabindex: '-1' });

const productName = (id: string | null): string => state.products.find((p) => p.id === id)?.name ?? id ?? '—';
const accountName = (id: number | null): string => state.accounts.find((a) => a.id === id)?.name ?? '—';
const accountOptions = (): [string, string][] => state.accounts.filter((a) => a.active).map((a) => [String(a.id), a.name]);
const waLink = (phone: string, text = ''): string => {
  let d = phone.replace(/\D/g, '');
  if (d.length === 10 || d.length === 11) d = `55${d}`;
  return `https://wa.me/${d}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
};

function kitAvailable(kitId: string): number {
  const parts = state.kits.filter((k) => k.kit_id === kitId);
  if (!parts.length) return 0;
  return Math.max(0, Math.min(...parts.map((c) => Math.floor((state.products.find((p) => p.id === c.product_id)?.stock ?? 0) / c.qty))));
}

function fail(e: unknown): void {
  if (e instanceof ApiError && e.status === 401) {
    renderLogin('Sua sessão expirou. Entre de novo.');
    return;
  }
  toast(e instanceof Error ? e.message : 'Algo deu errado.', 'erro');
}

async function loadBase(): Promise<void> {
  const [products, kits, packaging, accounts] = await Promise.all([
    db.select<Product>('products', 'order=kind.asc,name.asc'),
    db.select<KitComponent>('kit_components'),
    db.select<Packaging>('packaging', 'order=name.asc'),
    db.select<Account>('accounts', 'order=id.asc'),
  ]);
  Object.assign(state, { products, kits, packaging, accounts });
}

// ---------- Login ----------
function renderLogin(message = ''): void {
  const msg = h('p', { class: message ? 'ad-form-error' : 'ad-muted', role: 'status' }, message || 'Acesso restrito à equipe da Final Form.');
  let mode: 'entrar' | 'criar' = 'entrar';
  const email = h('input', { type: 'email', name: 'email', required: true, autocomplete: 'username', value: 'finalform.suple@gmail.com' });
  const pass = h('input', { type: 'password', name: 'password', required: true, minlength: '8', autocomplete: 'current-password' });
  const submit = h('button', { class: 'ad-btn ad-btn--wide', type: 'submit' }, 'Entrar');
  const toggle = h('button', { class: 'ad-link', type: 'button' }, 'Primeiro acesso? Criar senha');
  const forgot = h('button', { class: 'ad-link', type: 'button' }, 'Esqueci a senha');
  toggle.addEventListener('click', () => {
    mode = mode === 'entrar' ? 'criar' : 'entrar';
    submit.textContent = mode === 'entrar' ? 'Entrar' : 'Criar acesso';
    toggle.textContent = mode === 'entrar' ? 'Primeiro acesso? Criar senha' : 'Já tenho senha';
    pass.setAttribute('autocomplete', mode === 'entrar' ? 'current-password' : 'new-password');
  });
  forgot.addEventListener('click', async () => {
    if (!email.value) return void (msg.textContent = 'Digite o e-mail primeiro.');
    try {
      await auth.recover(email.value.trim());
      msg.className = 'ad-muted';
      msg.textContent = 'Se o e-mail estiver cadastrado, chega um link para criar uma senha nova.';
    } catch (e) {
      msg.className = 'ad-form-error';
      msg.textContent = e instanceof Error ? e.message : 'Não foi possível enviar.';
    }
  });
  const form = h(
    'form',
    { class: 'ad-login-card' },
    h('img', { src: 'assets/logo-emblem.png', alt: '', width: '56', height: '44' }),
    h('h1', {}, 'Painel Final Form'),
    msg,
    field('E-mail', email),
    field('Senha', pass, 'Mínimo de 8 caracteres.'),
    submit,
    h('div', { class: 'ad-login-links' }, toggle, forgot),
  );
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    submit.disabled = true;
    msg.className = 'ad-muted';
    try {
      if (mode === 'criar') {
        const logged = await auth.signUp(email.value.trim().toLowerCase(), pass.value);
        if (!logged) {
          msg.textContent = 'Acesso criado. Abra o e-mail de confirmação que o Supabase enviou, clique no link e depois volte aqui para entrar.';
          return;
        }
      } else {
        await auth.signIn(email.value.trim().toLowerCase(), pass.value);
      }
      await start();
    } catch (err) {
      msg.className = 'ad-form-error';
      const text = err instanceof Error ? err.message : '';
      msg.textContent = /invalid login/i.test(text) ? 'E-mail ou senha incorretos.' : /not confirmed/i.test(text) ? 'Confirme o e-mail pelo link que o Supabase enviou.' : /already registered/i.test(text) ? 'Esse e-mail já tem acesso. Use "Já tenho senha".' : text || 'Não foi possível entrar.';
    } finally {
      submit.disabled = false;
    }
  });
  root.replaceChildren(h('div', { class: 'ad-login' }, form));
}

// ---------- Estrutura ----------
function renderShell(): void {
  const nav = h(
    'nav',
    { class: 'ad-nav', 'aria-label': 'Seções do painel' },
    ...NAV.map(([view, label]) =>
      h('button', { type: 'button', class: 'ad-nav-btn', 'data-view': view, 'aria-current': state.view === view ? 'page' : undefined, onclick: () => go(view) }, label),
    ),
  );
  const side = h(
    'aside',
    { class: 'ad-side' },
    h('a', { href: 'index.html', class: 'ad-brand', 'aria-label': 'Ver a loja' }, h('img', { src: 'assets/logo-emblem.png', alt: '', width: '40', height: '32' }), h('span', {}, 'Painel')),
    nav,
    h('div', { class: 'ad-side-foot' }, h('span', { class: 'ad-muted' }, auth.email), h('button', { type: 'button', class: 'ad-link', onclick: () => { auth.signOut(); renderLogin(); } }, 'Sair')),
  );
  root.replaceChildren(h('div', { class: 'ad-app' }, side, main));
}

function go(view: View): void {
  state.view = view;
  document.querySelectorAll<HTMLButtonElement>('.ad-nav-btn').forEach((b) => (b.dataset.view === view ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  history.replaceState(null, '', `#${view}`);
  void render();
}

async function render(): Promise<void> {
  main.replaceChildren(h('p', { class: 'ad-muted ad-loading' }, 'Carregando…'));
  try {
    const views: Record<View, () => Promise<Node>> = { inicio: viewHome, pedidos: viewOrders, estoque: viewStock, embalagens: viewPackaging, caixa: viewCash, contas: viewBills };
    main.replaceChildren(await views[state.view]());
    main.focus({ preventScroll: true });
  } catch (e) {
    main.replaceChildren(h('p', { class: 'ad-form-error' }, 'Não foi possível carregar esta seção.'));
    fail(e);
  }
}

function pageHead(title: string, ...actions: Child[]): HTMLElement {
  return h('header', { class: 'ad-head' }, h('h1', {}, title), h('div', { class: 'ad-head-actions' }, ...actions));
}

function badge(status: string): HTMLElement {
  return h('span', { class: `ad-badge ad-badge--${status}` }, STATUS_LABEL[status as Status] ?? status);
}

async function runSync(button?: HTMLButtonElement): Promise<void> {
  if (button) {
    button.disabled = true;
    button.textContent = 'Buscando…';
  }
  try {
    const r = await syncMercadoPago();
    state.synced = true;
    await loadBase();
    toast(r.pedidos ? `${r.pedidos} pagamento(s) do Mercado Pago atualizados.` : 'Nenhum pagamento novo no Mercado Pago.');
    await render();
  } catch (e) {
    fail(e);
  } finally {
    if (button) {
      button.disabled = false;
      button.textContent = 'Buscar no Mercado Pago';
    }
  }
}

// ---------- Início ----------
async function viewHome(): Promise<Node> {
  const t = today();
  const month = `${t.slice(0, 7)}-01`;
  const [orders, bills, moves] = await Promise.all([
    db.select<Order>('orders', `select=id,status,total,net,created_at,customer_name,order_items(name,qty)&created_at=gte.${month}T00:00:00-03:00&order=created_at.desc`),
    db.select<Bill>('bills', 'status=eq.aberto&order=due_date.asc'),
    db.select<CashMove>('cash_moves', 'select=account_id,direction,amount'),
  ]);
  const valid = orders.filter((o) => o.status !== 'cancelado' && o.status !== 'pendente');
  const sales = (list: Order[]): number => list.reduce((s, o) => s + o.total, 0);
  const todays = valid.filter((o) => dateBR(o.created_at) === dateBR(t));
  const toShip = orders.filter((o) => o.status === 'pago' || o.status === 'separado');
  const receive = bills.filter((b) => b.type === 'receber');
  const pay = bills.filter((b) => b.type === 'pagar');
  const payWeek = pay.filter((b) => b.due_date <= addDays(t, 7));
  const balance = moves.reduce((s, m) => s + (m.direction === 'entrada' ? m.amount : -m.amount), 0);
  const lowStock = state.products.filter((p) => p.kind === 'product' && p.active && p.stock <= p.min_stock);
  const lowPack = state.packaging.filter((p) => p.active && p.stock <= p.min_stock);

  const kpi = (label: string, value: string, note: string, warn = false): HTMLElement =>
    h('div', { class: warn ? 'ad-kpi is-warn' : 'ad-kpi' }, h('span', {}, label), h('strong', {}, value), h('small', {}, note));

  const syncBtn = h('button', { type: 'button', class: 'ad-btn ad-btn--ghost' }, 'Buscar no Mercado Pago');
  syncBtn.addEventListener('click', () => void runSync(syncBtn));

  return h(
    'div',
    {},
    pageHead('Início', syncBtn, h('button', { type: 'button', class: 'ad-btn', onclick: () => manualOrderDialog() }, 'Nova venda')),
    h(
      'section',
      { class: 'ad-kpis', 'aria-label': 'Resumo' },
      kpi('Vendas hoje', money(sales(todays)), `${todays.length} pedido(s)`),
      kpi('Vendas no mês', money(sales(valid)), `${valid.length} pedido(s)`),
      kpi('Saldo em caixa', money(balance), 'Todas as contas'),
      kpi('A receber', money(receive.reduce((s, b) => s + b.amount, 0)), `${receive.length} conta(s) em aberto`),
      kpi('A pagar em 7 dias', money(payWeek.reduce((s, b) => s + b.amount, 0)), `${payWeek.length} conta(s)`, payWeek.some((b) => b.due_date < t)),
    ),
    h(
      'div',
      { class: 'ad-cols' },
      h(
        'section',
        { class: 'ad-card' },
        h('h2', {}, `Para separar e entregar (${toShip.length})`),
        toShip.length
          ? h('ul', { class: 'ad-list' }, ...toShip.map((o) => h('li', {}, h('button', { type: 'button', class: 'ad-row-btn', onclick: () => void orderDialog(o.id) }, h('strong', {}, o.customer_name || o.id), h('span', { class: 'ad-muted' }, (o.order_items ?? []).map((i) => `${i.qty}x ${i.name}`).join(', ')), badge(o.status)))))
          : h('p', { class: 'ad-muted' }, 'Nenhum pedido esperando.'),
      ),
      h(
        'section',
        { class: 'ad-card' },
        h('h2', {}, 'Repor'),
        lowStock.length || lowPack.length
          ? h('ul', { class: 'ad-list' }, ...lowStock.map((p) => h('li', { class: 'ad-line' }, h('span', {}, p.name), h('strong', { class: p.stock <= 0 ? 'ad-neg' : '' }, `${p.stock} un`))), ...lowPack.map((p) => h('li', { class: 'ad-line' }, h('span', {}, p.name), h('strong', { class: p.stock <= 0 ? 'ad-neg' : '' }, `${p.stock} ${p.unit}`))))
          : h('p', { class: 'ad-muted' }, 'Estoque e embalagens acima do mínimo.'),
        h('h2', { class: 'ad-mt' }, 'Contas vencendo'),
        payWeek.length
          ? h('ul', { class: 'ad-list' }, ...payWeek.map((b) => h('li', { class: 'ad-line' }, h('span', {}, `${dateBR(b.due_date)} · ${b.description}`), h('strong', { class: b.due_date < t ? 'ad-neg' : '' }, money(b.amount)))))
          : h('p', { class: 'ad-muted' }, 'Nada a pagar nos próximos 7 dias.'),
      ),
    ),
  );
}

// ---------- Pedidos ----------
const ORDER_FILTERS: [string, string, string][] = [
  ['abertos', 'Em aberto', 'status=in.(pendente,pago,separado,enviado)'],
  ['pago', 'Para separar', 'status=eq.pago'],
  ['nota', 'Sem nota', 'nf_status=eq.pendente&status=in.(pago,separado,enviado,entregue)'],
  ['entregue', 'Entregues', 'status=eq.entregue'],
  ['cancelado', 'Cancelados', 'status=eq.cancelado'],
  ['todos', 'Todos', ''],
];

async function viewOrders(): Promise<Node> {
  const filter = ORDER_FILTERS.find((f) => f[0] === state.orderFilter) ?? ORDER_FILTERS[0]!;
  const orders = await db.select<Order>('orders', `select=*,order_items(*)&order=created_at.desc&limit=200${filter[2] ? `&${filter[2]}` : ''}`);
  const syncBtn = h('button', { type: 'button', class: 'ad-btn ad-btn--ghost' }, 'Buscar no Mercado Pago');
  syncBtn.addEventListener('click', () => void runSync(syncBtn));
  return h(
    'div',
    {},
    pageHead('Pedidos', syncBtn, h('button', { type: 'button', class: 'ad-btn', onclick: () => manualOrderDialog() }, 'Nova venda')),
    h('div', { class: 'ad-chips', role: 'group', 'aria-label': 'Filtrar pedidos' }, ...ORDER_FILTERS.map(([key, label]) => h('button', { type: 'button', class: 'ad-chip', 'aria-pressed': String(state.orderFilter === key), onclick: () => { state.orderFilter = key; void render(); } }, label))),
    orders.length
      ? h(
          'div',
          { class: 'ad-table-wrap' },
          h(
            'table',
            { class: 'ad-table ad-table--orders' },
            h('thead', {}, h('tr', {}, h('th', {}, 'Pedido'), h('th', {}, 'Cliente'), h('th', {}, 'Itens'), h('th', { class: 'num' }, 'Total'), h('th', {}, 'Status'), h('th', {}, 'Nota'))),
            h(
              'tbody',
              {},
              ...orders.map((o) =>
                h(
                  'tr',
                  { class: 'ad-click', tabindex: '0', onclick: () => void orderDialog(o.id), onkeydown: (e: Event) => { if ((e as KeyboardEvent).key === 'Enter') void orderDialog(o.id); } },
                  h('td', {}, h('strong', {}, o.id), h('small', { class: 'ad-muted ad-block' }, `${dateTimeBR(o.created_at)} · ${SOURCE_LABEL[o.source] ?? o.source}`)),
                  h('td', {}, o.customer_name || '—', h('small', { class: 'ad-muted ad-block' }, o.region)),
                  h('td', {}, (o.order_items ?? []).map((i) => `${i.qty}x ${i.name}`).join(', ')),
                  h('td', { class: 'num' }, money(o.total)),
                  h('td', {}, badge(o.status)),
                  h('td', {}, o.nf_status === 'emitida' ? `Nº ${o.nf_number || '—'}` : o.nf_status === 'dispensada' ? 'Dispensada' : h('span', { class: 'ad-warn' }, 'Pendente')),
                ),
              ),
            ),
          ),
        )
      : h('p', { class: 'ad-empty' }, state.synced ? 'Nenhum pedido neste filtro.' : 'Nenhum pedido neste filtro. Toque em "Buscar no Mercado Pago" para trazer as vendas do site.'),
  );
}

async function orderDialog(id: string): Promise<void> {
  let order: Order | undefined;
  try {
    [order] = await db.select<Order>('orders', `select=*,order_items(*)&id=eq.${encodeURIComponent(id)}`);
  } catch (e) {
    return fail(e);
  }
  if (!order) return;
  const o = order;
  const next = NEXT[o.status];
  const dialogRef: { d?: HTMLDialogElement } = {};
  const reload = async (): Promise<void> => {
    dialogRef.d?.close();
    dialogRef.d?.remove();
    await loadBase();
    await render();
    await orderDialog(id);
  };
  const setStatus = async (status: Status): Promise<void> => {
    if (status === 'cancelado' && !confirmInline(cancelBtn, 'Toque de novo para cancelar')) return;
    try {
      await db.rpc('set_order_status', { p_order: o.id, p_status: status });
      toast(status === 'cancelado' ? 'Pedido cancelado. O estoque voltou.' : `Pedido: ${STATUS_LABEL[status]}.`);
      await reload();
    } catch (e) {
      fail(e);
    }
  };
  const cancelBtn = h('button', { type: 'button', class: 'ad-btn ad-btn--danger' }, 'Cancelar pedido');
  cancelBtn.addEventListener('click', () => void setStatus('cancelado'));

  // Embalagem usada
  const packSel = select('pack', state.packaging.filter((p) => p.active).map((p) => [String(p.id), `${p.name} (${p.stock} ${p.unit})`]));
  const packQty = h('input', { type: 'number', name: 'packqty', min: '1', value: '1', inputmode: 'numeric', class: 'ad-qty' });
  const packBtn = h('button', { type: 'button', class: 'ad-btn ad-btn--ghost' }, 'Registrar uso');
  packBtn.addEventListener('click', async () => {
    const qty = Math.max(1, parseInt(packQty.value, 10) || 1);
    try {
      await db.insert('packaging_moves', { packaging_id: Number(packSel.value), qty: -qty, kind: 'uso', order_id: o.id });
      toast('Embalagem baixada do estoque.');
      await loadBase();
      packSel.replaceChildren(...state.packaging.filter((p) => p.active).map((p) => h('option', { value: String(p.id) }, `${p.name} (${p.stock} ${p.unit})`)));
    } catch (e) {
      fail(e);
    }
  });

  // Nota fiscal
  const nfStatus = select('nf_status', [['pendente', 'Pendente'], ['emitida', 'Emitida'], ['dispensada', 'Dispensada']], o.nf_status);
  const nfNumber = h('input', { name: 'nf_number', value: o.nf_number, inputmode: 'numeric', placeholder: 'Ex.: 123' });
  const nfKey = h('input', { name: 'nf_key', value: o.nf_key, inputmode: 'numeric', maxlength: '60', placeholder: '44 dígitos' });
  const nfUrl = h('input', { name: 'nf_url', type: 'url', value: o.nf_url, placeholder: 'https://…' });
  const notes = h('textarea', { name: 'notes', rows: '2' }, o.notes);
  const saveNf = h('button', { type: 'button', class: 'ad-btn ad-btn--ghost' }, 'Salvar nota e observações');
  saveNf.addEventListener('click', async () => {
    try {
      await db.update('orders', `id=eq.${encodeURIComponent(o.id)}`, { nf_status: nfStatus.value, nf_number: nfNumber.value.trim(), nf_key: nfKey.value.replace(/\D/g, ''), nf_url: nfUrl.value.trim(), notes: notes.value.trim() });
      toast('Pedido atualizado.');
      await render();
    } catch (e) {
      fail(e);
    }
  });

  const items = o.order_items ?? [];
  const customerMsg = `Olá, ${o.customer_name.split(' ')[0] || ''}! Aqui é da Final Form. Seu pedido ${o.id} `;
  const body: Node[] = [
    h('div', { class: 'ad-order-top' }, badge(o.status), h('span', { class: 'ad-muted' }, `${SOURCE_LABEL[o.source] ?? o.source} · ${dateTimeBR(o.created_at)}`)),
    h(
      'div',
      { class: 'ad-actions' },
      next ? h('button', { type: 'button', class: 'ad-btn', onclick: () => void setStatus(next[0]) }, next[1]) : null,
      o.status === 'pendente' ? h('button', { type: 'button', class: 'ad-btn', onclick: () => void setStatus('pago') }, 'Confirmar pagamento') : null,
      o.customer_phone ? h('a', { class: 'ad-btn ad-btn--wa', href: waLink(o.customer_phone, customerMsg), target: '_blank', rel: 'noopener' }, 'WhatsApp do cliente') : null,
      o.status !== 'cancelado' ? cancelBtn : null,
    ),
    h(
      'section',
      { class: 'ad-sub' },
      h('h3', {}, 'Itens'),
      h('ul', { class: 'ad-list' }, ...items.map((i) => h('li', { class: 'ad-line' }, h('span', {}, `${i.qty}x ${i.name}`), h('span', {}, money(i.qty * i.unit_price))))),
      h('div', { class: 'ad-line' }, h('span', {}, 'Frete'), h('span', {}, o.shipping ? money(o.shipping) : 'Grátis')),
      o.discount ? h('div', { class: 'ad-line' }, h('span', {}, 'Desconto'), h('span', {}, `− ${money(o.discount)}`)) : null,
      h('div', { class: 'ad-line ad-total' }, h('span', {}, 'Total'), h('strong', {}, money(o.total))),
      o.fee ? h('div', { class: 'ad-line ad-muted' }, h('span', {}, 'Taxas do Mercado Pago'), h('span', {}, `− ${money(o.fee)}`)) : null,
      o.net && o.net !== o.total ? h('div', { class: 'ad-line' }, h('span', {}, 'Você recebe'), h('strong', {}, money(o.net))) : null,
      o.release_at ? h('p', { class: 'ad-muted' }, `Dinheiro liberado em ${dateBR(o.release_at)}`) : null,
    ),
    h(
      'section',
      { class: 'ad-sub' },
      h('h3', {}, 'Cliente e entrega'),
      h('p', {}, o.customer_name || '—', h('br'), o.customer_phone ? `WhatsApp ${o.customer_phone}` : '', o.customer_email ? ` · ${o.customer_email}` : ''),
      h('p', {}, o.address || 'Sem endereço', o.region ? h('small', { class: 'ad-muted ad-block' }, o.region) : null),
      o.payment_method ? h('p', { class: 'ad-muted' }, `Pagamento: ${METHOD_LABEL[o.payment_method] ?? o.payment_method}${o.mp_payment_id ? ` · MP ${o.mp_payment_id}` : ''}`) : null,
    ),
    h('section', { class: 'ad-sub' }, h('h3', {}, 'Embalagem usada'), h('div', { class: 'ad-inline' }, packSel, packQty, packBtn)),
    h(
      'section',
      { class: 'ad-sub' },
      h('h3', {}, 'Nota fiscal'),
      h('div', { class: 'ad-grid2' }, field('Situação', nfStatus), field('Número', nfNumber), field('Chave de acesso', nfKey), field('Link do PDF (DANFE)', nfUrl)),
      field('Observações', notes),
      saveNf,
    ),
  ];
  dialogRef.d = openDialog(`Pedido ${o.id}`, body, null);
}

/** Pede um segundo toque antes de uma ação que não dá para desfazer pelo painel. */
function confirmInline(button: HTMLButtonElement, text: string): boolean {
  if (button.dataset.armed === '1') return true;
  button.dataset.armed = '1';
  const old = button.textContent ?? '';
  button.textContent = text;
  window.setTimeout(() => {
    button.dataset.armed = '';
    button.textContent = old;
  }, 4000);
  return false;
}

function manualOrderDialog(): void {
  const sellable = state.products.filter((p) => p.active);
  const lines = h('div', { class: 'ad-lines' });
  const totalOut = h('strong', {}, money(0));
  const shipping = h('input', { name: 'shipping', inputmode: 'decimal', placeholder: '0,00' });
  const discount = h('input', { name: 'discount', inputmode: 'decimal', placeholder: '0,00' });
  const recalc = (): void => {
    let sum = 0;
    lines.querySelectorAll<HTMLElement>('.ad-line-item').forEach((row) => {
      const id = row.querySelector('select')!.value;
      const qty = parseInt(row.querySelector<HTMLInputElement>('input[name=qty]')!.value, 10) || 0;
      const price = parseMoney(row.querySelector<HTMLInputElement>('input[name=price]')!.value);
      sum += qty * (Number.isNaN(price) ? (state.products.find((p) => p.id === id)?.price ?? 0) : price);
    });
    sum += (parseMoney(shipping.value) || 0) - (parseMoney(discount.value) || 0);
    totalOut.textContent = money(Math.max(0, sum));
  };
  const addLine = (): void => {
    const sel = select('product', sellable.map((p) => [p.id, `${p.name} · ${money(p.price)}`]));
    const qty = h('input', { type: 'number', name: 'qty', min: '1', value: '1', inputmode: 'numeric', class: 'ad-qty', 'aria-label': 'Quantidade' });
    const price = h('input', { name: 'price', inputmode: 'decimal', placeholder: moneyInput(sellable[0]?.price ?? 0), 'aria-label': 'Preço unitário (vazio = preço da loja)' });
    sel.addEventListener('change', () => {
      price.placeholder = moneyInput(state.products.find((p) => p.id === sel.value)?.price ?? 0);
      recalc();
    });
    const remove = h('button', { type: 'button', class: 'ad-icon-btn', 'aria-label': 'Remover item' }, '×');
    const row = h('div', { class: 'ad-line-item' }, sel, qty, price, remove);
    remove.addEventListener('click', () => {
      row.remove();
      recalc();
    });
    [qty, price].forEach((i) => i.addEventListener('input', recalc));
    lines.append(row);
    recalc();
  };
  addLine();
  [shipping, discount].forEach((i) => i.addEventListener('input', recalc));
  const paid = select('paid', [['1', 'Já pago'], ['0', 'Vai pagar depois']]);
  const account = select('account', accountOptions(), String(state.accounts.find((a) => a.name === 'Dinheiro')?.id ?? ''));
  const due = h('input', { type: 'date', name: 'due', value: today() });
  const dueField = field('Vencimento', due);
  dueField.hidden = true;
  paid.addEventListener('change', () => (dueField.hidden = paid.value === '1'));

  openDialog(
    'Nova venda',
    [
      h('div', { class: 'ad-grid2' }, field('Canal', select('source', [['whatsapp', 'WhatsApp'], ['instagram', 'Instagram'], ['balcao', 'Balcão'], ['outro', 'Outro']])), field('Cliente', h('input', { name: 'customer', autocomplete: 'off' }))),
      h('div', { class: 'ad-grid2' }, field('WhatsApp do cliente', h('input', { name: 'phone', inputmode: 'tel', placeholder: '11 9…' })), field('Endereço de entrega', h('input', { name: 'address' }))),
      h('h3', {}, 'Itens'),
      h('p', { class: 'ad-muted ad-small' }, 'Deixe o preço vazio para usar o preço da loja.'),
      lines,
      h('button', { type: 'button', class: 'ad-link', onclick: addLine }, '+ Adicionar item'),
      h('div', { class: 'ad-grid2' }, field('Frete (R$)', shipping), field('Desconto (R$)', discount)),
      h('div', { class: 'ad-grid2' }, field('Pagamento', paid), field('Forma', select('method', [['pix', 'Pix'], ['dinheiro', 'Dinheiro'], ['cartao', 'Cartão']]))),
      h('div', { class: 'ad-grid2' }, field('Entra na conta', account), dueField),
      h('div', { class: 'ad-line ad-total' }, h('span', {}, 'Total'), totalOut),
    ],
    'Registrar venda',
    async (form) => {
      const items = [...lines.querySelectorAll<HTMLElement>('.ad-line-item')].map((row) => {
        const priceText = row.querySelector<HTMLInputElement>('input[name=price]')!.value;
        const price = parseMoney(priceText);
        return { product_id: row.querySelector('select')!.value, qty: Math.max(1, parseInt(row.querySelector<HTMLInputElement>('input[name=qty]')!.value, 10) || 1), ...(Number.isNaN(price) ? {} : { unit_price: price }) };
      });
      if (!items.length) throw new Error('Adicione pelo menos um item.');
      const id = await db.rpc<string>('create_manual_order', {
        p: {
          source: val(form, 'source'), customer_name: val(form, 'customer'), customer_phone: val(form, 'phone'), address: val(form, 'address'),
          items, shipping: parseMoney(shipping.value) || 0, discount: parseMoney(discount.value) || 0,
          paid: paid.value === '1', method: val(form, 'method'), account_id: account.value, due_date: due.value,
        },
      });
      toast(`Venda ${id} registrada.`);
      await loadBase();
      await render();
      return true;
    },
  );
}

// ---------- Estoque ----------
function siteLabel(p: Product): HTMLElement {
  if (p.site_status === 'oculto') return h('span', { class: 'ad-muted' }, 'Escondido');
  if (p.site_status === 'esgotado') return h('span', { class: 'ad-neg' }, 'Esgotado');
  if (p.kind === 'product' && p.auto_sold_out && p.stock <= 0) return h('span', { class: 'ad-neg' }, 'Esgotado (estoque)');
  if (p.kind === 'kit' && kitAvailable(p.id) <= 0 && state.kits.some((c) => c.kit_id === p.id && state.products.find((x) => x.id === c.product_id)?.auto_sold_out)) return h('span', { class: 'ad-warn' }, 'Pode esgotar');
  return h('span', { class: 'ad-pos' }, 'À venda');
}

async function viewStock(): Promise<Node> {
  const moves = await db.select<StockMove>('stock_moves', 'order=created_at.desc&limit=40');
  const products = state.products.filter((p) => p.kind === 'product');
  const kits = state.products.filter((p) => p.kind === 'kit');
  const value = products.reduce((s, p) => s + Math.max(0, p.stock) * p.cost, 0);
  const KIND: Record<string, string> = { entrada: 'Entrada', venda: 'Venda', ajuste: 'Ajuste', perda: 'Perda', devolucao: 'Devolução' };
  return h(
    'div',
    {},
    pageHead('Estoque', h('button', { type: 'button', class: 'ad-btn ad-btn--ghost', onclick: () => productDialog() }, 'Novo produto'), h('button', { type: 'button', class: 'ad-btn ad-btn--ghost', onclick: () => stockAdjustDialog() }, 'Ajuste ou perda'), h('button', { type: 'button', class: 'ad-btn', onclick: () => stockEntryDialog() }, 'Entrada de mercadoria')),
    h('p', { class: 'ad-muted' }, `Valor em estoque (pelo custo médio): ${money(value)}`),
    h(
      'div',
      { class: 'ad-table-wrap' },
      h(
        'table',
        { class: 'ad-table' },
        h('thead', {}, h('tr', {}, h('th', {}, 'Produto'), h('th', { class: 'num' }, 'Estoque'), h('th', { class: 'num' }, 'Mínimo'), h('th', { class: 'num' }, 'Custo médio'), h('th', { class: 'num' }, 'Preço'), h('th', { class: 'num' }, 'Margem'), h('th', {}, 'No site'), h('th', {}, ''))),
        h(
          'tbody',
          {},
          ...products.map((p) => {
            const margin = p.price && p.cost ? Math.round(((p.price - p.cost) / p.price) * 100) : null;
            return h(
              'tr',
              {},
              h('td', {}, h('div', { class: 'ad-prod' }, h('img', { class: 'ad-thumb', alt: '', src: p.image_url || 'assets/logo-emblem.png', loading: 'lazy' }), h('div', {}, h('strong', {}, p.name), h('small', { class: 'ad-muted ad-block' }, p.brand)))),
              h('td', { class: `num ${p.stock <= p.min_stock ? 'ad-neg' : ''}` }, String(p.stock)),
              h('td', { class: 'num' }, String(p.min_stock)),
              h('td', { class: 'num' }, p.cost ? money(p.cost) : '—'),
              h('td', { class: 'num' }, money(p.price)),
              h('td', { class: 'num' }, margin === null ? '—' : `${margin}%`),
              h('td', {}, siteLabel(p)),
              h('td', {}, h('button', { type: 'button', class: 'ad-link', onclick: () => productDialog(p) }, 'Editar')),
            );
          }),
          ...kits.map((k) => h('tr', { class: 'ad-kit' }, h('td', {}, h('strong', {}, k.name), h('small', { class: 'ad-muted ad-block' }, state.kits.filter((c) => c.kit_id === k.id).map((c) => `${c.qty}x ${productName(c.product_id)}`).join(' + '))), h('td', { class: 'num' }, `${kitAvailable(k.id)} montáveis`), h('td', {}, ''), h('td', {}, ''), h('td', { class: 'num' }, money(k.price)), h('td', {}, ''), h('td', {}, siteLabel(k)), h('td', {}, h('button', { type: 'button', class: 'ad-link', onclick: () => productDialog(k) }, 'Editar')))),
        ),
      ),
    ),
    h('h2', { class: 'ad-mt' }, 'Últimas movimentações'),
    moves.length
      ? h('ul', { class: 'ad-list ad-card' }, ...moves.map((m) => h('li', { class: 'ad-line' }, h('span', {}, `${dateTimeBR(m.created_at)} · ${KIND[m.kind] ?? m.kind} · ${productName(m.product_id)}${m.order_id ? ` · ${m.order_id}` : ''}${m.lot ? ` · lote ${m.lot}` : ''}${m.expires_at ? ` · val. ${dateBR(m.expires_at)}` : ''}${m.note ? ` · ${m.note}` : ''}`), h('strong', { class: m.qty < 0 ? 'ad-neg' : 'ad-pos' }, `${m.qty > 0 ? '+' : ''}${m.qty}`))))
      : h('p', { class: 'ad-empty' }, 'Nenhuma movimentação ainda. Registre a primeira entrada de mercadoria.'),
  );
}

function stockEntryDialog(): void {
  const products = state.products.filter((p) => p.kind === 'product');
  const rows = h('div', { class: 'ad-lines' });
  const addRow = (): void => {
    const remove = h('button', { type: 'button', class: 'ad-icon-btn', 'aria-label': 'Remover' }, '×');
    const row = h(
      'div',
      { class: 'ad-line-item ad-line-item--stock' },
      select('product', products.map((p) => [p.id, p.name])),
      h('input', { type: 'number', name: 'qty', min: '1', value: '1', class: 'ad-qty', inputmode: 'numeric', 'aria-label': 'Quantidade' }),
      h('input', { name: 'cost', inputmode: 'decimal', placeholder: 'Custo un.', 'aria-label': 'Custo unitário' }),
      h('input', { name: 'lot', placeholder: 'Lote', 'aria-label': 'Lote' }),
      h('input', { type: 'date', name: 'exp', 'aria-label': 'Validade' }),
      remove,
    );
    remove.addEventListener('click', () => row.remove());
    rows.append(row);
  };
  addRow();
  const createBill = select('bill', [['1', 'Sim, lançar conta a pagar'], ['0', 'Não (já pago ou lanço depois)']]);
  const due = h('input', { type: 'date', name: 'due', value: today() });
  openDialog(
    'Entrada de mercadoria',
    [
      field('Fornecedor', h('input', { name: 'supplier', value: 'N8 Distribuidora' })),
      h('p', { class: 'ad-muted ad-small' }, 'Produto · quantidade · custo unitário · lote · validade'),
      rows,
      h('button', { type: 'button', class: 'ad-link', onclick: addRow }, '+ Adicionar produto'),
      h('div', { class: 'ad-grid2' }, field('Lançar no contas a pagar?', createBill), field('Vencimento', due)),
    ],
    'Registrar entrada',
    async (form) => {
      const entries = [...rows.querySelectorAll<HTMLElement>('.ad-line-item')].map((row) => {
        const get = (n: string): string => row.querySelector<HTMLInputElement | HTMLSelectElement>(`[name=${n}]`)!.value.trim();
        const cost = parseMoney(get('cost'));
        if (Number.isNaN(cost) || cost <= 0) throw new Error('Informe o custo unitário de cada produto.');
        return { product_id: get('product'), qty: Math.max(1, parseInt(get('qty'), 10) || 1), kind: 'entrada', unit_cost: cost, lot: get('lot'), expires_at: get('exp') || null, note: val(form, 'supplier') };
      });
      if (!entries.length) throw new Error('Adicione pelo menos um produto.');
      await db.insert('stock_moves', entries);
      const total = entries.reduce((s, e) => s + e.qty * e.unit_cost, 0);
      if (createBill.value === '1') {
        await db.insert('bills', { type: 'pagar', description: `Compra de mercadoria${val(form, 'supplier') ? ` · ${val(form, 'supplier')}` : ''}`, category: 'Fornecedor', party: val(form, 'supplier'), amount: total, due_date: due.value || today() });
      }
      toast(`Entrada registrada: ${money(total)}.`);
      await loadBase();
      await render();
      return true;
    },
  );
}

function stockAdjustDialog(): void {
  const products = state.products.filter((p) => p.kind === 'product');
  openDialog(
    'Ajuste ou perda',
    [
      field('Produto', select('product', products.map((p) => [p.id, `${p.name} (${p.stock} un)`]))),
      h('div', { class: 'ad-grid2' }, field('Tipo', select('kind', [['perda', 'Perda (vencido, avariado)'], ['ajuste', 'Ajuste de contagem']])), field('Quantidade', h('input', { type: 'number', name: 'qty', required: true, inputmode: 'numeric' }), 'Use negativo para tirar. Perda sempre tira.')),
      field('Motivo', h('input', { name: 'note', placeholder: 'Ex.: lata amassada, contagem do mês' })),
    ],
    'Salvar',
    async (form) => {
      let qty = parseInt(val(form, 'qty'), 10);
      if (!qty) throw new Error('Informe a quantidade.');
      if (val(form, 'kind') === 'perda') qty = -Math.abs(qty);
      await db.insert('stock_moves', { product_id: val(form, 'product'), qty, kind: val(form, 'kind'), note: val(form, 'note') });
      toast('Estoque ajustado.');
      await loadBase();
      await render();
      return true;
    },
  );
}

const CATEGORY_OPTIONS: [string, string][] = [['pre-treino', 'Pré-treino'], ['proteina', 'Proteínas'], ['creatina', 'Creatina'], ['barras', 'Barras'], ['outros', 'Outros']];

function slugify(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30) || 'produto';
}

/** Cria (sem p) ou edita um produto. Produto novo aparece na Home do site com card igual aos outros. */
function productDialog(p?: Product): void {
  const isKit = p?.kind === 'kit';
  const status = select('site_status', [['venda', 'À venda'], ['esgotado', 'Esgotado'], ['oculto', 'Escondido do site']], p?.site_status ?? 'venda');
  const auto = h('input', { type: 'checkbox', name: 'auto', checked: p?.auto_sold_out ?? false, class: 'ad-check' });
  const photo = h('input', { type: 'file', name: 'photo', accept: 'image/jpeg,image/png,image/webp', class: 'ad-file' });
  const preview = h('img', { class: 'ad-photo', alt: '', src: p?.image_url || 'assets/logo-emblem.png' });
  photo.addEventListener('change', () => {
    const file = photo.files?.[0];
    if (file) preview.src = URL.createObjectURL(file);
  });
  const clearWhite = h('input', { type: 'checkbox', name: 'clearwhite', checked: true, class: 'ad-check' });
  const desc = h('input', { name: 'description', value: p?.description ?? '', maxlength: '140', placeholder: 'Ex.: 25 g de proteína por dose.' });
  openDialog(
    p ? p.name : 'Novo produto',
    [
      field('Nome no site', h('input', { name: 'name', value: p?.name ?? '', required: true, maxlength: '120', placeholder: 'Ex.: Whey Isolado 900g' })),
      isKit ? h('span') : h('div', { class: 'ad-grid2' }, field('Marca', h('input', { name: 'brand', value: p?.brand ?? '', maxlength: '60' })), field('Categoria', select('category', CATEGORY_OPTIONS, p?.category ?? 'proteina'))),
      isKit ? h('span') : field('Frase do card', desc, 'Uma linha curta, como nos outros cards.'),
      h('div', { class: 'ad-grid2' }, field('Preço de venda (R$)', h('input', { name: 'price', inputmode: 'decimal', value: p ? moneyInput(p.price) : '', required: true })), field('No site', status)),
      isKit ? h('p', { class: 'ad-muted ad-small' }, 'O kit esgota sozinho quando um dos produtos dele esgota.') : h('div', { class: 'ad-photo-row' }, preview, field('Foto do produto', photo, 'JPG, PNG ou WebP. Fundo transparente fica melhor.')),
      isKit ? h('span') : h('label', { class: 'ad-checkline' }, clearWhite, h('span', {}, 'Tirar o fundo branco da foto (para fotos de loja)')),
      isKit ? h('span') : h('label', { class: 'ad-checkline' }, auto, h('span', {}, 'Mostrar "Esgotado" sozinho quando o estoque chegar a zero')),
      isKit ? h('span') : h('div', { class: 'ad-grid2' }, field('Estoque mínimo', h('input', { type: 'number', name: 'min', min: '0', value: String(p?.min_stock ?? 2) })), p ? field('Custo médio (R$)', h('input', { name: 'cost', inputmode: 'decimal', value: moneyInput(p.cost) }), 'Calculado nas entradas.') : h('span')),
      h('p', { class: 'ad-muted ad-small' }, p ? 'As mudanças aparecem no site em até 1 minuto. Pedidos já pagos não mudam.' : 'O produto entra na Home, em "Todos os produtos", em até 1 minuto. O estoque começa em zero: registre a entrada depois.'),
    ],
    p ? 'Salvar' : 'Criar produto',
    async (form) => {
      const price = parseMoney(val(form, 'price'));
      if (Number.isNaN(price) || price <= 0) throw new Error('Preço inválido.');
      const name = val(form, 'name');
      if (name.length < 2) throw new Error('Dê um nome ao produto.');
      const id = p?.id ?? `${slugify(name)}-${Math.random().toString(36).slice(2, 6)}`;
      const patch: Record<string, unknown> = { name, price, site_status: status.value };
      if (!isKit) {
        Object.assign(patch, { brand: val(form, 'brand'), category: val(form, 'category'), description: val(form, 'description'), auto_sold_out: auto.checked, min_stock: Math.max(0, parseInt(val(form, 'min'), 10) || 0) });
        if (p) {
          const cost = parseMoney(val(form, 'cost'));
          if (!Number.isNaN(cost)) patch.cost = cost;
        }
        const file = photo.files?.[0];
        if (file) patch.image_url = await uploadProductPhoto(file, id, clearWhite.checked);
        else if (!p) throw new Error('Escolha uma foto para o card do produto.');
      }
      if (p) await db.update('products', `id=eq.${encodeURIComponent(p.id)}`, patch);
      else await db.insert('products', { id, kind: 'product', ...patch });
      toast(p ? 'Produto salvo. O site atualiza em até 1 minuto.' : 'Produto criado. Ele aparece no site em até 1 minuto.');
      await loadBase();
      await render();
      return true;
    },
  );
}

// ---------- Embalagens ----------
async function viewPackaging(): Promise<Node> {
  return h(
    'div',
    {},
    pageHead('Embalagens', h('button', { type: 'button', class: 'ad-btn ad-btn--ghost', onclick: () => packagingItemDialog() }, 'Novo item'), h('button', { type: 'button', class: 'ad-btn', onclick: () => packagingMoveDialog() }, 'Entrada ou ajuste')),
    h('p', { class: 'ad-muted' }, 'O uso por pedido é registrado dentro de cada pedido.'),
    h(
      'div',
      { class: 'ad-table-wrap' },
      h(
        'table',
        { class: 'ad-table' },
        h('thead', {}, h('tr', {}, h('th', {}, 'Item'), h('th', { class: 'num' }, 'Estoque'), h('th', { class: 'num' }, 'Mínimo'), h('th', { class: 'num' }, 'Custo un.'), h('th', {}, ''))),
        h(
          'tbody',
          {},
          ...state.packaging.filter((p) => p.active).map((p) =>
            h(
              'tr',
              {},
              h('td', {}, h('strong', {}, p.name)),
              h('td', { class: `num ${p.stock <= p.min_stock ? 'ad-neg' : ''}` }, `${p.stock} ${p.unit}`),
              h('td', { class: 'num' }, String(p.min_stock)),
              h('td', { class: 'num' }, p.unit_cost ? money(p.unit_cost) : '—'),
              h('td', {}, h('button', { type: 'button', class: 'ad-link', onclick: () => packagingItemDialog(p) }, 'Editar')),
            ),
          ),
        ),
      ),
    ),
  );
}

function packagingItemDialog(p?: Packaging): void {
  openDialog(
    p ? p.name : 'Novo item de embalagem',
    [
      field('Nome', h('input', { name: 'name', value: p?.name ?? '', required: true, placeholder: 'Ex.: Caixa 20x15x10' })),
      h('div', { class: 'ad-grid2' }, field('Unidade', h('input', { name: 'unit', value: p?.unit ?? 'un' })), field('Estoque mínimo', h('input', { type: 'number', name: 'min', min: '0', value: String(p?.min_stock ?? 10) }))),
      p ? field('Ativo', select('active', [['1', 'Sim'], ['0', 'Não (esconder)']], p.active ? '1' : '0')) : h('span'),
    ],
    'Salvar',
    async (form) => {
      const row = { name: val(form, 'name'), unit: val(form, 'unit') || 'un', min_stock: Math.max(0, parseInt(val(form, 'min'), 10) || 0), ...(p ? { active: val(form, 'active') === '1' } : {}) };
      if (!row.name) throw new Error('Dê um nome ao item.');
      if (p) await db.update('packaging', `id=eq.${p.id}`, row);
      else await db.insert('packaging', row);
      toast('Embalagem salva.');
      await loadBase();
      await render();
      return true;
    },
  );
}

function packagingMoveDialog(): void {
  const kind = select('kind', [['entrada', 'Entrada (compra)'], ['ajuste', 'Ajuste de contagem'], ['perda', 'Perda']]);
  const costField = field('Custo unitário (R$)', h('input', { name: 'cost', inputmode: 'decimal' }));
  const billField = field('Lançar no contas a pagar?', select('bill', [['0', 'Não'], ['1', 'Sim, vence hoje']]));
  kind.addEventListener('change', () => {
    costField.hidden = kind.value !== 'entrada';
    billField.hidden = kind.value !== 'entrada';
  });
  openDialog(
    'Entrada ou ajuste de embalagem',
    [
      field('Item', select('item', state.packaging.filter((p) => p.active).map((p) => [String(p.id), `${p.name} (${p.stock} ${p.unit})`]))),
      h('div', { class: 'ad-grid2' }, field('Tipo', kind), field('Quantidade', h('input', { type: 'number', name: 'qty', required: true, inputmode: 'numeric' }), 'No ajuste, negativo tira.')),
      h('div', { class: 'ad-grid2' }, costField, billField),
    ],
    'Salvar',
    async (form) => {
      let qty = parseInt(val(form, 'qty'), 10);
      if (!qty) throw new Error('Informe a quantidade.');
      const k = val(form, 'kind');
      if (k === 'entrada') qty = Math.abs(qty);
      if (k === 'perda') qty = -Math.abs(qty);
      const cost = parseMoney(val(form, 'cost'));
      const id = Number(val(form, 'item'));
      await db.insert('packaging_moves', { packaging_id: id, qty, kind: k, unit_cost: k === 'entrada' && !Number.isNaN(cost) ? cost : null });
      if (k === 'entrada' && val(form, 'bill') === '1' && !Number.isNaN(cost)) {
        const item = state.packaging.find((p) => p.id === id);
        await db.insert('bills', { type: 'pagar', description: `Embalagem · ${qty} ${item?.unit ?? 'un'} ${item?.name ?? ''}`, category: 'Embalagens', amount: qty * cost, due_date: today() });
      }
      toast('Embalagens atualizadas.');
      await loadBase();
      await render();
      return true;
    },
  );
}

// ---------- Caixa ----------
async function viewCash(): Promise<Node> {
  const [y, m] = state.cashMonth.split('-').map(Number) as [number, number];
  const start = `${state.cashMonth}-01`;
  const end = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;
  const [all, month] = await Promise.all([
    db.select<CashMove>('cash_moves', 'select=account_id,direction,amount'),
    db.select<CashMove>('cash_moves', `date=gte.${start}&date=lt.${end}&order=date.desc,id.desc`),
  ]);
  const balance = (accountId?: number): number => all.filter((x) => accountId === undefined || x.account_id === accountId).reduce((s, x) => s + (x.direction === 'entrada' ? x.amount : -x.amount), 0);
  const ins = month.filter((x) => x.direction === 'entrada').reduce((s, x) => s + x.amount, 0);
  const outs = month.filter((x) => x.direction === 'saida').reduce((s, x) => s + x.amount, 0);
  const monthInput = h('input', { type: 'month', value: state.cashMonth, 'aria-label': 'Mês' });
  monthInput.addEventListener('change', () => {
    if (monthInput.value) state.cashMonth = monthInput.value;
    void render();
  });
  return h(
    'div',
    {},
    pageHead('Caixa', monthInput, h('button', { type: 'button', class: 'ad-btn', onclick: () => cashDialog() }, 'Lançar movimento')),
    h(
      'section',
      { class: 'ad-kpis' },
      ...state.accounts.filter((a) => a.active).map((a) => h('div', { class: 'ad-kpi' }, h('span', {}, a.name), h('strong', { class: balance(a.id) < 0 ? 'ad-neg' : '' }, money(balance(a.id))), h('small', {}, 'Saldo'))),
      h('div', { class: 'ad-kpi' }, h('span', {}, 'Resultado do mês'), h('strong', { class: ins - outs < 0 ? 'ad-neg' : '' }, money(ins - outs)), h('small', {}, `Entradas ${money(ins)} · Saídas ${money(outs)}`)),
    ),
    month.length
      ? h(
          'div',
          { class: 'ad-table-wrap' },
          h(
            'table',
            { class: 'ad-table ad-table--cash' },
            h('thead', {}, h('tr', {}, h('th', {}, 'Data'), h('th', {}, 'Descrição'), h('th', {}, 'Categoria'), h('th', {}, 'Conta'), h('th', { class: 'num' }, 'Valor'))),
            h('tbody', {}, ...month.map((x) => h('tr', {}, h('td', {}, dateBR(x.date)), h('td', {}, x.description || '—'), h('td', {}, x.category), h('td', {}, accountName(x.account_id)), h('td', { class: `num ${x.direction === 'saida' ? 'ad-neg' : 'ad-pos'}` }, `${x.direction === 'saida' ? '− ' : '+ '}${money(x.amount)}`)))),
          ),
        )
      : h('p', { class: 'ad-empty' }, 'Nenhum movimento neste mês. Vendas pagas e contas baixadas entram aqui sozinhas.'),
  );
}

function cashDialog(): void {
  openDialog(
    'Lançar movimento',
    [
      h('div', { class: 'ad-grid2' }, field('Tipo', select('direction', [['saida', 'Saída'], ['entrada', 'Entrada']])), field('Valor (R$)', h('input', { name: 'amount', inputmode: 'decimal', required: true }))),
      h('div', { class: 'ad-grid2' }, field('Conta', select('account', accountOptions())), field('Data', h('input', { type: 'date', name: 'date', value: today() }))),
      h('div', { class: 'ad-grid2' }, field('Categoria', select('category', BILL_CATEGORIES.map((c) => [c, c]), 'Outros')), field('Descrição', h('input', { name: 'description', placeholder: 'Ex.: motoboy pedido FF-…' }))),
      h('p', { class: 'ad-muted ad-small' }, 'Transferência entre contas: lance uma saída numa conta e uma entrada na outra.'),
    ],
    'Lançar',
    async (form) => {
      const amount = parseMoney(val(form, 'amount'));
      if (Number.isNaN(amount) || amount <= 0) throw new Error('Valor inválido.');
      await db.insert('cash_moves', { direction: val(form, 'direction'), amount, account_id: Number(val(form, 'account')), date: val(form, 'date') || today(), category: val(form, 'category'), description: val(form, 'description') });
      toast('Movimento lançado.');
      await render();
      return true;
    },
  );
}

// ---------- Contas a pagar e a receber ----------
async function viewBills(): Promise<Node> {
  const t = today();
  const statusFilter = state.billFilter === 'todas' ? '' : `&status=eq.${state.billFilter}`;
  const bills = await db.select<Bill>('bills', `type=eq.${state.billType}${statusFilter}&order=${state.billFilter === 'pago' ? 'paid_at.desc' : 'due_date.asc'}&limit=300`);
  const open = bills.filter((b) => b.status === 'aberto');
  const tabs = h(
    'div',
    { class: 'ad-chips', role: 'group', 'aria-label': 'Tipo de conta' },
    ...(['pagar', 'receber'] as const).map((type) => h('button', { type: 'button', class: 'ad-chip ad-chip--strong', 'aria-pressed': String(state.billType === type), onclick: () => { state.billType = type; void render(); } }, type === 'pagar' ? 'A pagar' : 'A receber')),
    h('span', { class: 'ad-sep' }),
    ...[['aberto', 'Em aberto'], ['pago', state.billType === 'pagar' ? 'Pagas' : 'Recebidas'], ['todas', 'Todas']].map(([key, label]) => h('button', { type: 'button', class: 'ad-chip', 'aria-pressed': String(state.billFilter === key), onclick: () => { state.billFilter = key!; void render(); } }, label!)),
  );
  return h(
    'div',
    {},
    pageHead('Contas', h('button', { type: 'button', class: 'ad-btn', onclick: () => billDialog() }, state.billType === 'pagar' ? 'Nova conta a pagar' : 'Nova conta a receber')),
    tabs,
    open.length ? h('p', { class: 'ad-muted' }, `Em aberto: ${money(open.reduce((s, b) => s + b.amount, 0))}${open.some((b) => b.due_date < t) ? ` · vencidas: ${money(open.filter((b) => b.due_date < t).reduce((s, b) => s + b.amount, 0))}` : ''}`) : null,
    bills.length
      ? h(
          'div',
          { class: 'ad-table-wrap' },
          h(
            'table',
            { class: 'ad-table ad-table--bills' },
            h('thead', {}, h('tr', {}, h('th', {}, 'Vencimento'), h('th', {}, 'Descrição'), h('th', {}, 'Categoria'), h('th', { class: 'num' }, 'Valor'), h('th', {}, 'Situação'), h('th', {}, ''))),
            h(
              'tbody',
              {},
              ...bills.map((b) =>
                h(
                  'tr',
                  {},
                  h('td', { class: b.status === 'aberto' && b.due_date < t ? 'ad-neg' : '' }, dateBR(b.due_date)),
                  h('td', {}, b.description, b.party ? h('small', { class: 'ad-muted ad-block' }, b.party) : null),
                  h('td', {}, b.category),
                  h('td', { class: 'num' }, money(b.amount)),
                  h('td', {}, b.status === 'aberto' ? (b.due_date < t ? h('span', { class: 'ad-neg' }, 'Vencida') : 'Em aberto') : b.status === 'pago' ? `${b.type === 'pagar' ? 'Paga' : 'Recebida'} ${dateBR(b.paid_at)} · ${accountName(b.account_id)}` : 'Cancelada'),
                  h('td', { class: 'ad-row-actions' }, b.status === 'aberto' ? h('button', { type: 'button', class: 'ad-btn ad-btn--small', onclick: () => settleDialog(b) }, b.type === 'pagar' ? 'Pagar' : 'Receber') : null, b.status === 'aberto' ? h('button', { type: 'button', class: 'ad-link', onclick: () => billDialog(b) }, 'Editar') : null),
                ),
              ),
            ),
          ),
        )
      : h('p', { class: 'ad-empty' }, state.billType === 'pagar' ? 'Nenhuma conta a pagar aqui.' : 'Nenhuma conta a receber aqui. Vendas do site entram sozinhas com a data de liberação do Mercado Pago.'),
  );
}

function billDialog(b?: Bill): void {
  const type = b?.type ?? state.billType;
  const repeat = select('repeat', [['1', 'Só uma vez'], ['2', '2 meses'], ['3', '3 meses'], ['6', '6 meses'], ['12', '12 meses']]);
  openDialog(
    b ? 'Editar conta' : type === 'pagar' ? 'Nova conta a pagar' : 'Nova conta a receber',
    [
      field('Descrição', h('input', { name: 'description', required: true, value: b?.description ?? '', placeholder: type === 'pagar' ? 'Ex.: DAS do MEI, anúncios Meta' : 'Ex.: venda fiado' })),
      h('div', { class: 'ad-grid2' }, field('Valor (R$)', h('input', { name: 'amount', inputmode: 'decimal', required: true, value: b ? moneyInput(b.amount) : '' })), field('Vencimento', h('input', { type: 'date', name: 'due', required: true, value: b?.due_date ?? today() }))),
      h('div', { class: 'ad-grid2' }, field('Categoria', select('category', BILL_CATEGORIES.map((c) => [c, c]), b?.category ?? (type === 'pagar' ? 'Fornecedor' : 'Vendas'))), field(type === 'pagar' ? 'Fornecedor' : 'Cliente', h('input', { name: 'party', value: b?.party ?? '' }))),
      b ? field('Situação', select('status', [['aberto', 'Em aberto'], ['cancelado', 'Cancelar esta conta']], 'aberto')) : field('Repetir todo mês', repeat, 'Para contas fixas, como o DAS.'),
    ],
    'Salvar',
    async (form) => {
      const amount = parseMoney(val(form, 'amount'));
      if (Number.isNaN(amount) || amount <= 0) throw new Error('Valor inválido.');
      const row = { type, description: val(form, 'description'), amount, due_date: val(form, 'due'), category: val(form, 'category'), party: val(form, 'party') };
      if (!row.description) throw new Error('Descreva a conta.');
      if (b) {
        await db.update('bills', `id=eq.${b.id}`, { ...row, status: val(form, 'status') });
      } else {
        const times = parseInt(repeat.value, 10) || 1;
        await db.insert('bills', Array.from({ length: times }, (_, i) => ({ ...row, due_date: addMonths(row.due_date, i), description: times > 1 ? `${row.description} (${i + 1}/${times})` : row.description })));
      }
      toast('Conta salva.');
      await render();
      return true;
    },
  );
}

function addMonths(iso: string, months: number): string {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  const date = new Date(Date.UTC(y, m - 1 + months, 1));
  const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(d, last));
  return date.toISOString().slice(0, 10);
}

function settleDialog(b: Bill): void {
  openDialog(
    b.type === 'pagar' ? 'Pagar conta' : 'Receber conta',
    [
      h('p', {}, h('strong', {}, b.description), h('br'), money(b.amount)),
      h('div', { class: 'ad-grid2' }, field(b.type === 'pagar' ? 'Sai da conta' : 'Entra na conta', select('account', accountOptions(), String(b.account_id ?? state.accounts[0]?.id ?? ''))), field('Data', h('input', { type: 'date', name: 'date', value: today() }))),
      h('p', { class: 'ad-muted ad-small' }, 'O valor é lançado no caixa automaticamente.'),
    ],
    b.type === 'pagar' ? 'Confirmar pagamento' : 'Confirmar recebimento',
    async (form) => {
      await db.rpc('settle_bill', { p_bill: b.id, p_account: Number(val(form, 'account')), p_date: val(form, 'date') || today() });
      toast(b.type === 'pagar' ? 'Conta paga e lançada no caixa.' : 'Recebido e lançado no caixa.');
      await render();
      return true;
    },
  );
}

// ---------- Início do painel ----------
async function start(): Promise<void> {
  root.replaceChildren(h('p', { class: 'ad-muted ad-loading' }, 'Abrindo o painel…'));
  try {
    await loadBase();
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) return renderLogin('Entre para continuar.');
    return renderLogin('Não foi possível abrir o painel. Tente de novo.');
  }
  if (!state.products.length) {
    auth.signOut();
    return renderLogin('Este e-mail não tem acesso ao painel. Fale com o Davi.');
  }
  const fromHash = location.hash.slice(1) as View;
  if (NAV.some(([v]) => v === fromHash)) state.view = fromHash;
  renderShell();
  await render();
  if (!state.synced) void runSync();
}

if (auth.loggedIn) void start();
else renderLogin();
