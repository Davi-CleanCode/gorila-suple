/**
 * Carrinho + checkout: itens salvos no navegador, frete pelo CEP (grátis acima do limite)
 * e envio para o pagamento seguro do Mercado Pago (Pix ou cartão).
 * Monta a tela só com createElement/textContent (o site bloqueia innerHTML por Trusted Types).
 */
import { CATALOG, FREE_SHIPPING_FROM, isAvailable, MAX_QUANTITY, normalizeCep, shippingFor, subtotalOf } from '../../api/_catalog.mjs';
import { CATALOG_EVENT, loadLiveCatalog } from '../shared/live';
import { accountToken, currentAccount, loadProfile, loginWithGoogle, saveProfile } from '../shared/account';
import { CART_EVENT, addToCart, readCart, setQuantity, type CartLine } from '../shared/cart';
import { cents, formatBRL } from '../shared/money';
import { saveLastOrder } from '../shared/order';
import { adsConsent, pixelCookies, track } from '../shared/track';

const ROOT_ID = 'cart-root';
const CHECKOUT_ENDPOINT = '/api/checkout';
const UPSELL_ID = 'pre';
const CEP_STORAGE_KEY = 'ff-cep-v1';
const SHIPPING_ENDPOINT = '/api/frete';

interface Quote {
  readonly cep: string;
  readonly basePrice: number;
  readonly region: string;
  readonly address: { street: string; district: string };
}

type QuoteState = { status: 'idle' } | { status: 'loading'; cep: string } | { status: 'ok'; quote: Quote } | { status: 'outside'; cep: string };

type Child = Node | string | null | undefined | false;

function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Record<string, string | boolean | undefined> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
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

const brl = (value: number): string => formatBRL(cents(value));

function savedCep(): string {
  try {
    return window.localStorage.getItem(CEP_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

function saveCep(cep: string): void {
  try {
    window.localStorage.setItem(CEP_STORAGE_KEY, cep);
  } catch {
    /* sem armazenamento: tudo bem */
  }
}

function formatCep(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 8);
  return digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits;
}

function formatPhone(value: string): string {
  const d = value.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}`;
}

const FIELD_LABELS: Record<string, string> = {
  name: 'nome e sobrenome',
  email: 'e-mail',
  phone: 'WhatsApp com DDD',
  cep: 'CEP',
  street: 'rua',
  number: 'número',
  district: 'bairro',
};

const ERROR_MESSAGES: Record<string, string> = {
  checkout_not_configured: 'O pagamento online está sendo configurado. Fale com o atendimento para finalizar o pedido.',
  outside_delivery_area: 'Por enquanto entregamos só na cidade de São Paulo e no Alto Tietê. Confira o CEP.',
  empty_cart: 'Seu carrinho está vazio.',
  unavailable: 'Um item do carrinho acabou de esgotar. Atualize a página e remova o item para continuar.',
  too_many_requests: 'Muitas tentativas seguidas. Espere um minuto e tente de novo.',
  payment_provider_unreachable: 'Não conseguimos falar com o Mercado Pago agora. Tente de novo em instantes.',
  payment_provider_error: 'O Mercado Pago recusou a criação do pagamento. Tente de novo ou fale com o atendimento.',
};

function googleButton(): HTMLButtonElement {
  const button = h('button', { type: 'button', class: 'co-google' }, 'Entrar com Google');
  button.addEventListener('click', () => loginWithGoogle('/carrinho'));
  return button;
}

class CheckoutPage {
  private lines: CartLine[] = readCart();
  private cep = savedCep();
  private busy = false;
  private message = '';
  private fieldErrors = new Set<string>();
  private readonly form: Record<string, string> = {};
  private quoteState: QuoteState = { status: 'idle' };

  constructor(private readonly root: HTMLElement) {
    window.addEventListener(CATALOG_EVENT, () => {
      this.lines = readCart(); // produtos novos do painel só são reconhecidos depois do catálogo
      this.render();
    });
    void loadLiveCatalog();
    window.addEventListener(CART_EVENT, () => {
      this.lines = readCart();
      this.render();
    });
    this.render();
    if (normalizeCep(this.cep)) void this.fetchQuote(this.cep);
    void this.prefillFromAccount();
  }

  /** Cliente logado: preenche os campos vazios com os dados salvos na conta. */
  private async prefillFromAccount(): Promise<void> {
    const account = currentAccount();
    if (!account) return;
    try {
      const profile = await loadProfile();
      const fill = (key: string, value: string | undefined): void => {
        if (value && !this.form[key]) this.form[key] = value;
      };
      fill('email', account.email);
      fill('name', profile?.name || account.name);
      fill('phone', profile?.phone ? formatPhone(profile.phone) : '');
      fill('street', profile?.street);
      fill('number', profile?.number);
      fill('complement', profile?.complement);
      fill('district', profile?.district);
      if (profile?.cep && !normalizeCep(this.cep)) {
        this.cep = formatCep(profile.cep);
        void this.fetchQuote(this.cep);
      }
      this.render();
    } catch {
      /* segue sem preencher */
    }
  }

  private subtotal(): number {
    return subtotalOf(this.lines);
  }

  /** Frete da cotação (distância) com o frete grátis aplicado pelo subtotal atual. */
  private shipping(): { price: number; region: string; free: boolean } | null {
    const cep = normalizeCep(this.cep);
    if (!cep) return null;
    const free = this.subtotal() >= FREE_SHIPPING_FROM;
    const q = this.quoteState;
    if (q.status === 'ok' && q.quote.cep === cep) return { price: free ? 0 : q.quote.basePrice, region: q.quote.region, free };
    if (q.status === 'outside' && q.cep === cep) return null;
    if (q.status === 'loading') return null;
    return shippingFor(cep, this.subtotal()); // sem conexão com a API: tabela por região
  }

  private async fetchQuote(cep: string): Promise<void> {
    const digits = normalizeCep(cep);
    if (!digits) return;
    this.quoteState = { status: 'loading', cep: digits };
    this.render();
    try {
      const res = await fetch(`${SHIPPING_ENDPOINT}?cep=${digits}&subtotal=${this.subtotal()}`);
      if (normalizeCep(this.cep) !== digits) return; // o CEP mudou enquanto calculava
      if (res.status === 422 || res.status === 400) {
        this.quoteState = { status: 'outside', cep: digits };
      } else if (res.ok) {
        const data = (await res.json()) as { basePrice: number; region: string; address: { street: string; district: string } };
        this.quoteState = { status: 'ok', quote: { cep: digits, basePrice: data.basePrice, region: data.region, address: data.address } };
        if (!this.form.street && data.address.street) this.form.street = data.address.street;
        if (!this.form.district && data.address.district) this.form.district = data.address.district;
      } else {
        this.quoteState = { status: 'idle' };
      }
    } catch {
      this.quoteState = { status: 'idle' };
    }
    this.render();
  }

  private render(): void {
    const focusedId = document.activeElement instanceof HTMLElement ? document.activeElement.id : '';
    this.root.replaceChildren(this.lines.length ? this.full() : this.empty());
    if (focusedId) document.getElementById(focusedId)?.focus();
  }

  private empty(): HTMLElement {
    return h(
      'div',
      { class: 'co-empty' },
      h('p', { class: 'co-lede' }, 'Seu carrinho está vazio.'),
      h('a', { class: 'co-btn', href: 'index.html#produtos' }, 'Ver suplementos'),
    );
  }

  private full(): HTMLElement {
    return h('div', { class: 'co-grid' }, this.itemsColumn(), this.summaryColumn());
  }

  private itemsColumn(): HTMLElement {
    const count = this.lines.reduce((t, l) => t + l.qty, 0);
    const hasUpsell = this.lines.some((l) => l.id === UPSELL_ID || l.id === 'kit-alta');
    return h(
      'div',
      { class: 'co-items' },
      h('p', { class: 'co-lede' }, `${count} ${count === 1 ? 'item escolhido' : 'itens escolhidos'}`),
      ...this.lines.map((line) => this.itemRow(line)),
      !hasUpsell && this.upsell(),
      h('a', { class: 'co-link', href: 'index.html#produtos' }, 'Continuar comprando'),
    );
  }

  private itemRow(line: CartLine): HTMLElement {
    const item = CATALOG[line.id];
    if (!item) return h('div');
    const dec = h('button', { type: 'button', class: 'co-step', 'aria-label': `Diminuir quantidade de ${item.name}` }, '−');
    const inc = h('button', { type: 'button', class: 'co-step', 'aria-label': `Aumentar quantidade de ${item.name}`, disabled: line.qty >= MAX_QUANTITY }, '+');
    const remove = h('button', { type: 'button', class: 'co-remove', 'aria-label': `Remover ${item.name}` }, 'Remover');
    dec.addEventListener('click', () => setQuantity(line.id, line.qty - 1));
    inc.addEventListener('click', () => setQuantity(line.id, line.qty + 1));
    remove.addEventListener('click', () => setQuantity(line.id, 0));

    const thumb = item.image
      ? h('img', { src: item.image, alt: '', width: '80', height: '80', loading: 'lazy', class: item.kind === 'kit' ? 'co-thumb co-thumb--photo' : 'co-thumb' })
      : h('span', { class: 'co-thumb co-thumb--empty', 'aria-hidden': 'true' }, 'FF');

    return h(
      'article',
      { class: 'co-item' },
      thumb,
      h(
        'div',
        { class: 'co-item-info' },
        h('span', { class: 'co-brand' }, item.brand),
        h('h3', { class: 'co-name' }, item.name),
        item.includes && h('span', { class: 'co-meta' }, `Inclui: ${item.includes.join(', ')}`),
        h('span', { class: 'co-meta' }, `${brl(item.price)} cada`),
        !isAvailable(line.id) && h('span', { class: 'co-error' }, 'Esgotado. Remova para finalizar a compra.'),
      ),
      h('div', { class: 'co-qty', role: 'group', 'aria-label': 'Quantidade' }, dec, h('span', { 'aria-live': 'polite' }, String(line.qty)), inc),
      h('strong', { class: 'co-line-total' }, brl(item.price * line.qty)),
      remove,
    );
  }

  private upsell(): HTMLElement {
    const item = CATALOG[UPSELL_ID];
    const add = h('button', { type: 'button', class: 'co-btn co-btn--dark' }, 'Adicionar');
    add.addEventListener('click', () => addToCart(UPSELL_ID, 1));
    return h(
      'div',
      { class: 'co-upsell' },
      h('div', {}, h('strong', {}, 'Combine com um pré-treino'), h('span', { class: 'co-meta' }, `${item?.name ?? ''} · ${brl(item?.price ?? 0)}`)),
      add,
    );
  }

  private summaryColumn(): HTMLElement {
    const subtotal = this.subtotal();
    const ship = this.shipping();
    const cepDigits = normalizeCep(this.cep);
    const missing = FREE_SHIPPING_FROM - subtotal;

    const cepInput = h('input', {
      id: 'co-cep', name: 'cep', inputmode: 'numeric', autocomplete: 'postal-code', maxlength: '9', placeholder: '00000-000',
      value: formatCep(this.cep), 'aria-invalid': this.fieldErrors.has('cep') ? 'true' : undefined, required: true,
    });
    cepInput.addEventListener('input', () => {
      cepInput.value = formatCep(cepInput.value);
      const digits = cepInput.value.replace(/\D/g, '');
      const wasComplete = this.cep.replace(/\D/g, '').length === 8;
      this.cep = digits;
      if (digits.length === 8) {
        saveCep(digits);
        this.fieldErrors.delete('cep');
        void this.fetchQuote(digits);
      } else if (wasComplete) {
        this.quoteState = { status: 'idle' };
        this.render();
      }
    });

    let shippingLine: Child;
    if (!cepDigits) shippingLine = h('span', { class: 'co-meta' }, 'Digite o CEP para calcular o frete.');
    else if (this.quoteState.status === 'loading') shippingLine = h('span', { class: 'co-meta' }, 'Calculando o frete…');
    else if (!ship) shippingLine = h('span', { class: 'co-error' }, 'Por enquanto entregamos só na cidade de São Paulo e no Alto Tietê.');
    else shippingLine = h('span', { class: 'co-meta' }, `Motoboy · ${ship.region}`);

    const total = subtotal + (ship?.price ?? 0);

    return h(
      'aside',
      { class: 'co-summary', 'aria-label': 'Resumo e entrega' },
      h('h2', { class: 'co-h2' }, 'Resumo'),
      h('div', { class: 'co-row' }, h('span', {}, 'Subtotal'), h('strong', {}, brl(subtotal))),
      h('label', { class: 'co-label', for: 'co-cep' }, 'CEP de entrega'),
      cepInput,
      h('div', { class: 'co-row' }, h('span', {}, 'Frete'), h('strong', {}, ship ? (ship.free ? 'Grátis' : brl(ship.price)) : '—')),
      shippingLine,
      missing > 0
        ? h('p', { class: 'co-free' }, `Faltam ${brl(missing)} para frete grátis.`)
        : h('p', { class: 'co-free co-free--ok' }, 'Você ganhou frete grátis.'),
      h('div', { class: 'co-row co-total' }, h('span', {}, 'Total'), h('strong', {}, brl(total))),
      this.deliveryForm(),
    );
  }

  private field(id: string, label: string, attrs: Record<string, string | boolean | undefined>, format?: (v: string) => string): HTMLElement {
    const input = h('input', {
      id: `co-${id}`, name: id, value: this.form[id] ?? '', required: attrs.required ?? true,
      'aria-invalid': this.fieldErrors.has(id) ? 'true' : undefined, ...attrs,
    });
    input.addEventListener('input', () => {
      if (format) input.value = format(input.value);
      this.form[id] = input.value;
      if (this.fieldErrors.delete(id)) input.removeAttribute('aria-invalid');
    });
    return h('div', { class: 'co-field' }, h('label', { class: 'co-label', for: `co-${id}` }, label), input);
  }

  private deliveryForm(): HTMLElement {
    const consent = h('input', { type: 'checkbox', id: 'co-consent', name: 'consent', required: true, checked: this.form.consent === '1' });
    consent.addEventListener('change', () => {
      this.form.consent = consent.checked ? '1' : '';
    });
    const submit = h('button', { type: 'submit', class: 'co-btn co-btn--pay', disabled: this.busy }, this.busy ? 'Abrindo o pagamento…' : 'Pagar');

    const form = h(
      'form',
      { class: 'co-form', novalidate: true, 'aria-describedby': 'co-pay-note' },
      h('h2', { class: 'co-h2' }, 'Dados para entrega'),
      currentAccount()
        ? h('p', { class: 'co-meta co-account' }, `Conectado como ${currentAccount()?.email}. Seus dados ficam salvos para a próxima compra.`)
        : h('p', { class: 'co-meta co-account' }, googleButton(), ' para preencher e salvar seus dados. Ou compre sem conta.'),
      this.field('name', 'Nome e sobrenome', { autocomplete: 'name', maxlength: '80' }),
      this.field('email', 'E-mail', { type: 'email', autocomplete: 'email', maxlength: '120' }),
      this.field('phone', 'WhatsApp com DDD', { type: 'tel', autocomplete: 'tel-national', inputmode: 'tel', maxlength: '16' }, formatPhone),
      this.field('street', 'Rua', { autocomplete: 'address-line1', maxlength: '120' }),
      h(
        'div',
        { class: 'co-two' },
        this.field('number', 'Número', { autocomplete: 'off', maxlength: '12', inputmode: 'numeric' }),
        this.field('complement', 'Complemento', { autocomplete: 'address-line2', maxlength: '60', required: false }),
      ),
      this.field('district', 'Bairro', { autocomplete: 'address-level3', maxlength: '60' }),
      h(
        'label',
        { class: 'co-check', for: 'co-consent' },
        consent,
        h('span', {}, 'Li e aceito os ', h('a', { href: 'termos.html' }, 'termos de uso'), ' e a ', h('a', { href: 'privacidade.html' }, 'política de privacidade'), '.'),
      ),
      this.message && h('p', { class: 'co-error', role: 'alert' }, this.message),
      submit,
      h('p', { id: 'co-pay-note', class: 'co-meta' }, 'Você escolhe Pix ou cartão (até 12x) na página segura do Mercado Pago. A Final Form não recebe nem guarda os dados do seu cartão.'),
    );
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      void this.pay();
    });
    return form;
  }

  private validate(): boolean {
    const soldOut = this.lines.filter((l) => !isAvailable(l.id));
    if (soldOut.length) {
      this.message = `Esgotado: ${soldOut.map((l) => CATALOG[l.id]?.name ?? l.id).join(', ')}. Remova do carrinho para continuar.`;
      return false;
    }
    const errors = new Set<string>();
    const f = this.form;
    if ((f.name ?? '').trim().split(/\s+/).length < 2) errors.add('name');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test((f.email ?? '').trim())) errors.add('email');
    const phone = (f.phone ?? '').replace(/\D/g, '');
    if (phone.length < 10 || phone.length > 11) errors.add('phone');
    if (!normalizeCep(this.cep) || !this.shipping()) errors.add('cep');
    if ((f.street ?? '').trim().length < 3) errors.add('street');
    if (!(f.number ?? '').trim()) errors.add('number');
    if ((f.district ?? '').trim().length < 2) errors.add('district');
    this.fieldErrors = errors;
    if (errors.size) {
      this.message = `Confira: ${[...errors].map((key) => FIELD_LABELS[key] ?? key).join(', ')}.`;
      return false;
    }
    if (f.consent !== '1') {
      this.message = 'Para continuar, aceite os termos de uso e a política de privacidade.';
      return false;
    }
    return true;
  }

  private async pay(): Promise<void> {
    if (this.busy) return;
    this.message = '';
    if (!this.validate()) {
      this.render();
      const first = [...this.fieldErrors][0];
      document.getElementById(first ? `co-${first}` : 'co-consent')?.focus();
      return;
    }
    this.busy = true;
    this.render();
    const subtotal = subtotalOf(this.lines);
    track({
      name: 'InitiateCheckout',
      params: { content_ids: this.lines.map((l) => l.id), content_type: 'product', num_items: this.lines.reduce((n, l) => n + l.qty, 0), currency: 'BRL', value: subtotal / 100 },
    });
    try {
      const response = await fetch(CHECKOUT_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: this.lines,
          customer: { ...this.form, cep: this.cep, consent: undefined },
          tracking: { consent: adsConsent(), ...pixelCookies() },
          account_token: (await accountToken()) ?? undefined,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        url?: string;
        error?: string;
        fields?: string[];
        order?: string;
        totals?: { subtotal: number; shipping: number; total: number };
      };
      if (!response.ok || !data.url) {
        if (data.fields?.length) this.fieldErrors = new Set(data.fields);
        this.message = ERROR_MESSAGES[data.error ?? ''] ?? 'Não foi possível abrir o pagamento. Confira os dados e tente de novo.';
        return;
      }
      const host = new URL(data.url).hostname;
      if (!/(^|\.)mercadopago\.com\.br$/.test(host)) {
        this.message = 'Endereço de pagamento inválido. Fale com o atendimento.';
        return;
      }
      if (currentAccount()) {
        const f = this.form;
        await saveProfile({
          name: f.name ?? '', phone: (f.phone ?? '').replace(/\D/g, ''), cep: normalizeCep(this.cep) ?? '',
          street: f.street ?? '', number: f.number ?? '', complement: f.complement ?? '', district: f.district ?? '',
        }).catch(() => {});
      }
      if (data.order && data.totals) {
        const f = this.form;
        saveLastOrder({
          id: data.order,
          createdAt: new Date().toISOString(),
          items: this.lines.map((l) => ({ id: l.id, name: CATALOG[l.id]?.name ?? l.id, qty: l.qty, price: CATALOG[l.id]?.price ?? 0 })),
          subtotal: data.totals.subtotal,
          shipping: data.totals.shipping,
          total: data.totals.total,
          customer: { name: f.name ?? '', phone: f.phone ?? '' },
          address: `${f.street}, ${f.number}${f.complement ? ` - ${f.complement}` : ''} - ${f.district} - CEP ${formatCep(this.cep)}`,
        });
      }
      window.location.assign(data.url);
    } catch {
      this.message = 'Sem conexão. Confira a internet e tente de novo.';
    } finally {
      this.busy = false;
      if (this.message) this.render();
    }
  }
}

const root = document.getElementById(ROOT_ID);
if (root) new CheckoutPage(root);
