/**
 * Página de obrigado (/pedido), para onde o Mercado Pago devolve o cliente.
 * Mostra o status, o resumo do pedido, os próximos passos e um botão que manda o pedido pronto no WhatsApp da loja.
 * Pagamento aprovado: limpa o carrinho e registra a compra no Pixel (mesmo event_id da API de Conversões).
 * Monta a tela só com createElement/textContent (o site bloqueia innerHTML por Trusted Types).
 */
import { clearCart } from '../shared/cart';
import { cents, formatBRL } from '../shared/money';
import { markPurchaseTracked, readLastOrder, type LastOrder } from '../shared/order';
import { track } from '../shared/track';

const ROOT_ID = 'pedido-root';
const STORE_WHATSAPP = '5511914828157';
const COMMUNITY_URL = 'https://chat.whatsapp.com/G61d4XzN63wAC1IecRwwFD';

type Status = 'aprovado' | 'pendente' | 'recusado';

const COPY: Record<Status, { title: string; body: string }> = {
  aprovado: {
    title: 'Pedido confirmado.',
    body: 'Pagamento aprovado. Toque no botão abaixo para mandar o pedido no nosso WhatsApp: assim a gente já combina a entrega com você.',
  },
  pendente: {
    title: 'Falta pouco.',
    body: 'Se você escolheu Pix, conclua o pagamento no app do seu banco. Quando o Mercado Pago confirmar, a gente separa os produtos.',
  },
  recusado: {
    title: 'Pagamento não aprovado.',
    body: 'Nada foi cobrado. Seu carrinho continua salvo: tente de novo com outro cartão ou pague no Pix.',
  },
};

type Child = Node | string | null | undefined | false;

function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, string | undefined> = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined) continue;
    if (key === 'class') el.className = value;
    else el.setAttribute(key, value);
  }
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    el.append(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return el;
}

const brl = (value: number): string => formatBRL(cents(value));

/** O status real vem do Mercado Pago (collection_status); o da URL de retorno é o reserva. */
function readStatus(params: URLSearchParams): Status {
  const mp = params.get('collection_status') ?? '';
  if (mp === 'approved') return 'aprovado';
  if (mp === 'pending' || mp === 'in_process' || mp === 'authorized') return 'pendente';
  if (mp === 'rejected' || mp === 'cancelled' || mp === 'null') return 'recusado';
  const own = params.get('status') ?? '';
  return own === 'aprovado' || own === 'pendente' ? own : 'recusado';
}

function whatsappLink(status: Status, order: LastOrder | null): string {
  const lines: string[] = [];
  if (!order) {
    lines.push(status === 'recusado' ? 'Olá! Tentei comprar no site da Final Form e o pagamento não passou. Pode me ajudar?' : 'Olá! Acabei de fazer um pedido no site da Final Form.');
  } else if (status === 'recusado') {
    lines.push(`Olá! Tentei fazer o pedido ${order.id} no site e o pagamento não foi aprovado. Pode me ajudar?`);
  } else {
    lines.push(`Olá! Acabei de fazer o pedido ${order.id} no site da Final Form.`, '');
    order.items.forEach((item) => lines.push(`• ${item.qty}x ${item.name}`));
    lines.push('', `Total: ${brl(order.total)} (frete ${order.shipping ? brl(order.shipping) : 'grátis'})`);
    lines.push(`Pagamento: ${status === 'aprovado' ? 'aprovado' : 'Pix em andamento'}`);
    lines.push(`Entrega: ${order.address}`);
    if (order.customer.name) lines.push(`Nome: ${order.customer.name}`);
  }
  return `https://wa.me/${STORE_WHATSAPP}?text=${encodeURIComponent(lines.join('\n'))}`;
}

function steps(status: Status): HTMLElement {
  const current = status === 'aprovado' ? 1 : 0;
  const items = [
    { title: 'Pagamento', text: status === 'aprovado' ? 'Confirmado pelo Mercado Pago.' : 'Aguardando a confirmação do Mercado Pago.' },
    { title: 'Separação', text: 'Conferimos lote e validade de cada produto e embalamos o pedido.' },
    { title: 'Entrega', text: 'O motoboy leva até você. Mandamos a previsão de chegada no WhatsApp.' },
  ];
  return h(
    'ol',
    { class: 'po-steps', 'aria-label': 'Próximos passos' },
    ...items.map((item, index) =>
      h(
        'li',
        { class: index < current ? 'po-step is-done' : index === current ? 'po-step is-now' : 'po-step', 'aria-current': index === current ? 'step' : undefined },
        h('span', { class: 'po-dot', 'aria-hidden': 'true' }, index < current ? '✓' : String(index + 1)),
        h('div', {}, h('strong', {}, item.title), h('span', {}, item.text)),
      ),
    ),
  );
}

function summary(order: LastOrder): HTMLElement {
  return h(
    'aside',
    { class: 'co-summary po-summary', 'aria-label': 'Resumo do pedido' },
    h('span', { class: 'co-meta' }, 'Pedido'),
    h('strong', { class: 'po-id' }, order.id),
    h(
      'ul',
      { class: 'po-items' },
      ...order.items.map((item) => h('li', { class: 'co-row' }, h('span', {}, `${item.qty}x ${item.name}`), h('span', {}, brl(item.price * item.qty)))),
    ),
    h('div', { class: 'co-row' }, h('span', {}, 'Frete'), h('span', {}, order.shipping ? brl(order.shipping) : 'Grátis')),
    h('div', { class: 'co-row co-total' }, h('span', {}, 'Total'), h('strong', {}, brl(order.total))),
    h('span', { class: 'co-meta po-address' }, `Entrega: ${order.address}`),
  );
}

function render(root: HTMLElement): void {
  const params = new URLSearchParams(window.location.search);
  const status = readStatus(params);
  const order = readLastOrder(params.get('external_reference'));
  const copy = COPY[status];

  if (status !== 'recusado') clearCart();
  if (status === 'aprovado' && order && !order.purchaseTracked) {
    track({
      name: 'Purchase',
      params: { currency: 'BRL', value: order.total / 100, content_type: 'product', content_ids: order.items.map((i) => i.id), num_items: order.items.reduce((n, i) => n + i.qty, 0) },
      eventID: order.id,
    });
    markPurchaseTracked(order);
  }

  const wa = h('a', { class: 'co-btn po-wa', href: whatsappLink(status, order), target: '_blank', rel: 'noopener' }, status === 'recusado' ? 'Pedir ajuda no WhatsApp' : 'Enviar pedido no WhatsApp');
  const actions =
    status === 'recusado'
      ? h('div', { class: 'co-status-actions' }, h('a', { class: 'co-btn', href: 'carrinho.html' }, 'Tentar de novo'), h('a', { class: 'co-link', href: whatsappLink(status, order), target: '_blank', rel: 'noopener' }, 'Pedir ajuda no WhatsApp'))
      : h('div', { class: 'co-status-actions' }, wa, h('a', { class: 'co-link', href: 'index.html#produtos' }, 'Voltar para a loja'));

  const main = h(
    'div',
    { class: 'po-main' },
    h('h1', { class: 'co-h1' }, copy.title),
    h('p', { class: 'co-lede' }, copy.body),
    actions,
    status !== 'recusado' ? steps(status) : null,
    h(
      'div',
      { class: 'po-community' },
      h('strong', {}, 'Final Form Community'),
      h('span', {}, 'Cupons e promoções em primeira mão no WhatsApp. Só a loja posta.'),
      h('a', { class: 'co-link', href: COMMUNITY_URL, target: '_blank', rel: 'noopener' }, 'Entrar no grupo'),
    ),
  );

  root.replaceChildren(h('section', { class: order ? 'co-wrap po-grid' : 'co-wrap co-status' }, main, order ? summary(order) : null));
}

const root = document.getElementById(ROOT_ID);
if (root) render(root);
