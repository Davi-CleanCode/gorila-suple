/* Gerado a partir de src/ — não edite à mão. Rode `npm run compile`. */
"use strict";
(() => {
  // api/_catalog.mjs
  var CATALOG = Object.freeze({
    cre: { id: "cre", kind: "product", brand: "Integralmédica", name: "Creatina Hardcore 300g", price: 6e3, image: "assets/produtos/creatina-hardcore-300g.webp" },
    whey: { id: "whey", kind: "product", brand: "Synthesize", name: "Whey 100% Concentrado 907g", price: 12990, image: "assets/produtos/whey-synthesize-907g.webp" },
    pre: { id: "pre", kind: "product", brand: "Darkness", name: "Pré-treino Évora XT 300g", price: 9990 },
    bope: { id: "bope", kind: "product", brand: "Black Skull", name: "Pré-treino B.O.P.E 300g", price: 5e3, image: "assets/produtos/bope-black-skull-300g.webp" },
    crisp: { id: "crisp", kind: "product", brand: "Integralmédica", name: "Protein Crisp Bar 45g", price: 990, image: "assets/produtos/protein-crisp-bar.webp" },
    "kit-alta": {
      id: "kit-alta",
      kind: "kit",
      brand: "Kit com 10% OFF",
      name: "Kit Alta Performance",
      price: 26082,
      image: "assets/whey-bag.jpg",
      includes: ["Pré-treino Évora XT 300g", "Creatina Hardcore 300g", "Whey 100% Concentrado 907g"]
    },
    "kit-iniciante": {
      id: "kit-iniciante",
      kind: "kit",
      brand: "Kit com 10% OFF",
      name: "Kit Iniciante",
      price: 17091,
      image: "assets/hero-creatina.jpg",
      includes: ["Whey 100% Concentrado 907g", "Creatina Hardcore 300g"]
    }
  });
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
    var _a3;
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
      merged.set(id, Math.min(MAX_QUANTITY, ((_a3 = merged.get(id)) != null ? _a3 : 0) + qty));
    }
    return [...merged].map(([id, qty]) => ({ id, qty }));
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

  // src/pages/pedido.app.ts
  var COPY = {
    aprovado: {
      title: "Pedido confirmado.",
      body: "Recebemos o seu pagamento. Vamos separar os produtos, conferir lote e validade e te chamar no WhatsApp para combinar a entrega.",
      clear: true
    },
    pendente: {
      title: "Pagamento em análise.",
      body: "Se você escolheu Pix, conclua o pagamento no app do seu banco. Assim que o Mercado Pago confirmar, a gente te chama no WhatsApp.",
      clear: true
    },
    recusado: {
      title: "Pagamento não aprovado.",
      body: "Nada foi cobrado. Seu carrinho continua salvo: você pode tentar de novo com outro cartão ou pagar no Pix.",
      clear: false
    }
  };
  var _a;
  var status = (_a = new URLSearchParams(window.location.search).get("status")) != null ? _a : "";
  var _a2;
  var copy = (_a2 = COPY[status]) != null ? _a2 : COPY.recusado;
  if (copy) {
    const title = document.getElementById("pedido-title");
    const body = document.getElementById("pedido-body");
    const back = document.getElementById("pedido-cta");
    if (title) title.textContent = copy.title;
    if (body) body.textContent = copy.body;
    if (back && !copy.clear) {
      back.textContent = "Voltar ao carrinho";
      back.setAttribute("href", "carrinho.html");
    }
    if (copy.clear) clearCart();
  }
})();
