/* Gerado a partir de src/ — não edite à mão. Rode `npm run compile`. */
"use strict";
(() => {
  // src/core/page.ts
  var HYDRATION_DELAY_MS = 1200;
  var APP_SELECTOR = "app";
  var TEMPLATE_SELECTOR = "tpl";
  function runtime() {
    if (!window.GorilaRuntime) {
      throw new Error("[Final Form] runtime.js precisa ser carregado antes do script da página.");
    }
    return window.GorilaRuntime;
  }
  var PageComponent = runtime().Component;
  function mountPage(ComponentType) {
    const root = document.getElementById(APP_SELECTOR);
    const instance = runtime().mount(root, document.getElementById(TEMPLATE_SELECTOR), ComponentType);
    window.setTimeout(() => root == null ? void 0 : root.classList.add("hydrated"), HYDRATION_DELAY_MS);
    return instance;
  }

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

  // src/shared/money.ts
  function cents(value) {
    if (!Number.isSafeInteger(value) || value < 0) {
      throw new RangeError(`Valor em centavos inválido: ${value}`);
    }
    return value;
  }
  function multiply(price, quantity) {
    return cents(price * quantity);
  }
  function sum(values) {
    return cents(values.reduce((total, value) => total + value, 0));
  }
  var brlFormatter = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
  function formatBRL(value) {
    return brlFormatter.format(value / 100);
  }

  // src/shared/catalog.ts
  var PRODUCTS = {
    creatina: { id: "cre", brand: "Integralmédica", name: "Creatina Hardcore 300g", price: cents(6e3) },
    whey: { id: "whey", brand: "Synthesize", name: "Whey 100% Concentrado 907g", price: cents(12990) },
    preTreino: { id: "pre", brand: "Darkness", name: "Pré-treino Évora XT 300g", price: cents(9990) }
  };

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

  // src/shared/track.ts
  var TRACK_EVENT = "ff:track";
  function track(detail) {
    window.dispatchEvent(new CustomEvent(TRACK_EVENT, { detail }));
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

  // src/shared/quantity.ts
  var MIN_QUANTITY = 1;
  var MAX_QUANTITY2 = 20;
  function clampQuantity(quantity) {
    if (!Number.isFinite(quantity)) return MIN_QUANTITY;
    return Math.min(MAX_QUANTITY2, Math.max(MIN_QUANTITY, Math.trunc(quantity)));
  }

  // src/shared/theme.ts
  var COLORS = {
    wine: "#42121A",
    cream: "#F1EADC",
    ink: "#1D1512",
    brandRed: "#D30310",
    transparent: "transparent",
    creamBorder: "rgba(241,234,220,.25)",
    creamBorderSoft: "rgba(241,234,220,.2)",
    redTint: "rgba(211,3,16,.12)",
    redTintStrong: "rgba(211,3,16,.15)"
  };
  function pillColors(active) {
    return active ? { bg: COLORS.wine, fg: COLORS.cream } : { bg: COLORS.transparent, fg: COLORS.ink };
  }

  // src/pages/produto.app.ts
  var MAIN_PRODUCT = PRODUCTS.creatina;
  var priceOf = (product) => {
    var _a, _b;
    return cents((_b = (_a = CATALOG[product.id]) == null ? void 0 : _a.price) != null ? _b : product.price);
  };
  var CHECK_MARK = "✓";
  var THUMBNAIL_COUNT = 4;
  var TRUST_BADGES = ["Original com nota fiscal", "Lote e validade conferidos", "Entrega rápida em SP"];
  var PAIRINGS = [
    { product: PRODUCTS.whey, reason: "Proteína para a recuperação" },
    { product: PRODUCTS.preTreino, reason: "Energia para treinos intensos" }
  ];
  var INFO_TABS = [
    {
      label: "Para que serve",
      title: "Para que serve",
      body: "A creatina auxilia no aumento do desempenho físico durante exercícios repetidos de curta duração e alta intensidade, como a musculação.\nÉ um dos suplementos mais estudados do mercado e funciona com uso diário e contínuo."
    },
    {
      label: "Como usar",
      title: "Como usar",
      body: "Siga a porção indicada no rótulo do fabricante, todos os dias, inclusive nos dias sem treino.\nPode ser misturada em água, suco ou junto com o whey.\nEm caso de dúvida sobre a sua rotina, procure um nutricionista."
    },
    {
      label: "Procedência",
      title: "Procedência e cuidado",
      body: "Produto original, comprado de distribuidor autorizado, com nota fiscal.\nConferimos lote e validade antes do envio e armazenamos longe de calor e umidade.\nLote: [LOTE] · Validade: [VALIDADE]"
    }
  ];
  function pairingCard(name, reason, price, selected, toggle) {
    return {
      name,
      why: reason,
      priceLabel: price,
      on: selected,
      mark: selected ? CHECK_MARK : "",
      box: selected ? COLORS.brandRed : COLORS.transparent,
      border: selected ? COLORS.brandRed : COLORS.creamBorder,
      bg: selected ? COLORS.redTint : COLORS.transparent,
      toggle
    };
  }
  var ProductPage = class extends PageComponent {
    constructor() {
      super(...arguments);
      this.state = {
        quantity: 1,
        thumbIndex: 0,
        tabIndex: 0,
        selectedPairings: { [PRODUCTS.whey.id]: true, [PRODUCTS.preTreino.id]: false }
      };
    }
    isPaired(id) {
      return this.state.selectedPairings[id] === true;
    }
    togglePairing(id) {
      this.setState(({ selectedPairings }) => ({
        selectedPairings: { ...selectedPairings, [id]: !selectedPairings[id] }
      }));
    }
    changeQuantity(delta) {
      this.setState(({ quantity }) => ({ quantity: clampQuantity(quantity + delta) }));
    }
    renderVals() {
      var _a;
      const { quantity, thumbIndex, tabIndex } = this.state;
      const pairedPrices = PAIRINGS.filter(({ product }) => this.isPaired(product.id)).map(({ product }) => priceOf(product));
      const comboTotal = sum([priceOf(MAIN_PRODUCT), ...pairedPrices]);
      return {
        qty: quantity,
        unitPrice: formatBRL(priceOf(MAIN_PRODUCT)),
        lineTotal: formatBRL(multiply(priceOf(MAIN_PRODUCT), quantity)),
        inc: () => this.changeQuantity(1),
        dec: () => this.changeQuantity(-1),
        thumbs: Array.from({ length: THUMBNAIL_COUNT }, (_unused, index) => ({
          n: index + 1,
          label: `Ver foto ${index + 1}`,
          border: thumbIndex === index ? COLORS.brandRed : COLORS.transparent,
          pick: () => this.setState({ thumbIndex: index })
        })),
        trust: TRUST_BADGES,
        pairs: [
          pairingCard(MAIN_PRODUCT.name, "Este produto", formatBRL(priceOf(MAIN_PRODUCT)), true, () => void 0),
          ...PAIRINGS.map(
            ({ product, reason }) => pairingCard(
              product.name,
              isAvailable(product.id) ? reason : "Esgotado",
              formatBRL(priceOf(product)),
              this.isPaired(product.id) && isAvailable(product.id),
              () => this.togglePairing(product.id)
            )
          )
        ],
        comboTotal: formatBRL(comboTotal),
        add: () => {
          if (!isAvailable(MAIN_PRODUCT.id)) return;
          addToCart(MAIN_PRODUCT.id, quantity);
        },
        addCombo: () => {
          addToCart(MAIN_PRODUCT.id, 1);
          PAIRINGS.filter(({ product }) => this.isPaired(product.id)).forEach(({ product }) => addToCart(product.id, 1));
        },
        tabs: INFO_TABS.map((tab, index) => {
          const active = tabIndex === index;
          return { label: tab.label, on: active, ...pillColors(active), pick: () => this.setState({ tabIndex: index }) };
        }),
        panel: (_a = INFO_TABS[tabIndex]) != null ? _a : INFO_TABS[0]
      };
    }
  };
  var page = mountPage(ProductPage);
  window.addEventListener(CATALOG_EVENT, () => page.setState({}));
  void loadLiveCatalog();
})();
