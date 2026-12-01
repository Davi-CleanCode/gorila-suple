/* Gerado a partir de src/ — não edite à mão. Rode `npm run compile`. */
"use strict";
(() => {
  // src/core/sanitize.ts
  var FORBIDDEN_PATH_KEYS = /* @__PURE__ */ new Set(["__proto__", "prototype", "constructor"]);
  var URL_ATTRIBUTES = /* @__PURE__ */ new Set([
    "href",
    "src",
    "action",
    "formaction",
    "srcset",
    "poster",
    "xlink:href"
  ]);
  var SAFE_URL = /^(?:(?:https?|mailto|tel):|[^&:/?#]*(?:[/?#]|$))/i;
  var UNSAFE_CSS_VALUE = /[;{}<>"'\\]|url\s*\(|expression\s*\(|@import/gi;
  function isForbiddenPathKey(key) {
    return FORBIDDEN_PATH_KEYS.has(key);
  }
  function isEventHandlerAttribute(name) {
    return /^on/i.test(name);
  }
  function isUrlAttribute(name) {
    return URL_ATTRIBUTES.has(name.toLowerCase());
  }
  function sanitizeUrl(value) {
    const trimmed = value.trim();
    return SAFE_URL.test(trimmed) ? trimmed : "#";
  }
  function sanitizeCssValue(value) {
    return value.replace(UNSAFE_CSS_VALUE, "");
  }

  // src/core/runtime.ts
  var TEXT_NODE = 3;
  var ELEMENT_NODE = 1;
  var BINDING = /\{\{\s*([^}]+?)\s*\}\}/g;
  var WHOLE_BINDING = /^\s*\{\{\s*([^}]+?)\s*\}\}\s*$/;
  var NUMBER_LITERAL = /^-?\d+(\.\d+)?$/;
  var PRESERVED_INPUT_SELECTOR = "input[id]";
  var identity = (value) => value;
  function resolvePath(scope, rawPath) {
    const path = rawPath.trim();
    if (path === "true") return true;
    if (path === "false") return false;
    if (NUMBER_LITERAL.test(path)) return Number(path);
    let value = scope;
    for (const key of path.split(".")) {
      if (value == null || isForbiddenPathKey(key)) return void 0;
      value = value[key];
    }
    return value;
  }
  function interpolate(text, scope, escape = identity) {
    return text.replace(BINDING, (_match, path) => {
      const value = resolvePath(scope, path);
      return value == null ? "" : escape(String(value));
    });
  }
  function wholeBinding(attributeValue) {
    var _a;
    const match = (attributeValue != null ? attributeValue : "").match(WHOLE_BINDING);
    return match ? (_a = match[1]) != null ? _a : null : null;
  }
  function templateChildren(node) {
    return node instanceof HTMLTemplateElement ? node.content : node;
  }
  var TemplateRenderer = class {
    constructor(doc) {
      this.doc = doc;
    }
    renderChildren(source, target, scope) {
      for (let child = templateChildren(source).firstChild; child; child = child.nextSibling) {
        this.renderNode(child, target, scope);
      }
    }
    renderNode(node, target, scope) {
      var _a;
      if (node.nodeType === TEXT_NODE) {
        target.appendChild(this.doc.createTextNode(interpolate((_a = node.nodeValue) != null ? _a : "", scope)));
        return;
      }
      if (node.nodeType !== ELEMENT_NODE) return;
      const element = node;
      switch (element.localName) {
        case "sc-for":
          this.renderLoop(element, target, scope);
          return;
        case "sc-if":
          this.renderConditional(element, target, scope);
          return;
        default:
          this.renderElement(element, target, scope);
      }
    }
    renderLoop(element, target, scope) {
      const listPath = wholeBinding(element.getAttribute("list"));
      const list = listPath ? resolvePath(scope, listPath) : null;
      if (!Array.isArray(list)) return;
      const alias = element.getAttribute("as") || "item";
      list.forEach((item, index) => {
        const itemScope = Object.create(scope);
        itemScope[alias] = item;
        itemScope.$index = index;
        this.renderChildren(element, target, itemScope);
      });
    }
    renderConditional(element, target, scope) {
      const conditionPath = wholeBinding(element.getAttribute("value"));
      if (conditionPath && resolvePath(scope, conditionPath)) {
        this.renderChildren(element, target, scope);
      }
    }
    renderElement(source, target, scope) {
      const element = this.doc.createElementNS(source.namespaceURI, source.localName);
      for (const attribute of Array.from(source.attributes)) {
        this.applyAttribute(element, attribute, scope);
      }
      this.renderChildren(source, element, scope);
      target.appendChild(element);
    }
    applyAttribute(element, attribute, scope) {
      const { name, value } = attribute;
      if (name.startsWith("hint-")) return;
      if (isEventHandlerAttribute(name)) {
        const handlerPath = wholeBinding(value);
        const handler = handlerPath ? resolvePath(scope, handlerPath) : null;
        if (typeof handler === "function") {
          element.addEventListener(name.slice(2).toLowerCase(), handler);
        }
        return;
      }
      if (isUrlAttribute(name)) {
        element.setAttribute(name, sanitizeUrl(interpolate(value, scope)));
        return;
      }
      const escape = name === "style" ? sanitizeCssValue : identity;
      element.setAttribute(name, interpolate(value, scope, escape));
    }
  };
  var Component = class {
    constructor(props = {}) {
      this.props = props;
      /** @internal definido por mount() */
      this.rerender = null;
    }
    setState(update) {
      const patch = typeof update === "function" ? update(this.state) : update;
      this.state = { ...this.state, ...patch };
      this.forceUpdate();
    }
    forceUpdate() {
      var _a;
      (_a = this.rerender) == null ? void 0 : _a.call(this);
    }
  };
  function snapshotInputs(root) {
    const values = /* @__PURE__ */ new Map();
    root.querySelectorAll(PRESERVED_INPUT_SELECTOR).forEach((input) => {
      values.set(input.id, input.value);
    });
    return values;
  }
  function restoreInputs(doc, values) {
    values.forEach((value, id) => {
      const input = doc.getElementById(id);
      if (input instanceof HTMLInputElement) input.value = value;
    });
  }
  function mount(root, template, ComponentType) {
    if (!root || !template) {
      throw new Error("[GorilaRuntime] Elementos #app e #tpl são obrigatórios para montar a página.");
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
  var GorilaRuntime = {
    Component,
    /** Nome antigo mantido por compatibilidade. */
    DCLogic: Component,
    mount
  };

  // src/core/runtime.global.ts
  window.GorilaRuntime = Object.freeze(GorilaRuntime);
})();
