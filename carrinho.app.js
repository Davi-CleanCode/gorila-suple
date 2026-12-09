/* Gerado a partir de src/ — não edite à mão. Rode `npm run compile`. */
"use strict";
(() => {
  // api/_catalog.mjs
  var CATALOG = {
    cre: { id: "cre", kind: "product", brand: "Integralmédica", name: "Creatina Hardcore 300g", price: 6e3, image: "assets/produtos/creatina-hardcore-300g.webp" },
    whey: { id: "whey", kind: "product", brand: "Synthesize", name: "Whey 100% Concentrado 907g", price: 12990, image: "assets/produtos/whey-synthesize-907g.webp" },
    pre: { id: "pre", kind: "product", brand: "Darkness", name: "Pré-treino Évora XT 300g", price: 9990, image: "assets/produtos/evora-xt-300g.webp" },
    bope: { id: "bope", kind: "product", brand: "Black Skull", name: "Pré-treino B.O.P.E 300g", price: 5e3, image: "assets/produtos/bope-black-skull-300g.webp" },
    crisp: { id: "crisp", kind: "product", brand: "Integralmédica", name: "Protein Crisp Bar 45g", price: 990, image: "assets/produtos/protein-crisp-bar.webp" },
    "kit-alta": {
      id: "kit-alta",
      kind: "kit",
      brand: "Kit com 10% OFF",
      name: "Kit Alta Performance",
      price: 26082,
      image: "assets/kits/kit-alta.webp",
      includes: ["Pré-treino Évora XT 300g", "Creatina Hardcore 300g", "Whey 100% Concentrado 907g"],
      parts: ["pre", "cre", "whey"]
    },
    "kit-iniciante": {
      id: "kit-iniciante",
      kind: "kit",
      brand: "Kit com 10% OFF",
      name: "Kit Iniciante",
      price: 17091,
      image: "assets/kits/kit-iniciante.webp",
      includes: ["Whey 100% Concentrado 907g", "Creatina Hardcore 300g"],
      parts: ["whey", "cre"]
    },
    "kit-40": {
      id: "kit-40",
      kind: "kit",
      brand: "Kit com 10% OFF",
      name: "Kit 40+",
      price: 32382,
      image: "assets/kits/kit-40.webp",
      includes: ["Creatina Hardcore 300g", "Whey 100% Concentrado 907g", "Ômega 3 120 cápsulas"],
      parts: ["cre", "whey", "omega-3"]
    }
  };
  var AVAILABILITY = {};
  var ID_RE = /^[a-z0-9-]{2,40}$/;
  var IMAGE_RE = /^(assets\/produtos\/[a-z0-9._-]+|https:\/\/xkrhxzvxglszswxfudun\.supabase\.co\/storage\/v1\/object\/public\/produtos\/[A-Za-z0-9._-]+)$/;
  var CATEGORIES = ["pre-treino", "proteina", "creatina", "barras", "outros"];
  var txt = (v, max) => typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max) : "";
  function applyLiveCatalog(rows) {
    if (!Array.isArray(rows)) return;
    for (const row of rows) {
      const r = (
        /** @type {Record<string, unknown>} */
        row != null ? row : {}
      );
      if (typeof r.id !== "string" || !ID_RE.test(r.id)) continue;
      let item = Object.prototype.hasOwnProperty.call(CATALOG, r.id) ? CATALOG[r.id] : void 0;
      if (!item) {
        if (r.kind !== "product" || !Number.isInteger(r.price)) continue;
        item = { id: r.id, kind: "product", brand: "", name: r.id, price: 0, fromPanel: true };
        CATALOG[r.id] = item;
      }
      const brand = txt(r.brand, 60);
      if (brand) item.brand = brand;
      const description = txt(r.description, 140);
      if (description) item.description = description;
      if (typeof r.category === "string" && CATEGORIES.includes(r.category)) item.category = r.category;
      if (typeof r.image_url === "string" && IMAGE_RE.test(r.image_url)) item.image = r.image_url;
      if (Number.isInteger(r.price) && /** @type {number} */
      r.price > 0 && /** @type {number} */
      r.price < 1e7) item.price = /** @type {number} */
      r.price;
      if (typeof r.name === "string" && r.name.trim()) item.name = r.name.trim().slice(0, 120);
      AVAILABILITY[item.id] = { available: r.available !== false, visible: r.visible !== false };
    }
  }
  var isAvailable = (id) => {
    var _a, _b;
    return ((_a = AVAILABILITY[id]) == null ? void 0 : _a.available) !== false && ((_b = AVAILABILITY[id]) == null ? void 0 : _b.visible) !== false;
  };
  var MAX_QUANTITY = 20;
  var MAX_CART_LINES = 15;
  var FREE_SHIPPING_FROM = 2e4;
  var SHIPPING_ZONES = Object.freeze([
    { from: 1e3, to: 1599, region: "Centro", price: 7090 },
    { from: 1600, to: 1999, region: "Centro expandido", price: 8190 },
    { from: 2e3, to: 2999, region: "Zona Norte", price: 6690 },
    { from: 3e3, to: 3999, region: "Zona Leste", price: 5590 },
    { from: 4e3, to: 4999, region: "Zona Sul", price: 8990 },
    { from: 5e3, to: 5899, region: "Zona Oeste", price: 8190 },
    { from: 8e3, to: 8499, region: "Zona Leste (extremo)", price: 3490 },
    { from: 7e3, to: 7399, region: "Guarulhos", price: 4790 },
    { from: 7400, to: 7499, region: "Arujá", price: 2090 },
    { from: 8500, to: 8549, region: "Ferraz de Vasconcelos", price: 2690 },
    { from: 8550, to: 8569, region: "Poá", price: 2290 },
    { from: 8570, to: 8599, region: "Itaquaquecetuba", price: 1490 },
    { from: 8600, to: 8699, region: "Suzano", price: 2490 },
    { from: 8700, to: 8899, region: "Mogi das Cruzes", price: 3690 }
  ]);
  function normalizeCep(cep) {
    const digits = String(cep != null ? cep : "").replace(/\D/g, "");
    return digits.length === 8 ? digits : null;
  }
  function shippingFor(cep, subtotal) {
    const digits = normalizeCep(cep);
    if (!digits) return null;
    const prefix = Number(digits.slice(0, 5));
    const zone = SHIPPING_ZONES.find((z) => prefix >= z.from && prefix <= z.to);
    if (!zone) return null;
    const free = subtotal >= FREE_SHIPPING_FROM;
    return { price: free ? 0 : zone.price, region: zone.region, free };
  }
  function sanitizeLines(lines) {
    var _a;
    if (!Array.isArray(lines)) return [];
    const merged = /* @__PURE__ */ new Map();
    for (const line of lines.slice(0, MAX_CART_LINES)) {
      if (!line || typeof line !== "object") continue;
      const id = (
        /** @type {{ id?: unknown }} */
        line.id
      );
      const qty = Number(
        /** @type {{ qty?: unknown }} */
        line.qty
      );
      if (typeof id !== "string" || !Object.prototype.hasOwnProperty.call(CATALOG, id)) continue;
      if (!Number.isInteger(qty) || qty < 1) continue;
      merged.set(id, Math.min(MAX_QUANTITY, ((_a = merged.get(id)) != null ? _a : 0) + qty));
    }
    return [...merged].map(([id, qty]) => ({ id, qty }));
  }
  function subtotalOf(lines) {
    return lines.reduce((total, line) => total + CATALOG[line.id].price * line.qty, 0);
  }

  // src/shared/live.ts
  var CATALOG_EVENT = "ff:catalog";
  var CACHE_KEY = "ff-catalog-v1";
  var CACHE_MS = 6e4;
  var pending = null;
  function apply(items) {
    applyLiveCatalog(items);
    window.dispatchEvent(new CustomEvent(CATALOG_EVENT));
  }
  function loadLiveCatalog() {
    if (pending) return pending;
    pending = (async () => {
      var _a;
      try {
        const cached = JSON.parse((_a = sessionStorage.getItem(CACHE_KEY)) != null ? _a : "null");
        if (cached && Date.now() - cached.at < CACHE_MS) return apply(cached.items);
      } catch {
      }
      try {
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), 5e3);
        const r = await fetch("/api/catalog", { signal: controller.signal });
        window.clearTimeout(timer);
        if (!r.ok) return;
        const data = await r.json();
        try {
          sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), items: data.items }));
        } catch {
        }
        apply(data.items);
      } catch {
      }
    })();
    return pending;
  }

  // api/_supabase.mjs
  var SUPABASE_URL = "https://xkrhxzvxglszswxfudun.supabase.co";
  var SUPABASE_KEY = "sb_publishable_-U4zoNjM1hJmd83hxkJYKQ_RqQItNGF";

  // src/shared/account.ts
  var KEY = "ff-account-v1";
  var ACCOUNT_EVENT = "ff:account";
  function decodeJwt(token) {
    var _a;
    try {
      const part = (_a = token.split(".")[1]) != null ? _a : "";
      const json = atob(part.replace(/-/g, "+").replace(/_/g, "/"));
      return JSON.parse(decodeURIComponent(Array.from(json, (c) => `%${c.charCodeAt(0).toString(16).padStart(2, "0")}`).join("")));
    } catch {
      return {};
    }
  }
  function fromTokens(access, refresh, expiresIn) {
    var _a, _b, _c, _d, _e, _f;
    const claims = decodeJwt(access);
    const meta = (_a = claims.user_metadata) != null ? _a : {};
    return {
      access_token: access,
      refresh_token: refresh,
      expires_at: Math.floor(Date.now() / 1e3) + expiresIn,
      email: String((_b = claims.email) != null ? _b : ""),
      name: String((_d = (_c = meta.full_name) != null ? _c : meta.name) != null ? _d : ""),
      avatar: /^https:\/\/lh\d\.googleusercontent\.com\//.test(String((_e = meta.avatar_url) != null ? _e : "")) ? String(meta.avatar_url) : "",
      id: String((_f = claims.sub) != null ? _f : "")
    };
  }
  function read() {
    var _a;
    try {
      const s = JSON.parse((_a = localStorage.getItem(KEY)) != null ? _a : "null");
      return s && typeof s.access_token === "string" ? s : null;
    } catch {
      return null;
    }
  }
  function save(s) {
    try {
      if (s) localStorage.setItem(KEY, JSON.stringify(s));
      else localStorage.removeItem(KEY);
    } catch {
    }
    window.dispatchEvent(new CustomEvent(ACCOUNT_EVENT));
  }
  function loginWithGoogle(returnPath = "/conta") {
    const redirect = `${location.origin}${returnPath}`;
    location.assign(`${SUPABASE_URL}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(redirect)}`);
  }
  function currentAccount() {
    return read();
  }
  async function accountToken() {
    const s = read();
    if (!s) return null;
    if (s.expires_at - 60 > Date.now() / 1e3) return s.access_token;
    try {
      const r = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
        method: "POST",
        headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: s.refresh_token })
      });
      if (!r.ok) throw new Error("refresh");
      const data = await r.json();
      const next = fromTokens(data.access_token, data.refresh_token, data.expires_in);
      save(next);
      return next.access_token;
    } catch {
      save(null);
      return null;
    }
  }
  async function rest(path, init = {}) {
    var _a;
    const token = await accountToken();
    if (!token) throw new Error("login");
    const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
      ...init,
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...(_a = init.headers) != null ? _a : {} }
    });
    if (!r.ok) throw new Error(`rest ${r.status}`);
    const text = await r.text();
    return text ? JSON.parse(text) : null;
  }
  async function loadProfile() {
    var _a;
    const s = read();
    if (!s) return null;
    const rows = await rest(`customers?id=eq.${encodeURIComponent(s.id)}&select=name,phone,cep,street,number,complement,district`);
    return (_a = rows[0]) != null ? _a : null;
  }
  async function saveProfile(profile) {
    const s = read();
    if (!s) throw new Error("login");
    await rest("customers?on_conflict=id", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify({ id: s.id, ...profile, updated_at: (/* @__PURE__ */ new Date()).toISOString() })
    });
  }

  // src/shared/track.ts
  var TRACK_EVENT = "ff:track";
  function track(detail) {
    window.dispatchEvent(new CustomEvent(TRACK_EVENT, { detail }));
  }
  function pixelCookies() {
    const read2 = (key) => {
      const match = document.cookie.split("; ").find((part) => part.startsWith(`${key}=`));
      return match ? decodeURIComponent(match.slice(key.length + 1)) : "";
    };
    return { fbp: read2("_fbp"), fbc: read2("_fbc") };
  }
  function adsConsent() {
    var _a;
    try {
      const saved = JSON.parse((_a = window.localStorage.getItem("gorila-consent-v1")) != null ? _a : "null");
      return (saved == null ? void 0 : saved.analytics) === true;
    } catch {
      return false;
    }
  }

  // src/shared/cart.ts
  var STORAGE_KEY = "ff-cart-v1";
  var CART_EVENT = "ff:cart";
  function readCart() {
    var _a;
    try {
      return sanitizeLines(JSON.parse((_a = window.localStorage.getItem(STORAGE_KEY)) != null ? _a : "[]"));
    } catch {
      return [];
    }
  }
  function writeCart(lines) {
    const clean = sanitizeLines(lines);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
    } catch {
    }
    window.dispatchEvent(new CustomEvent(CART_EVENT));
    return clean;
  }
  function addToCart(id, qty = 1) {
    if (!Object.prototype.hasOwnProperty.call(CATALOG, id) || !isAvailable(id)) return readCart();
    const lines = readCart();
    const existing = lines.find((line) => line.id === id);
    const next = existing ? lines.map((line) => line.id === id ? { id, qty: Math.min(MAX_QUANTITY, line.qty + qty) } : line) : [...lines, { id, qty }];
    track({ name: "AddToCart", params: { content_ids: [id], content_type: "product", currency: "BRL", value: CATALOG[id].price * qty / 100 } });
    return writeCart(next);
  }
  function setQuantity(id, qty) {
    const lines = readCart();
    if (qty < 1) return writeCart(lines.filter((line) => line.id !== id));
    return writeCart(lines.map((line) => line.id === id ? { id, qty: Math.min(MAX_QUANTITY, qty) } : line));
  }

  // src/shared/money.ts
  function cents(value) {
    if (!Number.isSafeInteger(value) || value < 0) {
      throw new RangeError(`Valor em centavos inválido: ${value}`);
    }
    return value;
  }
  var brlFormatter = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
  function formatBRL(value) {
    return brlFormatter.format(value / 100);
  }

  // src/shared/order.ts
  var STORAGE_KEY2 = "ff-last-order-v1";
  var MAX_AGE_MS = 3 * 24 * 60 * 60 * 1e3;
  function saveLastOrder(order) {
    try {
      window.localStorage.setItem(STORAGE_KEY2, JSON.stringify(order));
    } catch {
    }
  }

  // src/pages/carrinho.app.ts
  var ROOT_ID = "cart-root";
  var CHECKOUT_ENDPOINT = "/api/checkout";
  var UPSELL_ID = "pre";
  var CEP_STORAGE_KEY = "ff-cep-v1";
  var SHIPPING_ENDPOINT = "/api/frete";
  function h(tag, props = {}, ...children) {
    const el = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
      if (value === void 0 || value === false) continue;
      if (key === "class") el.className = String(value);
      else el.setAttribute(key, value === true ? "" : value);
    }
    for (const child of children) {
      if (child === null || child === void 0 || child === false) continue;
      el.append(typeof child === "string" ? document.createTextNode(child) : child);
    }
    return el;
  }
  var brl = (value) => formatBRL(cents(value));
  function savedCep() {
    var _a;
    try {
      return (_a = window.localStorage.getItem(CEP_STORAGE_KEY)) != null ? _a : "";
    } catch {
      return "";
    }
  }
  function saveCep(cep) {
    try {
      window.localStorage.setItem(CEP_STORAGE_KEY, cep);
    } catch {
    }
  }
  function formatCep(value) {
    const digits = value.replace(/\D/g, "").slice(0, 8);
    return digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits;
  }
  function formatPhone(value) {
    const d = value.replace(/\D/g, "").slice(0, 11);
    if (d.length <= 2) return d;
    if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
    return `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}`;
  }
  var FIELD_LABELS = {
    name: "nome e sobrenome",
    email: "e-mail",
    phone: "WhatsApp com DDD",
    cep: "CEP",
    street: "rua",
    number: "número",
    district: "bairro"
  };
  var ERROR_MESSAGES = {
    checkout_not_configured: "O pagamento online está sendo configurado. Fale com o atendimento para finalizar o pedido.",
    outside_delivery_area: "Por enquanto entregamos só na cidade de São Paulo e no Alto Tietê. Confira o CEP.",
    empty_cart: "Seu carrinho está vazio.",
    unavailable: "Um item do carrinho acabou de esgotar. Atualize a página e remova o item para continuar.",
    too_many_requests: "Muitas tentativas seguidas. Espere um minuto e tente de novo.",
    payment_provider_unreachable: "Não conseguimos falar com o Mercado Pago agora. Tente de novo em instantes.",
    payment_provider_error: "O Mercado Pago recusou a criação do pagamento. Tente de novo ou fale com o atendimento."
  };
  function googleButton() {
    const button = h("button", { type: "button", class: "co-google" }, "Entrar com Google");
    button.addEventListener("click", () => loginWithGoogle("/carrinho"));
    return button;
  }
  var CheckoutPage = class {
    constructor(root2) {
      this.root = root2;
      this.lines = readCart();
      this.cep = savedCep();
      this.busy = false;
      this.message = "";
      this.fieldErrors = /* @__PURE__ */ new Set();
      this.form = {};
      this.quoteState = { status: "idle" };
      window.addEventListener(CATALOG_EVENT, () => {
        this.lines = readCart();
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
    async prefillFromAccount() {
      const account = currentAccount();
      if (!account) return;
      try {
        const profile = await loadProfile();
        const fill = (key, value) => {
          if (value && !this.form[key]) this.form[key] = value;
        };
        fill("email", account.email);
        fill("name", (profile == null ? void 0 : profile.name) || account.name);
        fill("phone", (profile == null ? void 0 : profile.phone) ? formatPhone(profile.phone) : "");
        fill("street", profile == null ? void 0 : profile.street);
        fill("number", profile == null ? void 0 : profile.number);
        fill("complement", profile == null ? void 0 : profile.complement);
        fill("district", profile == null ? void 0 : profile.district);
        if ((profile == null ? void 0 : profile.cep) && !normalizeCep(this.cep)) {
          this.cep = formatCep(profile.cep);
          void this.fetchQuote(this.cep);
        }
        this.render();
      } catch {
      }
    }
    subtotal() {
      return subtotalOf(this.lines);
    }
    /** Frete da cotação (distância) com o frete grátis aplicado pelo subtotal atual. */
    shipping() {
      const cep = normalizeCep(this.cep);
      if (!cep) return null;
      const free = this.subtotal() >= FREE_SHIPPING_FROM;
      const q = this.quoteState;
      if (q.status === "ok" && q.quote.cep === cep) return { price: free ? 0 : q.quote.basePrice, region: q.quote.region, free };
      if (q.status === "outside" && q.cep === cep) return null;
      if (q.status === "loading") return null;
      return shippingFor(cep, this.subtotal());
    }
    async fetchQuote(cep) {
      const digits = normalizeCep(cep);
      if (!digits) return;
      this.quoteState = { status: "loading", cep: digits };
      this.render();
      try {
        const res = await fetch(`${SHIPPING_ENDPOINT}?cep=${digits}&subtotal=${this.subtotal()}`);
        if (normalizeCep(this.cep) !== digits) return;
        if (res.status === 422 || res.status === 400) {
          this.quoteState = { status: "outside", cep: digits };
        } else if (res.ok) {
          const data = await res.json();
          this.quoteState = { status: "ok", quote: { cep: digits, basePrice: data.basePrice, region: data.region, address: data.address } };
          if (!this.form.street && data.address.street) this.form.street = data.address.street;
          if (!this.form.district && data.address.district) this.form.district = data.address.district;
        } else {
          this.quoteState = { status: "idle" };
        }
      } catch {
        this.quoteState = { status: "idle" };
      }
      this.render();
    }
    render() {
      var _a;
      const focusedId = document.activeElement instanceof HTMLElement ? document.activeElement.id : "";
      this.root.replaceChildren(this.lines.length ? this.full() : this.empty());
      if (focusedId) (_a = document.getElementById(focusedId)) == null ? void 0 : _a.focus();
    }
    empty() {
      return h(
        "div",
        { class: "co-empty" },
        h("p", { class: "co-lede" }, "Seu carrinho está vazio."),
        h("a", { class: "co-btn", href: "index.html#produtos" }, "Ver suplementos")
      );
    }
    full() {
      return h("div", { class: "co-grid" }, this.itemsColumn(), this.summaryColumn());
    }
    itemsColumn() {
      const count = this.lines.reduce((t, l) => t + l.qty, 0);
      const hasUpsell = this.lines.some((l) => l.id === UPSELL_ID || l.id === "kit-alta");
      return h(
        "div",
        { class: "co-items" },
        h("p", { class: "co-lede" }, `${count} ${count === 1 ? "item escolhido" : "itens escolhidos"}`),
        ...this.lines.map((line) => this.itemRow(line)),
        !hasUpsell && this.upsell(),
        h("a", { class: "co-link", href: "index.html#produtos" }, "Continuar comprando")
      );
    }
    itemRow(line) {
      const item = CATALOG[line.id];
      if (!item) return h("div");
      const dec = h("button", { type: "button", class: "co-step", "aria-label": `Diminuir quantidade de ${item.name}` }, "−");
      const inc = h("button", { type: "button", class: "co-step", "aria-label": `Aumentar quantidade de ${item.name}`, disabled: line.qty >= MAX_QUANTITY }, "+");
      const remove = h("button", { type: "button", class: "co-remove", "aria-label": `Remover ${item.name}` }, "Remover");
      dec.addEventListener("click", () => setQuantity(line.id, line.qty - 1));
      inc.addEventListener("click", () => setQuantity(line.id, line.qty + 1));
      remove.addEventListener("click", () => setQuantity(line.id, 0));
      const thumb = item.image ? h("img", { src: item.image, alt: "", width: "80", height: "80", loading: "lazy", class: item.kind === "kit" ? "co-thumb co-thumb--photo" : "co-thumb" }) : h("span", { class: "co-thumb co-thumb--empty", "aria-hidden": "true" }, "FF");
      return h(
        "article",
        { class: "co-item" },
        thumb,
        h(
          "div",
          { class: "co-item-info" },
          h("span", { class: "co-brand" }, item.brand),
          h("h3", { class: "co-name" }, item.name),
          item.includes && h("span", { class: "co-meta" }, `Inclui: ${item.includes.join(", ")}`),
          h("span", { class: "co-meta" }, `${brl(item.price)} cada`),
          !isAvailable(line.id) && h("span", { class: "co-error" }, "Esgotado. Remova para finalizar a compra.")
        ),
        h("div", { class: "co-qty", role: "group", "aria-label": "Quantidade" }, dec, h("span", { "aria-live": "polite" }, String(line.qty)), inc),
        h("strong", { class: "co-line-total" }, brl(item.price * line.qty)),
        remove
      );
    }
    upsell() {
      var _a, _b;
      const item = CATALOG[UPSELL_ID];
      const add = h("button", { type: "button", class: "co-btn co-btn--dark" }, "Adicionar");
      add.addEventListener("click", () => addToCart(UPSELL_ID, 1));
      return h(
        "div",
        { class: "co-upsell" },
        h("div", {}, h("strong", {}, "Combine com um pré-treino"), h("span", { class: "co-meta" }, `${(_a = item == null ? void 0 : item.name) != null ? _a : ""} · ${brl((_b = item == null ? void 0 : item.price) != null ? _b : 0)}`)),
        add
      );
    }
    summaryColumn() {
      var _a;
      const subtotal = this.subtotal();
      const ship = this.shipping();
      const cepDigits = normalizeCep(this.cep);
      const missing = FREE_SHIPPING_FROM - subtotal;
      const cepInput = h("input", {
        id: "co-cep",
        name: "cep",
        inputmode: "numeric",
        autocomplete: "postal-code",
        maxlength: "9",
        placeholder: "00000-000",
        value: formatCep(this.cep),
        "aria-invalid": this.fieldErrors.has("cep") ? "true" : void 0,
        required: true
      });
      cepInput.addEventListener("input", () => {
        cepInput.value = formatCep(cepInput.value);
        const digits = cepInput.value.replace(/\D/g, "");
        const wasComplete = this.cep.replace(/\D/g, "").length === 8;
        this.cep = digits;
        if (digits.length === 8) {
          saveCep(digits);
          this.fieldErrors.delete("cep");
          void this.fetchQuote(digits);
        } else if (wasComplete) {
          this.quoteState = { status: "idle" };
          this.render();
        }
      });
      let shippingLine;
      if (!cepDigits) shippingLine = h("span", { class: "co-meta" }, "Digite o CEP para calcular o frete.");
      else if (this.quoteState.status === "loading") shippingLine = h("span", { class: "co-meta" }, "Calculando o frete…");
      else if (!ship) shippingLine = h("span", { class: "co-error" }, "Por enquanto entregamos só na cidade de São Paulo e no Alto Tietê.");
      else shippingLine = h("span", { class: "co-meta" }, `Motoboy · ${ship.region}`);
      const total = subtotal + ((_a = ship == null ? void 0 : ship.price) != null ? _a : 0);
      return h(
        "aside",
        { class: "co-summary", "aria-label": "Resumo e entrega" },
        h("h2", { class: "co-h2" }, "Resumo"),
        h("div", { class: "co-row" }, h("span", {}, "Subtotal"), h("strong", {}, brl(subtotal))),
        h("label", { class: "co-label", for: "co-cep" }, "CEP de entrega"),
        cepInput,
        h("div", { class: "co-row" }, h("span", {}, "Frete"), h("strong", {}, ship ? ship.free ? "Grátis" : brl(ship.price) : "—")),
        shippingLine,
        missing > 0 ? h("p", { class: "co-free" }, `Faltam ${brl(missing)} para frete grátis.`) : h("p", { class: "co-free co-free--ok" }, "Você ganhou frete grátis."),
        h("div", { class: "co-row co-total" }, h("span", {}, "Total"), h("strong", {}, brl(total))),
        this.deliveryForm()
      );
    }
    field(id, label, attrs, format) {
      var _a, _b;
      const input = h("input", {
        id: `co-${id}`,
        name: id,
        value: (_a = this.form[id]) != null ? _a : "",
        required: (_b = attrs.required) != null ? _b : true,
        "aria-invalid": this.fieldErrors.has(id) ? "true" : void 0,
        ...attrs
      });
      input.addEventListener("input", () => {
        if (format) input.value = format(input.value);
        this.form[id] = input.value;
        if (this.fieldErrors.delete(id)) input.removeAttribute("aria-invalid");
      });
      return h("div", { class: "co-field" }, h("label", { class: "co-label", for: `co-${id}` }, label), input);
    }
    deliveryForm() {
      var _a;
      const consent = h("input", { type: "checkbox", id: "co-consent", name: "consent", required: true, checked: this.form.consent === "1" });
      consent.addEventListener("change", () => {
        this.form.consent = consent.checked ? "1" : "";
      });
      const submit = h("button", { type: "submit", class: "co-btn co-btn--pay", disabled: this.busy }, this.busy ? "Abrindo o pagamento…" : "Pagar");
      const form = h(
        "form",
        { class: "co-form", novalidate: true, "aria-describedby": "co-pay-note" },
        h("h2", { class: "co-h2" }, "Dados para entrega"),
        currentAccount() ? h("p", { class: "co-meta co-account" }, `Conectado como ${(_a = currentAccount()) == null ? void 0 : _a.email}. Seus dados ficam salvos para a próxima compra.`) : h("p", { class: "co-meta co-account" }, googleButton(), " para preencher e salvar seus dados. Ou compre sem conta."),
        this.field("name", "Nome e sobrenome", { autocomplete: "name", maxlength: "80" }),
        this.field("email", "E-mail", { type: "email", autocomplete: "email", maxlength: "120" }),
        this.field("phone", "WhatsApp com DDD", { type: "tel", autocomplete: "tel-national", inputmode: "tel", maxlength: "16" }, formatPhone),
        this.field("street", "Rua", { autocomplete: "address-line1", maxlength: "120" }),
        h(
          "div",
          { class: "co-two" },
          this.field("number", "Número", { autocomplete: "off", maxlength: "12", inputmode: "numeric" }),
          this.field("complement", "Complemento", { autocomplete: "address-line2", maxlength: "60", required: false })
        ),
        this.field("district", "Bairro", { autocomplete: "address-level3", maxlength: "60" }),
        h(
          "label",
          { class: "co-check", for: "co-consent" },
          consent,
          h("span", {}, "Li e aceito os ", h("a", { href: "termos.html" }, "termos de uso"), " e a ", h("a", { href: "privacidade.html" }, "política de privacidade"), ".")
        ),
        this.message && h("p", { class: "co-error", role: "alert" }, this.message),
        submit,
        h("p", { id: "co-pay-note", class: "co-meta" }, "Você escolhe Pix ou cartão (até 12x) na página segura do Mercado Pago. A Final Form não recebe nem guarda os dados do seu cartão.")
      );
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        void this.pay();
      });
      return form;
    }
    validate() {
      var _a, _b, _c, _d, _e, _f;
      const soldOut = this.lines.filter((l) => !isAvailable(l.id));
      if (soldOut.length) {
        this.message = `Esgotado: ${soldOut.map((l) => {
          var _a2, _b2;
          return (_b2 = (_a2 = CATALOG[l.id]) == null ? void 0 : _a2.name) != null ? _b2 : l.id;
        }).join(", ")}. Remova do carrinho para continuar.`;
        return false;
      }
      const errors = /* @__PURE__ */ new Set();
      const f = this.form;
      if (((_a = f.name) != null ? _a : "").trim().split(/\s+/).length < 2) errors.add("name");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(((_b = f.email) != null ? _b : "").trim())) errors.add("email");
      const phone = ((_c = f.phone) != null ? _c : "").replace(/\D/g, "");
      if (phone.length < 10 || phone.length > 11) errors.add("phone");
      if (!normalizeCep(this.cep) || !this.shipping()) errors.add("cep");
      if (((_d = f.street) != null ? _d : "").trim().length < 3) errors.add("street");
      if (!((_e = f.number) != null ? _e : "").trim()) errors.add("number");
      if (((_f = f.district) != null ? _f : "").trim().length < 2) errors.add("district");
      this.fieldErrors = errors;
      if (errors.size) {
        this.message = `Confira: ${[...errors].map((key) => {
          var _a2;
          return (_a2 = FIELD_LABELS[key]) != null ? _a2 : key;
        }).join(", ")}.`;
        return false;
      }
      if (f.consent !== "1") {
        this.message = "Para continuar, aceite os termos de uso e a política de privacidade.";
        return false;
      }
      return true;
    }
    async pay() {
      var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l, _m, _n;
      if (this.busy) return;
      this.message = "";
      if (!this.validate()) {
        this.render();
        const first = [...this.fieldErrors][0];
        (_a = document.getElementById(first ? `co-${first}` : "co-consent")) == null ? void 0 : _a.focus();
        return;
      }
      this.busy = true;
      this.render();
      const subtotal = subtotalOf(this.lines);
      track({
        name: "InitiateCheckout",
        params: { content_ids: this.lines.map((l) => l.id), content_type: "product", num_items: this.lines.reduce((n, l) => n + l.qty, 0), currency: "BRL", value: subtotal / 100 }
      });
      try {
        const response = await fetch(CHECKOUT_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            items: this.lines,
            customer: { ...this.form, cep: this.cep, consent: void 0 },
            tracking: { consent: adsConsent(), ...pixelCookies() },
            account_token: (_b = await accountToken()) != null ? _b : void 0
          })
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok || !data.url) {
          if ((_c = data.fields) == null ? void 0 : _c.length) this.fieldErrors = new Set(data.fields);
          this.message = (_e = ERROR_MESSAGES[(_d = data.error) != null ? _d : ""]) != null ? _e : "Não foi possível abrir o pagamento. Confira os dados e tente de novo.";
          return;
        }
        const host = new URL(data.url).hostname;
        if (!/(^|\.)mercadopago\.com\.br$/.test(host)) {
          this.message = "Endereço de pagamento inválido. Fale com o atendimento.";
          return;
        }
        if (currentAccount()) {
          const f = this.form;
          await saveProfile({
            name: (_f = f.name) != null ? _f : "",
            phone: ((_g = f.phone) != null ? _g : "").replace(/\D/g, ""),
            cep: (_h = normalizeCep(this.cep)) != null ? _h : "",
            street: (_i = f.street) != null ? _i : "",
            number: (_j = f.number) != null ? _j : "",
            complement: (_k = f.complement) != null ? _k : "",
            district: (_l = f.district) != null ? _l : ""
          }).catch(() => {
          });
        }
        if (data.order && data.totals) {
          const f = this.form;
          saveLastOrder({
            id: data.order,
            createdAt: (/* @__PURE__ */ new Date()).toISOString(),
            items: this.lines.map((l) => {
              var _a2, _b2, _c2, _d2;
              return { id: l.id, name: (_b2 = (_a2 = CATALOG[l.id]) == null ? void 0 : _a2.name) != null ? _b2 : l.id, qty: l.qty, price: (_d2 = (_c2 = CATALOG[l.id]) == null ? void 0 : _c2.price) != null ? _d2 : 0 };
            }),
            subtotal: data.totals.subtotal,
            shipping: data.totals.shipping,
            total: data.totals.total,
            customer: { name: (_m = f.name) != null ? _m : "", phone: (_n = f.phone) != null ? _n : "" },
            address: `${f.street}, ${f.number}${f.complement ? ` - ${f.complement}` : ""} - ${f.district} - CEP ${formatCep(this.cep)}`
          });
        }
        window.location.assign(data.url);
      } catch {
        this.message = "Sem conexão. Confira a internet e tente de novo.";
      } finally {
        this.busy = false;
        if (this.message) this.render();
      }
    }
  };
  var root = document.getElementById(ROOT_ID);
  if (root) new CheckoutPage(root);
})();
