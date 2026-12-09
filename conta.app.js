/* Gerado a partir de src/ — não edite à mão. Rode `npm run compile`. */
"use strict";
(() => {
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
  function logout() {
    const s = read();
    save(null);
    if (s) void fetch(`${SUPABASE_URL}/auth/v1/logout`, { method: "POST", headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${s.access_token}` } }).catch(() => {
    });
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
  function loadOrders() {
    return rest("orders?select=id,status,total,shipping,created_at,address,order_items(name,qty,unit_price)&order=created_at.desc&limit=50");
  }

  // src/pages/conta.app.ts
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
  var brl = (v) => formatBRL(cents(v));
  var STATUS = {
    pendente: "Aguardando pagamento",
    pago: "Pagamento aprovado",
    separado: "Em separação",
    enviado: "Saiu para entrega",
    entregue: "Entregue",
    cancelado: "Cancelado"
  };
  var date = (iso) => new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", year: "numeric", timeZone: "America/Sao_Paulo" }).format(new Date(iso));
  var digits = (v) => v.replace(/\D/g, "");
  function formatPhone(v) {
    const d = digits(v).slice(0, 11);
    if (d.length <= 2) return d;
    if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  }
  var formatCep = (v) => {
    const d = digits(v).slice(0, 8);
    return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
  };
  var GOOGLE_ICON = () => {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 48 48");
    svg.setAttribute("width", "20");
    svg.setAttribute("height", "20");
    svg.setAttribute("aria-hidden", "true");
    [
      ["#FFC107", "M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"],
      ["#FF3D00", "M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"],
      ["#4CAF50", "M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"],
      ["#1976D2", "M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"]
    ].forEach(([fill, d]) => {
      const path = document.createElementNS(ns, "path");
      path.setAttribute("fill", fill);
      path.setAttribute("d", d);
      svg.append(path);
    });
    return svg;
  };
  function googleButton() {
    const b = h("button", { type: "button", class: "ac-google" }, GOOGLE_ICON(), "Continuar com Google");
    b.addEventListener("click", () => loginWithGoogle("/conta"));
    return b;
  }
  function renderLoggedOut(root2, note = "") {
    root2.replaceChildren(
      h(
        "section",
        { class: "co-wrap ac-login" },
        h("h1", { class: "co-h1" }, "Minha conta"),
        h("p", { class: "co-lede" }, "Entre com o Google para salvar seu endereço, comprar mais rápido e acompanhar seus pedidos."),
        note ? h("p", { class: "co-error", role: "alert" }, note) : null,
        googleButton(),
        h("p", { class: "co-meta" }, "Não quer criar conta? Tudo bem: dá para comprar direto pelo carrinho.")
      )
    );
  }
  function orderCard(o) {
    var _a;
    return h(
      "li",
      { class: "ac-order" },
      h("div", { class: "ac-order-top" }, h("strong", {}, o.id), h("span", { class: `ac-badge ac-badge--${o.status}` }, (_a = STATUS[o.status]) != null ? _a : o.status)),
      h("span", { class: "co-meta" }, date(o.created_at)),
      h("span", {}, o.order_items.map((i) => `${i.qty}x ${i.name}`).join(", ")),
      h("span", { class: "ac-order-total" }, `Total ${brl(o.total)}`)
    );
  }
  function profileForm(profile, fallbackName) {
    const p = profile != null ? profile : { name: fallbackName, phone: "", cep: "", street: "", number: "", complement: "", district: "" };
    const input = (name, label, attrs = {}) => h("div", { class: "co-field" }, h("label", { class: "co-label", for: `ac-${name}` }, label), h("input", { id: `ac-${name}`, name, value: p[name], ...attrs }));
    const status = h("p", { class: "co-meta", role: "status" });
    const form = h(
      "form",
      { class: "co-form ac-form", novalidate: true },
      h("h2", { class: "co-h2" }, "Dados de entrega"),
      h("p", { class: "co-meta" }, "Usamos para preencher o carrinho. Ficam guardados só na sua conta."),
      input("name", "Nome e sobrenome", { autocomplete: "name", maxlength: "80" }),
      input("phone", "WhatsApp com DDD", { type: "tel", autocomplete: "tel-national", inputmode: "tel", maxlength: "16", value: formatPhone(p.phone) }),
      input("cep", "CEP", { inputmode: "numeric", autocomplete: "postal-code", maxlength: "9", value: formatCep(p.cep) }),
      input("street", "Rua", { autocomplete: "address-line1", maxlength: "120" }),
      h("div", { class: "co-two" }, input("number", "Número", { maxlength: "12", inputmode: "numeric" }), input("complement", "Complemento", { maxlength: "60" })),
      input("district", "Bairro", { autocomplete: "address-level3", maxlength: "60" }),
      h("button", { type: "submit", class: "co-btn" }, "Salvar dados"),
      status
    );
    const phone = form.querySelector("#ac-phone");
    phone.addEventListener("input", () => phone.value = formatPhone(phone.value));
    const cep = form.querySelector("#ac-cep");
    cep.addEventListener("input", async () => {
      var _a, _b;
      cep.value = formatCep(cep.value);
      if (digits(cep.value).length !== 8) return;
      try {
        const r = await fetch(`/api/frete?cep=${digits(cep.value)}&subtotal=0`);
        const data = await r.json();
        const street = form.querySelector("#ac-street");
        const district = form.querySelector("#ac-district");
        if (((_a = data.address) == null ? void 0 : _a.street) && !street.value) street.value = data.address.street;
        if (((_b = data.address) == null ? void 0 : _b.district) && !district.value) district.value = data.address.district;
        if (r.status === 422) status.textContent = "Por enquanto entregamos só na capital e no Alto Tietê.";
      } catch {
      }
    });
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const v = (name) => {
        var _a;
        return String((_a = new FormData(form).get(name)) != null ? _a : "").trim();
      };
      status.textContent = "Salvando…";
      try {
        await saveProfile({
          name: v("name").slice(0, 120),
          phone: digits(v("phone")).slice(0, 11),
          cep: digits(v("cep")).slice(0, 8),
          street: v("street").slice(0, 160),
          number: v("number").slice(0, 20),
          complement: v("complement").slice(0, 80),
          district: v("district").slice(0, 80)
        });
        status.textContent = "Dados salvos. Eles vão aparecer preenchidos no carrinho.";
      } catch {
        status.textContent = "Não foi possível salvar. Confira os campos e tente de novo.";
      }
    });
    return form;
  }
  async function render(root2) {
    const account = currentAccount();
    const error = new URLSearchParams(location.search).get("error_description");
    if (!account) {
      renderLoggedOut(root2, error ? "Não foi possível entrar com o Google. Tente de novo." : "");
      return;
    }
    const out = h("button", { type: "button", class: "co-link ac-out" }, "Sair");
    out.addEventListener("click", () => {
      logout();
      renderLoggedOut(root2);
    });
    const avatar = account.avatar ? h("img", { class: "ac-avatar", src: account.avatar, alt: "", width: "56", height: "56", referrerpolicy: "no-referrer" }) : h("span", { class: "ac-avatar ac-avatar--empty" }, (account.name || account.email).slice(0, 1).toUpperCase());
    const ordersBox = h("section", { class: "ac-orders", "aria-labelledby": "ac-orders-t" }, h("h2", { class: "co-h2", id: "ac-orders-t" }, "Meus pedidos"), h("p", { class: "co-meta" }, "Carregando…"));
    const formBox = h("div", { class: "co-summary ac-panel" }, h("p", { class: "co-meta" }, "Carregando…"));
    root2.replaceChildren(
      h(
        "section",
        { class: "co-wrap" },
        h("div", { class: "ac-head" }, avatar, h("div", {}, h("h1", { class: "co-h1 ac-h1" }, account.name ? `Olá, ${account.name.split(" ")[0]}` : "Minha conta"), h("p", { class: "co-meta" }, account.email)), out),
        h("div", { class: "ac-grid" }, ordersBox, formBox)
      )
    );
    const [orders, profile] = await Promise.allSettled([loadOrders(), loadProfile()]);
    if (!currentAccount()) return renderLoggedOut(root2, "Sua sessão expirou. Entre de novo.");
    const list = orders.status === "fulfilled" ? orders.value : [];
    ordersBox.replaceChildren(
      h("h2", { class: "co-h2", id: "ac-orders-t" }, "Meus pedidos"),
      list.length ? h("ul", { class: "ac-order-list" }, ...list.map(orderCard)) : h("p", { class: "co-meta" }, orders.status === "rejected" ? "Não foi possível carregar seus pedidos agora." : "Você ainda não tem pedidos nesta conta. As compras feitas com este e-mail aparecem aqui."),
      h("a", { class: "co-btn ac-shop", href: "index.html#produtos" }, "Ver produtos")
    );
    formBox.replaceChildren(profileForm(profile.status === "fulfilled" ? profile.value : null, account.name));
  }
  var root = document.getElementById("conta-root");
  if (root) void render(root);
})();
