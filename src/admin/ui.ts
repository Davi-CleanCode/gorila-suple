/** Peças de interface do painel: elementos, dinheiro, datas, diálogo e aviso. Sem innerHTML (Trusted Types). */
export type Child = Node | string | number | null | undefined | false;
type Props = Record<string, string | number | boolean | undefined | ((e: Event) => void)>;

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === false) continue;
    if (typeof value === 'function') el.addEventListener(key.replace(/^on/, '').toLowerCase(), value);
    else if (key === 'class') el.className = String(value);
    else if (key === 'value' && 'value' in el) (el as HTMLInputElement).value = String(value);
    else el.setAttribute(key, value === true ? '' : String(value));
  }
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    el.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return el;
}

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
export const money = (cents: number): string => brl.format((cents || 0) / 100);

/** "1.234,56" ou "1234.56" → centavos. Inválido → NaN. */
export function parseMoney(text: string): number {
  const clean = text.replace(/[R$\s]/g, '');
  if (!clean) return NaN;
  const normalized = clean.includes(',') ? clean.replace(/\./g, '').replace(',', '.') : clean;
  const n = Number(normalized);
  return Number.isFinite(n) ? Math.round(n * 100) : NaN;
}
export const moneyInput = (cents: number): string => (cents ? (cents / 100).toFixed(2).replace('.', ',') : '');

export function today(): string {
  const d = new Date(Date.now() - 3 * 3600 * 1000);
  return d.toISOString().slice(0, 10);
}
export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
export function dateBR(value: string | null | undefined): string {
  if (!value) return '—';
  const iso = value.length > 10 ? new Date(Date.parse(value) - 3 * 3600 * 1000).toISOString().slice(0, 10) : value;
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y?.slice(2)}`;
}
export function dateTimeBR(value: string | null | undefined): string {
  if (!value) return '—';
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' }).format(new Date(value));
}

let toastTimer = 0;
export function toast(message: string, kind: 'ok' | 'erro' = 'ok'): void {
  let el = document.getElementById('ad-toast');
  if (!el) {
    el = h('div', { id: 'ad-toast', role: 'status', 'aria-live': 'polite' });
    document.body.append(el);
  }
  el.textContent = message;
  el.className = `ad-toast ad-toast--${kind} is-on`;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el?.classList.remove('is-on'), 3200);
}

/** Abre um diálogo com formulário. onSubmit devolve true para fechar. */
export function openDialog(title: string, body: Node[], submitLabel: string | null, onSubmit?: (form: HTMLFormElement) => Promise<boolean> | boolean): HTMLDialogElement {
  const error = h('p', { class: 'ad-form-error', role: 'alert' });
  const close = (): void => {
    dialog.close();
    dialog.remove();
  };
  const submit = submitLabel ? h('button', { class: 'ad-btn', type: 'submit' }, submitLabel) : null;
  const form = h(
    'form',
    { class: 'ad-dialog-form', novalidate: true },
    h('header', { class: 'ad-dialog-head' }, h('h2', {}, title), h('button', { class: 'ad-icon-btn', type: 'button', 'aria-label': 'Fechar', onclick: close }, '×')),
    h('div', { class: 'ad-dialog-body' }, ...body),
    error,
    submit ? h('footer', { class: 'ad-dialog-foot' }, h('button', { class: 'ad-btn ad-btn--ghost', type: 'button', onclick: close }, 'Cancelar'), submit) : null,
  );
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!onSubmit || !submit) return;
    error.textContent = '';
    submit.disabled = true;
    try {
      if (await onSubmit(form)) close();
    } catch (e) {
      error.textContent = e instanceof Error ? e.message : 'Não foi possível salvar.';
    } finally {
      submit.disabled = false;
    }
  });
  const dialog = h('dialog', { class: 'ad-dialog' }, form);
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });
  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}

export function field(label: string, input: HTMLElement, hint?: string): HTMLElement {
  return h('label', { class: 'ad-field' }, h('span', {}, label), input, hint ? h('small', {}, hint) : null);
}
export const val = (form: HTMLFormElement, name: string): string => String(new FormData(form).get(name) ?? '').trim();
export function select(name: string, options: readonly (readonly [string, string])[], value = ''): HTMLSelectElement {
  const el = h('select', { name }, ...options.map(([v, label]) => h('option', { value: v }, label)));
  el.value = value || options[0]?.[0] || '';
  return el;
}
