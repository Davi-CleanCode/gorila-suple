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

  // src/shared/quantity.ts
  var MIN_QUANTITY = 1;
  var MAX_QUANTITY = 20;
  function clampQuantity(quantity) {
    if (!Number.isFinite(quantity)) return MIN_QUANTITY;
    return Math.min(MAX_QUANTITY, Math.max(MIN_QUANTITY, Math.trunc(quantity)));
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
      const pairedPrices = PAIRINGS.filter(({ product }) => this.isPaired(product.id)).map(({ product }) => product.price);
      const comboTotal = sum([MAIN_PRODUCT.price, ...pairedPrices]);
      return {
        qty: quantity,
        lineTotal: formatBRL(multiply(MAIN_PRODUCT.price, quantity)),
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
          pairingCard(MAIN_PRODUCT.name, "Este produto", formatBRL(MAIN_PRODUCT.price), true, () => void 0),
          ...PAIRINGS.map(
            ({ product, reason }) => pairingCard(
              product.name,
              reason,
              formatBRL(product.price),
              this.isPaired(product.id),
              () => this.togglePairing(product.id)
            )
          )
        ],
        comboTotal: formatBRL(comboTotal),
        tabs: INFO_TABS.map((tab, index) => {
          const active = tabIndex === index;
          return { label: tab.label, on: active, ...pillColors(active), pick: () => this.setState({ tabIndex: index }) };
        }),
        panel: (_a = INFO_TABS[tabIndex]) != null ? _a : INFO_TABS[0]
      };
    }
  };
  mountPage(ProductPage);
})();
