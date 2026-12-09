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

  // src/shared/track.ts
  var TRACK_EVENT = "ff:track";
  function track(detail) {
    window.dispatchEvent(new CustomEvent(TRACK_EVENT, { detail }));
  }

  // src/shared/cart.ts
  var STORAGE_KEY = "ff-cart-v1";
  var CART_EVENT = "ff:cart";
  function writeCart(lines) {
    const clean = sanitizeLines(lines);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
    } catch {
    }
    window.dispatchEvent(new CustomEvent(CART_EVENT));
    return clean;
  }
  function clearCart() {
    writeCart([]);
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
  function isOrder(value) {
    if (!value || typeof value !== "object") return false;
    const o = value;
    return typeof o.id === "string" && /^FF-[A-Z0-9-]{4,40}$/.test(o.id) && Array.isArray(o.items) && o.items.every((i) => i && typeof i === "object" && typeof i.name === "string" && Number.isInteger(i.qty)) && Number.isInteger(o.total) && Number.isInteger(o.shipping) && typeof o.address === "string" && typeof o.createdAt === "string" && Date.now() - Date.parse(o.createdAt) < MAX_AGE_MS;
  }
  function readLastOrder(expectedId) {
    var _a;
    try {
      const parsed = JSON.parse((_a = window.localStorage.getItem(STORAGE_KEY2)) != null ? _a : "null");
      if (!isOrder(parsed)) return null;
      if (expectedId && expectedId !== parsed.id) return null;
      return parsed;
    } catch {
      return null;
    }
  }
  function markPurchaseTracked(order) {
    saveLastOrder({ ...order, purchaseTracked: true });
  }

  // src/pages/pedido.app.ts
  var ROOT_ID = "pedido-root";
  var STORE_WHATSAPP = "5511914828157";
  var COMMUNITY_URL = "https://chat.whatsapp.com/G61d4XzN63wAC1IecRwwFD";
  var COPY = {
    aprovado: {
      title: "Pedido confirmado.",
      body: "Pagamento aprovado. Toque no botão abaixo para mandar o pedido no nosso WhatsApp: assim a gente já combina a entrega com você."
    },
    pendente: {
      title: "Falta pouco.",
      body: "Se você escolheu Pix, conclua o pagamento no app do seu banco. Quando o Mercado Pago confirmar, a gente separa os produtos."
    },
    recusado: {
      title: "Pagamento não aprovado.",
      body: "Nada foi cobrado. Seu carrinho continua salvo: tente de novo com outro cartão ou pague no Pix."
    }
  };
  function h(tag, props = {}, ...children) {
    const el = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
      if (value === void 0) continue;
      if (key === "class") el.className = value;
      else el.setAttribute(key, value);
    }
    for (const child of children) {
      if (child === null || child === void 0 || child === false) continue;
      el.append(typeof child === "string" ? document.createTextNode(child) : child);
    }
    return el;
  }
  var brl = (value) => formatBRL(cents(value));
  function readStatus(params) {
    var _a, _b;
    const mp = (_a = params.get("collection_status")) != null ? _a : "";
    if (mp === "approved") return "aprovado";
    if (mp === "pending" || mp === "in_process" || mp === "authorized") return "pendente";
    if (mp === "rejected" || mp === "cancelled" || mp === "null") return "recusado";
    const own = (_b = params.get("status")) != null ? _b : "";
    return own === "aprovado" || own === "pendente" ? own : "recusado";
  }
  function whatsappLink(status, order) {
    const lines = [];
    if (!order) {
      lines.push(status === "recusado" ? "Olá! Tentei comprar no site da Final Form e o pagamento não passou. Pode me ajudar?" : "Olá! Acabei de fazer um pedido no site da Final Form.");
    } else if (status === "recusado") {
      lines.push(`Olá! Tentei fazer o pedido ${order.id} no site e o pagamento não foi aprovado. Pode me ajudar?`);
    } else {
      lines.push(`Olá! Acabei de fazer o pedido ${order.id} no site da Final Form.`, "");
      order.items.forEach((item) => lines.push(`• ${item.qty}x ${item.name}`));
      lines.push("", `Total: ${brl(order.total)} (frete ${order.shipping ? brl(order.shipping) : "grátis"})`);
      lines.push(`Pagamento: ${status === "aprovado" ? "aprovado" : "Pix em andamento"}`);
      lines.push(`Entrega: ${order.address}`);
      if (order.customer.name) lines.push(`Nome: ${order.customer.name}`);
    }
    return `https://wa.me/${STORE_WHATSAPP}?text=${encodeURIComponent(lines.join("\n"))}`;
  }
  function steps(status) {
    const current = status === "aprovado" ? 1 : 0;
    const items = [
      { title: "Pagamento", text: status === "aprovado" ? "Confirmado pelo Mercado Pago." : "Aguardando a confirmação do Mercado Pago." },
      { title: "Separação", text: "Conferimos lote e validade de cada produto e embalamos o pedido." },
      { title: "Entrega", text: "O motoboy leva até você. Mandamos a previsão de chegada no WhatsApp." }
    ];
    return h(
      "ol",
      { class: "po-steps", "aria-label": "Próximos passos" },
      ...items.map(
        (item, index) => h(
          "li",
          { class: index < current ? "po-step is-done" : index === current ? "po-step is-now" : "po-step", "aria-current": index === current ? "step" : void 0 },
          h("span", { class: "po-dot", "aria-hidden": "true" }, index < current ? "✓" : String(index + 1)),
          h("div", {}, h("strong", {}, item.title), h("span", {}, item.text))
        )
      )
    );
  }
  function summary(order) {
    return h(
      "aside",
      { class: "co-summary po-summary", "aria-label": "Resumo do pedido" },
      h("span", { class: "co-meta" }, "Pedido"),
      h("strong", { class: "po-id" }, order.id),
      h(
        "ul",
        { class: "po-items" },
        ...order.items.map((item) => h("li", { class: "co-row" }, h("span", {}, `${item.qty}x ${item.name}`), h("span", {}, brl(item.price * item.qty))))
      ),
      h("div", { class: "co-row" }, h("span", {}, "Frete"), h("span", {}, order.shipping ? brl(order.shipping) : "Grátis")),
      h("div", { class: "co-row co-total" }, h("span", {}, "Total"), h("strong", {}, brl(order.total))),
      h("span", { class: "co-meta po-address" }, `Entrega: ${order.address}`)
    );
  }
  function render(root2) {
    const params = new URLSearchParams(window.location.search);
    const status = readStatus(params);
    const order = readLastOrder(params.get("external_reference"));
    const copy = COPY[status];
    if (status !== "recusado") clearCart();
    if (status === "aprovado" && order && !order.purchaseTracked) {
      track({
        name: "Purchase",
        params: { currency: "BRL", value: order.total / 100, content_type: "product", content_ids: order.items.map((i) => i.id), num_items: order.items.reduce((n, i) => n + i.qty, 0) },
        eventID: order.id
      });
      markPurchaseTracked(order);
    }
    const wa = h("a", { class: "co-btn po-wa", href: whatsappLink(status, order), target: "_blank", rel: "noopener" }, status === "recusado" ? "Pedir ajuda no WhatsApp" : "Enviar pedido no WhatsApp");
    const actions = status === "recusado" ? h("div", { class: "co-status-actions" }, h("a", { class: "co-btn", href: "carrinho.html" }, "Tentar de novo"), h("a", { class: "co-link", href: whatsappLink(status, order), target: "_blank", rel: "noopener" }, "Pedir ajuda no WhatsApp")) : h("div", { class: "co-status-actions" }, wa, h("a", { class: "co-link", href: "index.html#produtos" }, "Voltar para a loja"));
    const main = h(
      "div",
      { class: "po-main" },
      h("h1", { class: "co-h1" }, copy.title),
      h("p", { class: "co-lede" }, copy.body),
      actions,
      status !== "recusado" ? steps(status) : null,
      h(
        "div",
        { class: "po-community" },
        h("strong", {}, "Final Form Community"),
        h("span", {}, "Cupons e promoções em primeira mão no WhatsApp. Só a loja posta."),
        h("a", { class: "co-link", href: COMMUNITY_URL, target: "_blank", rel: "noopener" }, "Entrar no grupo")
      )
    );
    root2.replaceChildren(h("section", { class: order ? "co-wrap po-grid" : "co-wrap co-status" }, main, order ? summary(order) : null));
  }
  var root = document.getElementById(ROOT_ID);
  if (root) render(root);
})();
