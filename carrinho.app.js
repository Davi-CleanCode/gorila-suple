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

  // src/pages/carrinho.app.ts
  var UPSELL_PRODUCT = PRODUCTS.preTreino;
  var PAYMENT_METHODS = [
    { label: "Pix", note: "Aprovação na hora" },
    { label: "Cartão de crédito", note: "Em até [X]x" }
  ];
  function toCartItem(product) {
    return { ...product, quantity: 1 };
  }
  function countLabel(count) {
    if (count === 0) return "Seu carrinho está vazio.";
    return `${count} ${count === 1 ? "item escolhido" : "itens escolhidos"}`;
  }
  var CartPage = class extends PageComponent {
    constructor() {
      super(...arguments);
      this.state = {
        paymentIndex: 0,
        items: [toCartItem(PRODUCTS.creatina), toCartItem(PRODUCTS.whey)]
      };
    }
    changeQuantity(id, delta) {
      this.setState(({ items }) => ({
        items: items.map((item) => item.id === id ? { ...item, quantity: clampQuantity(item.quantity + delta) } : item)
      }));
    }
    removeItem(id) {
      this.setState(({ items }) => ({ items: items.filter((item) => item.id !== id) }));
    }
    addUpsell() {
      this.setState(
        ({ items }) => items.some((item) => item.id === UPSELL_PRODUCT.id) ? {} : { items: [...items, toCartItem(UPSELL_PRODUCT)] }
      );
    }
    renderVals() {
      const { items, paymentIndex } = this.state;
      const subtotal = sum(items.map((item) => multiply(item.price, item.quantity)));
      const itemCount = items.reduce((total, item) => total + item.quantity, 0);
      return {
        countLabel: countLabel(itemCount),
        items: items.map((item) => ({
          brand: item.brand,
          name: item.name,
          qty: item.quantity,
          unit: formatBRL(item.price),
          total: formatBRL(multiply(item.price, item.quantity)),
          inc: () => this.changeQuantity(item.id, 1),
          dec: () => this.changeQuantity(item.id, -1),
          remove: () => this.removeItem(item.id)
        })),
        showUpsell: !items.some((item) => item.id === UPSELL_PRODUCT.id),
        addBar: () => this.addUpsell(),
        subtotal: formatBRL(subtotal),
        total: formatBRL(subtotal),
        payments: PAYMENT_METHODS.map((method, index) => {
          const active = paymentIndex === index;
          return {
            label: method.label,
            note: method.note,
            on: active,
            border: active ? COLORS.brandRed : COLORS.creamBorderSoft,
            bg: active ? COLORS.redTintStrong : COLORS.transparent,
            pick: () => this.setState({ paymentIndex: index })
          };
        })
      };
    }
  };
  mountPage(CartPage);
})();
