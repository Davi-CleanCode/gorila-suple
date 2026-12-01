/**
 * Gorila Suple – mini runtime de templates.
 * Renderiza {{campos}}, <sc-for>, <sc-if> e handlers onX="{{fn}}" a partir de um <template>.
 */
import {
  isEventHandlerAttribute,
  isForbiddenPathKey,
  isUrlAttribute,
  sanitizeCssValue,
  sanitizeUrl,
} from './sanitize';

export type TemplateScope = Record<string, unknown>;
type Escaper = (value: string) => string;

const TEXT_NODE = 3;
const ELEMENT_NODE = 1;
const BINDING = /\{\{\s*([^}]+?)\s*\}\}/g;
const WHOLE_BINDING = /^\s*\{\{\s*([^}]+?)\s*\}\}\s*$/;
const NUMBER_LITERAL = /^-?\d+(\.\d+)?$/;
const PRESERVED_INPUT_SELECTOR = 'input[id]';

const identity: Escaper = (value) => value;

function resolvePath(scope: TemplateScope, rawPath: string): unknown {
  const path = rawPath.trim();
  if (path === 'true') return true;
  if (path === 'false') return false;
  if (NUMBER_LITERAL.test(path)) return Number(path);

  let value: unknown = scope;
  for (const key of path.split('.')) {
    if (value == null || isForbiddenPathKey(key)) return undefined;
    value = (value as Record<string, unknown>)[key];
  }
  return value;
}

function interpolate(text: string, scope: TemplateScope, escape: Escaper = identity): string {
  return text.replace(BINDING, (_match, path: string) => {
    const value = resolvePath(scope, path);
    return value == null ? '' : escape(String(value));
  });
}

function wholeBinding(attributeValue: string | null): string | null {
  const match = (attributeValue ?? '').match(WHOLE_BINDING);
  return match ? match[1] ?? null : null;
}

function templateChildren(node: Node): Node {
  return node instanceof HTMLTemplateElement ? node.content : node;
}

class TemplateRenderer {
  constructor(private readonly doc: Document) {}

  renderChildren(source: Node, target: Node, scope: TemplateScope): void {
    for (let child = templateChildren(source).firstChild; child; child = child.nextSibling) {
      this.renderNode(child, target, scope);
    }
  }

  private renderNode(node: Node, target: Node, scope: TemplateScope): void {
    if (node.nodeType === TEXT_NODE) {
      target.appendChild(this.doc.createTextNode(interpolate(node.nodeValue ?? '', scope)));
      return;
    }
    if (node.nodeType !== ELEMENT_NODE) return;

    const element = node as Element;
    switch (element.localName) {
      case 'sc-for':
        this.renderLoop(element, target, scope);
        return;
      case 'sc-if':
        this.renderConditional(element, target, scope);
        return;
      default:
        this.renderElement(element, target, scope);
    }
  }

  private renderLoop(element: Element, target: Node, scope: TemplateScope): void {
    const listPath = wholeBinding(element.getAttribute('list'));
    const list = listPath ? resolvePath(scope, listPath) : null;
    if (!Array.isArray(list)) return;

    const alias = element.getAttribute('as') || 'item';
    list.forEach((item: unknown, index: number) => {
      const itemScope: TemplateScope = Object.create(scope);
      itemScope[alias] = item;
      itemScope.$index = index;
      this.renderChildren(element, target, itemScope);
    });
  }

  private renderConditional(element: Element, target: Node, scope: TemplateScope): void {
    const conditionPath = wholeBinding(element.getAttribute('value'));
    if (conditionPath && resolvePath(scope, conditionPath)) {
      this.renderChildren(element, target, scope);
    }
  }

  private renderElement(source: Element, target: Node, scope: TemplateScope): void {
    // createElementNS mantém SVG como SVG (com createElement os ícones não apareciam).
    const element = this.doc.createElementNS(source.namespaceURI, source.localName);
    for (const attribute of Array.from(source.attributes)) {
      this.applyAttribute(element, attribute, scope);
    }
    this.renderChildren(source, element, scope);
    target.appendChild(element);
  }

  private applyAttribute(element: Element, attribute: Attr, scope: TemplateScope): void {
    const { name, value } = attribute;
    if (name.startsWith('hint-')) return;

    if (isEventHandlerAttribute(name)) {
      // Só aceita handlers ligados a funções do componente; JS inline nunca é escrito no DOM.
      const handlerPath = wholeBinding(value);
      const handler = handlerPath ? resolvePath(scope, handlerPath) : null;
      if (typeof handler === 'function') {
        element.addEventListener(name.slice(2).toLowerCase(), handler as EventListener);
      }
      return;
    }

    if (isUrlAttribute(name)) {
      element.setAttribute(name, sanitizeUrl(interpolate(value, scope)));
      return;
    }

    const escape = name === 'style' ? sanitizeCssValue : identity;
    element.setAttribute(name, interpolate(value, scope, escape));
  }
}

type StateUpdate<S> = Partial<S> | ((state: Readonly<S>) => Partial<S>);

/** Componente base: guarda estado e re-renderiza o template a cada setState. */
export abstract class Component<S extends object = Record<string, never>, P extends object = Record<string, never>> {
  abstract state: S;
  /** @internal definido por mount() */
  rerender: (() => void) | null = null;

  constructor(readonly props: P = {} as P) {}

  abstract renderVals(): TemplateScope;

  setState(update: StateUpdate<S>): void {
    const patch = typeof update === 'function' ? update(this.state) : update;
    this.state = { ...this.state, ...patch };
    this.forceUpdate();
  }

  forceUpdate(): void {
    this.rerender?.();
  }
}

export type ComponentClass<C extends Component<object, object>> = new () => C;

function snapshotInputs(root: Element): Map<string, string> {
  const values = new Map<string, string>();
  root.querySelectorAll<HTMLInputElement>(PRESERVED_INPUT_SELECTOR).forEach((input) => {
    values.set(input.id, input.value);
  });
  return values;
}

function restoreInputs(doc: Document, values: Map<string, string>): void {
  values.forEach((value, id) => {
    const input = doc.getElementById(id);
    if (input instanceof HTMLInputElement) input.value = value;
  });
}

export function mount<C extends Component<object, object>>(
  root: Element | null,
  template: Element | null,
  ComponentType: ComponentClass<C>,
): C {
  if (!root || !template) {
    throw new Error('[GorilaRuntime] Elementos #app e #tpl são obrigatórios para montar a página.');
  }

  const doc = root.ownerDocument;
  const renderer = new TemplateRenderer(doc);
  const instance = new ComponentType();

  instance.rerender = () => {
    const inputValues = snapshotInputs(root);
    const fragment = doc.createDocumentFragment();
    renderer.renderChildren(template, fragment, instance.renderVals());
    root.replaceChildren(fragment);
    restoreInputs(doc, inputValues);
  };

  instance.rerender();
  return instance;
}

export const GorilaRuntime = {
  Component,
  /** Nome antigo mantido por compatibilidade. */
  DCLogic: Component,
  mount,
} as const;

export type GorilaRuntimeApi = typeof GorilaRuntime;
