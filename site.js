/* Gerado a partir de src/ — não edite à mão. Rode `npm run compile`. */
"use strict";
(() => {
  // src/site/carousel.ts
  var CAROUSEL = "[data-carousel]";
  var TRACK = "[data-carousel-track]";
  var PREV = "[data-carousel-prev]";
  var NEXT = "[data-carousel-next]";
  var PROGRESS = "[data-carousel-progress]";
  var EDGE_TOLERANCE_PX = 2;
  function prefersReducedMotion() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
  function pageWidth(track2) {
    const firstCard = track2.firstElementChild;
    if (!(firstCard instanceof HTMLElement)) return track2.clientWidth;
    const gap = parseFloat(getComputedStyle(track2).columnGap) || 0;
    const step = firstCard.offsetWidth + gap;
    const cardsPerPage = Math.max(1, Math.floor((track2.clientWidth + gap) / step));
    return cardsPerPage * step;
  }
  function scrollPage(track2, direction) {
    track2.scrollBy({ left: direction * pageWidth(track2), behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }
  function syncCarousel(carousel) {
    const track2 = carousel.querySelector(TRACK);
    if (!track2) return;
    const { scrollLeft, scrollWidth, clientWidth } = track2;
    const scrollable = scrollWidth - clientWidth > EDGE_TOLERANCE_PX;
    carousel.setAttribute("data-scrollable", String(scrollable));
    const prev = carousel.querySelector(PREV);
    const next = carousel.querySelector(NEXT);
    if (prev) prev.disabled = scrollLeft <= EDGE_TOLERANCE_PX;
    if (next) next.disabled = scrollLeft + clientWidth >= scrollWidth - EDGE_TOLERANCE_PX;
    const progress2 = carousel.querySelector(PROGRESS);
    if (progress2 && scrollWidth > 0 && clientWidth > 0) {
      progress2.style.setProperty("--carousel-size", String(clientWidth / scrollWidth));
      progress2.style.setProperty("--carousel-offset", String(scrollLeft / clientWidth));
    }
  }
  function syncAll() {
    document.querySelectorAll(CAROUSEL).forEach(syncCarousel);
  }
  function onNextFrame(task) {
    let scheduled = false;
    return () => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => {
        scheduled = false;
        task();
      });
    };
  }
  function handleArrowClick(event) {
    var _a;
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest(`${PREV},${NEXT}`);
    const track2 = (_a = button == null ? void 0 : button.closest(CAROUSEL)) == null ? void 0 : _a.querySelector(TRACK);
    if (!button || !track2) return;
    scrollPage(track2, button.matches(PREV) ? -1 : 1);
  }
  function initCarousels() {
    const scheduleSync = onNextFrame(syncAll);
    document.addEventListener("click", handleArrowClick);
    document.addEventListener(
      "scroll",
      (event) => {
        if (event.target instanceof Element && event.target.matches(TRACK)) scheduleSync();
      },
      { capture: true, passive: true }
    );
    window.addEventListener("resize", scheduleSync, { passive: true });
    const app = document.getElementById("app");
    if (app) new MutationObserver(scheduleSync).observe(app, { childList: true, subtree: true });
    syncAll();
  }

  // src/site/catalog-filter.ts
  var CATALOG = "[data-catalog]";
  var CARD = "[data-cat]";
  var CHIP = "[data-filter]";
  var COUNT = "[data-catalog-count]";
  var EMPTY = "[data-catalog-empty]";
  var SEARCH_FORM = "form[data-search]";
  var HASH_PREFIX = "#produtos-";
  var ALL = "todos";
  function normalize(text) {
    return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  }
  function catalog() {
    return document.querySelector(CATALOG);
  }
  var current = { category: ALL, query: "" };
  function apply(category, query) {
    const root = catalog();
    if (!root) return;
    current = { category, query };
    const q = normalize(query);
    let visible = 0;
    root.querySelectorAll(CARD).forEach((card) => {
      var _a;
      const inCategory = category === ALL || card.dataset.cat === category;
      const matches = !q || normalize((_a = card.textContent) != null ? _a : "").includes(q);
      const show = inCategory && matches && card.dataset.off !== "1";
      card.hidden = !show;
      if (show) visible += 1;
    });
    document.querySelectorAll(CHIP).forEach((chip) => {
      chip.setAttribute("aria-pressed", String(chip.dataset.filter === category && !q));
    });
    const count = document.querySelector(COUNT);
    if (count) {
      count.textContent = q ? `${visible} resultado${visible === 1 ? "" : "s"} para "${query.trim()}"` : `${visible} produto${visible === 1 ? "" : "s"}`;
    }
    const empty = document.querySelector(EMPTY);
    if (empty) empty.hidden = visible > 0;
  }
  function scrollToCatalog() {
    const section = document.getElementById("produtos");
    if (section) section.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function categoryFromHash() {
    return location.hash.startsWith(HASH_PREFIX) ? location.hash.slice(HASH_PREFIX.length) : null;
  }
  function syncSearchInputs(query) {
    document.querySelectorAll(`${SEARCH_FORM} input[name="q"]`).forEach((input) => {
      input.value = query;
    });
  }
  function refreshCatalogFilter() {
    apply(current.category, current.query);
  }
  function initCatalogFilter() {
    var _a;
    document.addEventListener("submit", (event) => {
      var _a2;
      const form = event.target;
      if (!(form instanceof HTMLFormElement) || !form.matches(SEARCH_FORM) || !catalog()) return;
      event.preventDefault();
      const query2 = String((_a2 = new FormData(form).get("q")) != null ? _a2 : "");
      history.replaceState(null, "", query2 ? `?q=${encodeURIComponent(query2)}#produtos` : "#produtos");
      syncSearchInputs(query2);
      apply(ALL, query2);
      scrollToCatalog();
    });
    document.addEventListener("click", (event) => {
      if (!(event.target instanceof Element)) return;
      const chip = event.target.closest(CHIP);
      if (!chip || !chip.dataset.filter) return;
      syncSearchInputs("");
      history.replaceState(null, "", chip.dataset.filter === ALL ? "#produtos" : `${HASH_PREFIX}${chip.dataset.filter}`);
      apply(chip.dataset.filter, "");
    });
    window.addEventListener("hashchange", () => {
      const category2 = categoryFromHash();
      if (category2 && catalog()) {
        syncSearchInputs("");
        apply(category2, "");
        scrollToCatalog();
      }
    });
    if (!catalog()) return;
    const query = (_a = new URLSearchParams(location.search).get("q")) != null ? _a : "";
    const category = categoryFromHash();
    if (query || category) {
      syncSearchInputs(query);
      apply(query ? ALL : category != null ? category : ALL, query);
      scrollToCatalog();
    } else {
      apply(ALL, "");
    }
  }

  // api/_catalog.mjs
  var CATALOG2 = {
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
      let item = Object.prototype.hasOwnProperty.call(CATALOG2, r.id) ? CATALOG2[r.id] : void 0;
      if (!item) {
        if (r.kind !== "product" || !Number.isInteger(r.price)) continue;
        item = { id: r.id, kind: "product", brand: "", name: r.id, price: 0, fromPanel: true };
        CATALOG2[r.id] = item;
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
      if (typeof id !== "string" || !Object.prototype.hasOwnProperty.call(CATALOG2, id)) continue;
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
    if (!Object.prototype.hasOwnProperty.call(CATALOG2, id) || !isAvailable(id)) return readCart();
    const lines = readCart();
    const existing = lines.find((line) => line.id === id);
    const next = existing ? lines.map((line) => line.id === id ? { id, qty: Math.min(MAX_QUANTITY, line.qty + qty) } : line) : [...lines, { id, qty }];
    track({ name: "AddToCart", params: { content_ids: [id], content_type: "product", currency: "BRL", value: CATALOG2[id].price * qty / 100 } });
    return writeCart(next);
  }
  function cartCount(lines = readCart()) {
    return lines.reduce((total, line) => total + line.qty, 0);
  }

  // src/site/cart-buttons.ts
  var ADD_SELECTOR = "[data-add-to-cart]";
  var COUNT_SELECTOR = "[data-cart-count]";
  var CART_LINK_SELECTOR = 'a[href="carrinho.html"][aria-label^="Carrinho"]';
  var CART_PAGE = "carrinho.html";
  function renderCount() {
    const count = cartCount();
    document.querySelectorAll(COUNT_SELECTOR).forEach((el3) => {
      el3.textContent = String(count);
    });
    document.querySelectorAll(CART_LINK_SELECTOR).forEach((link) => {
      link.setAttribute("aria-label", `Carrinho, ${count} ${count === 1 ? "item" : "itens"}`);
    });
  }
  function initCartButtons() {
    document.addEventListener("click", (event) => {
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest(ADD_SELECTOR);
      const id = button == null ? void 0 : button.dataset.addToCart;
      if (!button || !id) return;
      event.preventDefault();
      addToCart(id, 1);
      window.location.assign(CART_PAGE);
    });
    window.addEventListener(CART_EVENT, renderCount);
    window.addEventListener("ff:catalog", renderCount);
    window.addEventListener("storage", renderCount);
    renderCount();
  }

  // src/site/consent.ts
  var STORAGE_KEY2 = "gorila-consent-v1";
  var BANNER_CLASS = "ck";
  var PREFERENCES_TRIGGER_SELECTOR = "[data-cookie-prefs]";
  var PRIVACY_LINK = "privacidade.html#cookies";
  var BANNER_TEXT = "Usamos cookies essenciais para o site funcionar. Com a sua permissão, também usamos cookies de medição e anúncios para melhorar a sua experiência. ";
  function isConsent(value) {
    if (typeof value !== "object" || value === null) return false;
    const candidate = value;
    return candidate.essential === true && typeof candidate.analytics === "boolean" && typeof candidate.date === "string" && !Number.isNaN(Date.parse(candidate.date));
  }
  function readConsent() {
    var _a;
    try {
      const parsed = JSON.parse((_a = localStorage.getItem(STORAGE_KEY2)) != null ? _a : "null");
      return isConsent(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }
  function saveConsent(analytics) {
    const consent = Object.freeze({ essential: true, analytics, date: (/* @__PURE__ */ new Date()).toISOString() });
    try {
      localStorage.setItem(STORAGE_KEY2, JSON.stringify(consent));
    } catch {
    }
    window.gorilaConsent = consent;
    document.dispatchEvent(new CustomEvent("gorila:consent", { detail: consent }));
  }
  function createButton(label, onClick, primary = false) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    if (primary) button.className = "pri";
    button.addEventListener("click", onClick);
    return button;
  }
  function showBanner() {
    if (document.querySelector(`.${BANNER_CLASS}`)) return;
    const banner = document.createElement("section");
    banner.className = BANNER_CLASS;
    banner.setAttribute("role", "dialog");
    banner.setAttribute("aria-label", "Aviso de cookies");
    const message = document.createElement("p");
    message.textContent = BANNER_TEXT;
    const learnMore = document.createElement("a");
    learnMore.href = PRIVACY_LINK;
    learnMore.textContent = "Saiba mais";
    message.appendChild(learnMore);
    const choose = (analytics) => () => {
      saveConsent(analytics);
      banner.remove();
    };
    const actions = document.createElement("div");
    actions.append(createButton("Aceitar todos", choose(true), true), createButton("Só essenciais", choose(false)));
    banner.append(message, actions);
    document.body.appendChild(banner);
  }
  function initConsent() {
    window.gorilaConsent = readConsent();
    if (!window.gorilaConsent) showBanner();
    document.addEventListener("click", (event) => {
      if (!(event.target instanceof Element)) return;
      if (!event.target.closest(PREFERENCES_TRIGGER_SELECTOR)) return;
      event.preventDefault();
      showBanner();
    });
  }

  // src/site/cylinder.ts
  var ROOT = "[data-cylinder]";
  var RING = "[data-cylinder-ring]";
  var ITEM = "[data-cat]";
  var PREV2 = "[data-cyl-prev]";
  var NEXT2 = "[data-cyl-next]";
  var COUNT2 = "[data-cyl-count]";
  var ON_CLASS = "cyl-on";
  var FRONT_CLASS = "is-front";
  var AUTOPLAY_MS = 4500;
  var DRAG_STEP_PX = 70;
  function cardWidth(root) {
    const w = root.clientWidth;
    if (w < 560) return Math.min(250, Math.round(w * 0.64));
    if (w >= 1100 && window.innerHeight >= 840) return 330;
    return 290;
  }
  function visibleItems(ring) {
    return Array.from(ring.querySelectorAll(ITEM)).filter((item) => !item.hidden);
  }
  function render(state2) {
    const { ring, items, step, radius } = state2;
    const n = items.length;
    ring.style.transform = `translateZ(${-radius}px) rotateY(${-state2.index * step}deg)`;
    items.forEach((item, i) => {
      let delta = state2.loop ? ((i - state2.index) * step % 360 + 540) % 360 - 180 : (i - state2.index) * step;
      if (n === 1) delta = 0;
      const isFront = Math.abs(delta) < step / 2;
      item.classList.toggle(FRONT_CLASS, isFront);
      if (state2.scrollSection && step > 0) {
        const steps = delta / step;
        const fade = steps > 0 ? 1 - Math.max(0, steps - 0.15) / 1.1 : 1 - Math.max(0, -steps - 0.6) / 1.4;
        item.style.opacity = String(Math.max(0, Math.min(1, fade)));
      } else {
        item.style.opacity = String(Math.max(0, 1 - Math.abs(delta) / 110));
      }
      item.querySelectorAll("a,button").forEach((el3) => {
        if (isFront) el3.removeAttribute("tabindex");
        else el3.setAttribute("tabindex", "-1");
      });
      item.setAttribute("aria-hidden", String(!isFront));
    });
    const count = state2.root.querySelector(COUNT2);
    const shown = Math.round(state2.index);
    if (count) count.textContent = n ? `${(shown % n + n) % n + 1} / ${n}` : "0 / 0";
  }
  function layout(state2, resetIndex) {
    const { root, ring } = state2;
    const width = cardWidth(root);
    const items = visibleItems(ring);
    const n = items.length;
    state2.items = items;
    const maxStep = root.clientWidth < 560 ? 40 : 34;
    state2.loop = !state2.scrollSection && n > 1 && 360 / n <= maxStep;
    state2.step = n > 1 ? Math.min(360 / n, maxStep) : 0;
    if (resetIndex) state2.index = 0;
    ring.querySelectorAll(ITEM).forEach((item) => {
      item.style.width = `${width}px`;
      item.style.transform = "";
    });
    const gap = 24;
    state2.radius = n <= 1 ? 0 : (width / 2 + gap / 2) / Math.tan(state2.step * Math.PI / 360);
    let height = 0;
    items.forEach((item, i) => {
      height = Math.max(height, item.offsetHeight);
      item.style.transform = `rotateY(${i * state2.step}deg) translateZ(${state2.radius}px)`;
    });
    ring.style.width = `${width}px`;
    ring.style.height = `${height}px`;
    root.style.setProperty("--cyl-h", `${height}px`);
    if (state2.scrollSection) {
      state2.scrollSection.style.setProperty("--n", String(Math.max(1, n)));
      const header = document.querySelector("header");
      state2.scrollSection.style.setProperty("--hd-h", `${header ? header.offsetHeight : 0}px`);
      syncWithScroll(state2);
    }
    render(state2);
  }
  function scrollRange(section) {
    return Math.max(1, section.offsetHeight - window.innerHeight);
  }
  function syncWithScroll(state2) {
    const section = state2.scrollSection;
    if (!section) return;
    const n = state2.items.length;
    const progress2 = Math.min(1, Math.max(0, -section.getBoundingClientRect().top / scrollRange(section)));
    state2.index = n > 1 ? progress2 * (n - 1) : 0;
  }
  function scrollToIndex(state2, target) {
    const section = state2.scrollSection;
    const n = state2.items.length;
    if (!section || n < 2) return;
    const index = Math.max(0, Math.min(n - 1, target));
    const top = section.getBoundingClientRect().top + window.scrollY + index / (n - 1) * scrollRange(section);
    window.scrollTo({ top, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
  function go(state2, delta) {
    const n = state2.items.length;
    if (n < 2) return;
    if (state2.scrollSection) {
      scrollToIndex(state2, Math.round(state2.index) + delta);
      return;
    }
    state2.index = state2.loop ? state2.index + delta : Math.max(0, Math.min(n - 1, state2.index + delta));
    render(state2);
  }
  function stopAutoplay(state2) {
    state2.userTouched = true;
    if (state2.timer !== void 0) window.clearInterval(state2.timer);
    state2.timer = void 0;
  }
  function startAutoplay(state2) {
    if (state2.scrollSection) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    state2.timer = window.setInterval(() => {
      if (state2.userTouched || document.visibilityState !== "visible") return;
      const atEnd = !state2.loop && state2.index >= state2.items.length - 1;
      if (atEnd) {
        state2.index = 0;
        render(state2);
      } else go(state2, 1);
    }, AUTOPLAY_MS);
  }
  function bindDrag(state2) {
    const { root } = state2;
    let startX = 0;
    let dragging = false;
    let moved = false;
    root.addEventListener("pointerdown", (event) => {
      if (state2.scrollSection) return;
      if (event.target.closest(`${PREV2},${NEXT2}`)) return;
      dragging = true;
      moved = false;
      startX = event.clientX;
    });
    root.addEventListener("pointermove", (event) => {
      if (!dragging) return;
      const dx = event.clientX - startX;
      if (Math.abs(dx) >= DRAG_STEP_PX) {
        stopAutoplay(state2);
        go(state2, dx < 0 ? 1 : -1);
        startX = event.clientX;
        moved = true;
      }
    });
    const end = () => {
      dragging = false;
    };
    root.addEventListener("pointerup", end);
    root.addEventListener("pointercancel", end);
    root.addEventListener("pointerleave", end);
    root.addEventListener(
      "click",
      (event) => {
        if (moved) {
          event.preventDefault();
          event.stopPropagation();
          moved = false;
          return;
        }
        const item = event.target.closest(ITEM);
        if (!item || item.classList.contains(FRONT_CLASS)) return;
        event.preventDefault();
        stopAutoplay(state2);
        const i = state2.items.indexOf(item);
        if (i < 0) return;
        const n = state2.items.length;
        if (state2.scrollSection) {
          scrollToIndex(state2, i);
          return;
        }
        const current2 = (state2.index % n + n) % n;
        let delta = i - current2;
        if (state2.loop) {
          if (delta > n / 2) delta -= n;
          if (delta < -n / 2) delta += n;
        }
        go(state2, delta);
      },
      true
    );
  }
  function initOne(root) {
    var _a, _b, _c;
    const ring = root.querySelector(RING);
    if (!ring) return;
    root.classList.add(ON_CLASS);
    const scrollSection = root.closest("[data-cylinder-scroll]");
    if (scrollSection) scrollSection.classList.add("cyl-scroll-on");
    const state2 = { root, ring, index: 0, radius: 0, step: 0, items: [], timer: void 0, userTouched: false, loop: true, scrollSection };
    layout(state2, true);
    (_a = root.querySelector(PREV2)) == null ? void 0 : _a.addEventListener("click", () => {
      stopAutoplay(state2);
      go(state2, -1);
    });
    (_b = root.querySelector(NEXT2)) == null ? void 0 : _b.addEventListener("click", () => {
      stopAutoplay(state2);
      go(state2, 1);
    });
    root.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft") {
        stopAutoplay(state2);
        go(state2, -1);
      } else if (event.key === "ArrowRight") {
        stopAutoplay(state2);
        go(state2, 1);
      }
    });
    root.addEventListener("mouseenter", () => stopAutoplay(state2));
    bindDrag(state2);
    new MutationObserver(() => layout(state2, true)).observe(ring, { attributes: true, attributeFilter: ["hidden"], subtree: true, childList: true });
    let resizeFrame = 0;
    window.addEventListener("resize", () => {
      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(() => layout(state2, false));
    });
    (_c = document.fonts) == null ? void 0 : _c.ready.then(() => layout(state2, false));
    if (scrollSection) {
      let scrollFrame = 0;
      window.addEventListener(
        "scroll",
        () => {
          cancelAnimationFrame(scrollFrame);
          scrollFrame = requestAnimationFrame(() => {
            syncWithScroll(state2);
            render(state2);
          });
        },
        { passive: true }
      );
    }
    startAutoplay(state2);
  }
  function initCylinders() {
    document.querySelectorAll(ROOT).forEach(initOne);
  }

  // src/site/flip.ts
  var FLIP = "[data-flip]";
  var TOGGLE = "[data-flip-toggle]";
  var FLIPPED = "is-flipped";
  function setFlipped(card, flipped) {
    card.classList.toggle(FLIPPED, flipped);
    card.querySelectorAll(TOGGLE).forEach((button) => button.setAttribute("aria-pressed", String(flipped)));
  }
  function initFlipCards() {
    document.addEventListener("click", (event) => {
      if (!(event.target instanceof Element)) return;
      const card = event.target.closest(FLIP);
      if (!card) return;
      const toggle = event.target.closest(TOGGLE);
      if (!toggle && event.target.closest("a")) return;
      setFlipped(card, !card.classList.contains(FLIPPED));
    });
  }

  // src/site/menu.ts
  var MENU_BUTTON_SELECTOR = "[data-menu]";
  var OPEN_NAV_LINK_SELECTOR = "header.open .nav a";
  var OPEN_CLASS = "open";
  function setButtonState(button, open2) {
    button.setAttribute("aria-expanded", String(open2));
    button.setAttribute("aria-label", open2 ? "Fechar menu" : "Abrir menu");
  }
  function toggleMenu(button) {
    const header = button.closest("header");
    if (!header) return;
    setButtonState(button, header.classList.toggle(OPEN_CLASS));
  }
  function closeMenu(link) {
    const header = link.closest("header");
    if (!header) return;
    header.classList.remove(OPEN_CLASS);
    const button = header.querySelector(MENU_BUTTON_SELECTOR);
    if (button) setButtonState(button, false);
  }
  function initMobileMenu() {
    document.addEventListener("click", (event) => {
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest(MENU_BUTTON_SELECTOR);
      if (button) {
        toggleMenu(button);
        return;
      }
      const link = event.target.closest(OPEN_NAV_LINK_SELECTOR);
      if (link) closeMenu(link);
    });
  }

  // src/site/pixel.ts
  var PIXEL_ID = "4424416794447577";
  var PIXEL_SRC = "https://connect.facebook.net/en_US/fbevents.js";
  var PIXEL_HOST = "connect.facebook.net";
  var state = "waiting";
  var pending = [];
  function allowPixelScripts() {
    const tt = window.trustedTypes;
    if (!tt) return true;
    try {
      tt.createPolicy("default", {
        createScriptURL: (url) => {
          const parsed = new URL(url, window.location.href);
          if (parsed.protocol === "https:" && parsed.hostname === PIXEL_HOST) return parsed.href;
          throw new TypeError("script bloqueado");
        }
      });
      return true;
    } catch {
      return false;
    }
  }
  function loadPixel() {
    if (window.fbq || !allowPixelScripts()) return;
    const queue = [];
    const fbq = ((...args) => {
      if (fbq.callMethod) fbq.callMethod(...args);
      else queue.push(args);
    });
    fbq.queue = queue;
    fbq.push = fbq;
    fbq.loaded = true;
    fbq.version = "2.0";
    window.fbq = fbq;
    window._fbq = fbq;
    const script = document.createElement("script");
    script.async = true;
    script.src = PIXEL_SRC;
    document.head.append(script);
    fbq("init", PIXEL_ID);
    fbq("track", "PageView");
  }
  function send(detail) {
    var _a, _b;
    (_b = window.fbq) == null ? void 0 : _b.call(window, "track", detail.name, (_a = detail.params) != null ? _a : {}, detail.eventID ? { eventID: detail.eventID } : void 0);
  }
  function decide(analytics) {
    if (analytics) {
      state = "on";
      loadPixel();
      pending.splice(0).forEach(send);
    } else {
      state = "off";
      pending.length = 0;
    }
  }
  function initPixel() {
    window.addEventListener(TRACK_EVENT, (event) => {
      if (state === "on") send(event.detail);
      else if (state === "waiting") pending.push(event.detail);
    });
    document.addEventListener("gorila:consent", (event) => decide(event.detail.analytics));
    const current2 = window.gorilaConsent;
    if (current2) decide(current2.analytics);
  }

  // src/shared/live.ts
  var CATALOG_EVENT = "ff:catalog";
  var CACHE_KEY = "ff-catalog-v1";
  var CACHE_MS = 6e4;
  var pending2 = null;
  function apply2(items) {
    applyLiveCatalog(items);
    window.dispatchEvent(new CustomEvent(CATALOG_EVENT));
  }
  function loadLiveCatalog() {
    if (pending2) return pending2;
    pending2 = (async () => {
      var _a;
      try {
        const cached = JSON.parse((_a = sessionStorage.getItem(CACHE_KEY)) != null ? _a : "null");
        if (cached && Date.now() - cached.at < CACHE_MS) return apply2(cached.items);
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
        apply2(data.items);
      } catch {
      }
    })();
    return pending2;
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

  // src/site/live-prices.ts
  var brl = (value) => formatBRL(cents(value));
  function fullPrice(kitId) {
    var _a;
    const parts = (_a = CATALOG2[kitId]) == null ? void 0 : _a.parts;
    if (!parts) return null;
    const prices = parts.map((id) => {
      var _a2;
      return (_a2 = CATALOG2[id]) == null ? void 0 : _a2.price;
    });
    return prices.every((p) => typeof p === "number") ? prices.reduce((a, b) => a + b, 0) : null;
  }
  var CATEGORY_LABEL = { "pre-treino": "Pré-treino", proteina: "Proteínas", creatina: "Creatina", barras: "Barras", outros: "Outros" };
  function el(tag, attrs, ...children) {
    const node = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
    node.append(...children);
    return node;
  }
  function productCard(item) {
    var _a;
    const photo = item.image ? el("img", { class: "pc-photo", src: item.image, alt: "", width: "300", height: "300", loading: "lazy" }) : el("span", { class: "pc-noimg" }, "Final Form");
    return el(
      "article",
      { class: "pc", "data-cat": item.category || "outros", "data-product": item.id },
      el("span", { class: "pc-img", "aria-hidden": "true" }, photo),
      el(
        "div",
        { class: "pc-body" },
        el("span", { class: "pc-brand" }, item.brand),
        el("h3", { class: "pc-name" }, item.name),
        el("span", { class: "pc-desc" }, (_a = item.description) != null ? _a : ""),
        el(
          "div",
          { class: "pc-foot" },
          el("span", { class: "pc-price", "data-price": item.id }, brl(item.price)),
          el("button", { type: "button", class: "cta cta--sm", "data-add-to-cart": item.id, "aria-label": `Comprar ${item.name}` }, "Comprar")
        )
      )
    );
  }
  function syncCards() {
    var _a;
    const ring = document.querySelector("[data-catalog]");
    if (!ring) return false;
    let changed = false;
    Object.values(CATALOG2).forEach((item) => {
      var _a2, _b, _c, _d;
      if (item.kind !== "product") return;
      let card = ring.querySelector(`[data-product="${CSS.escape(item.id)}"]`);
      if (!card && item.fromPanel && item.price > 0) {
        card = productCard(item);
        ring.append(card);
        changed = true;
      }
      if (!card) return;
      const name = (_a2 = card.querySelector(".pc-name a")) != null ? _a2 : card.querySelector(".pc-name");
      if (name && name.textContent !== item.name) name.textContent = item.name;
      const brand = card.querySelector(".pc-brand");
      if (brand && item.brand && brand.textContent !== item.brand) brand.textContent = item.brand;
      const desc = card.querySelector(".pc-desc");
      if (desc && item.description && desc.textContent !== item.description) desc.textContent = item.description;
      if (item.image) {
        const img = card.querySelector("img.pc-photo");
        if (img && img.getAttribute("src") !== item.image) img.src = item.image;
        else if (!img) (_b = card.querySelector(".pc-img")) == null ? void 0 : _b.replaceChildren(el("img", { class: "pc-photo", src: item.image, alt: "", width: "300", height: "300", loading: "lazy" }));
      }
      if (item.category && card.dataset.cat !== item.category) {
        card.dataset.cat = item.category;
        changed = true;
      }
      const off = ((_c = AVAILABILITY[item.id]) == null ? void 0 : _c.visible) === false ? "1" : "";
      if (((_d = card.dataset.off) != null ? _d : "") !== off) {
        if (off) card.dataset.off = off;
        else delete card.dataset.off;
        changed = true;
      }
    });
    const chips = document.querySelector(".chips2");
    const hasOther = Object.values(CATALOG2).some((i) => {
      var _a2;
      return i.kind === "product" && i.category === "outros" && ((_a2 = AVAILABILITY[i.id]) == null ? void 0 : _a2.visible) !== false;
    });
    if (chips && hasOther && !chips.querySelector('[data-filter="outros"]')) {
      chips.append(el("button", { type: "button", class: "chip", "data-filter": "outros", "aria-pressed": "false" }, (_a = CATEGORY_LABEL.outros) != null ? _a : "Outros"));
    }
    return changed;
  }
  function update() {
    if (syncCards()) refreshCatalogFilter();
    document.querySelectorAll("img[data-product-image]").forEach((img) => {
      var _a, _b, _c, _d;
      const src = (_b = CATALOG2[(_a = img.dataset.productImage) != null ? _a : ""]) == null ? void 0 : _b.image;
      if (!src) return;
      if (img.getAttribute("src") !== src) img.src = src;
      img.hidden = false;
      (_d = document.querySelector(`[data-product-image-empty="${CSS.escape((_c = img.dataset.productImage) != null ? _c : "")}"]`)) == null ? void 0 : _d.setAttribute("hidden", "");
    });
    document.querySelectorAll("[data-price]").forEach((el3) => {
      var _a, _b;
      const item = CATALOG2[(_a = el3.dataset.price) != null ? _a : ""];
      if (item) el3.textContent = `${(_b = el3.dataset.pricePrefix) != null ? _b : ""}${brl(item.price)}`;
    });
    document.querySelectorAll("[data-price-old]").forEach((el3) => {
      var _a, _b;
      const full = fullPrice((_a = el3.dataset.priceOld) != null ? _a : "");
      if (full) el3.textContent = `${(_b = el3.dataset.pricePrefix) != null ? _b : "De "}${brl(full)}`;
    });
    document.querySelectorAll("[data-product]:not([data-cat])").forEach((node) => {
      var _a, _b;
      node.hidden = ((_b = AVAILABILITY[(_a = node.dataset.product) != null ? _a : ""]) == null ? void 0 : _b.visible) === false;
    });
    document.querySelectorAll("[data-add-to-cart], [data-buy]").forEach((el3) => {
      var _a, _b, _c, _d, _e;
      const id = (_b = (_a = el3.dataset.addToCart) != null ? _a : el3.dataset.buy) != null ? _b : "";
      const soldOut = ((_c = AVAILABILITY[id]) == null ? void 0 : _c.available) === false;
      if (soldOut && !el3.dataset.soldOut) {
        el3.dataset.soldOut = "1";
        el3.dataset.label = (_d = el3.textContent) != null ? _d : "";
        el3.textContent = "Esgotado";
        el3.setAttribute("aria-disabled", "true");
        if (el3 instanceof HTMLButtonElement) el3.disabled = true;
        el3.classList.add("is-sold-out");
      } else if (!soldOut && el3.dataset.soldOut) {
        el3.textContent = (_e = el3.dataset.label) != null ? _e : el3.textContent;
        delete el3.dataset.soldOut;
        el3.removeAttribute("aria-disabled");
        if (el3 instanceof HTMLButtonElement) el3.disabled = false;
        el3.classList.remove("is-sold-out");
      }
    });
  }
  function initLivePrices() {
    window.addEventListener("ff:catalog", update);
    void loadLiveCatalog();
    document.addEventListener("click", (event) => {
      const target = event.target instanceof Element ? event.target.closest("[data-sold-out]") : null;
      if (target) {
        event.preventDefault();
        event.stopPropagation();
      }
    }, true);
  }

  // src/site/scrollfx.ts
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  function progress(section) {
    const rect = section.getBoundingClientRect();
    const vh = window.innerHeight;
    switch (section.dataset.scrub) {
      case "hero":
        return -rect.top / Math.max(1, rect.height * 0.9);
      case "pin":
        return -rect.top / Math.max(1, rect.height - vh);
      default:
        return (vh - rect.top) / Math.max(1, vh + rect.height);
    }
  }
  function initScrub() {
    const sections = Array.from(document.querySelectorAll("[data-scrub]"));
    const header = document.documentElement;
    let frame = 0;
    const update2 = () => {
      frame = 0;
      header.classList.toggle("hdr-float", window.scrollY > 140);
      if (reduce.matches) return;
      for (const section of sections) {
        const rect = section.getBoundingClientRect();
        if (rect.bottom < -200 || rect.top > window.innerHeight + 200) continue;
        const p = Math.min(1, Math.max(0, progress(section)));
        section.style.setProperty("--p", p.toFixed(4));
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update2);
    };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    update2();
  }
  function format(value, decimals) {
    return value.toLocaleString("pt-BR", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  }
  function initCounters() {
    const nodes = Array.from(document.querySelectorAll("[data-count-to]"));
    if (!nodes.length || reduce.matches || !("IntersectionObserver" in window)) return;
    const run = (el3) => {
      var _a, _b, _c, _d, _e;
      const from = Number((_a = el3.dataset.countFrom) != null ? _a : 0);
      const to = Number((_b = el3.dataset.countTo) != null ? _b : 0);
      const decimals = Number((_c = el3.dataset.countDecimals) != null ? _c : 0);
      const prefix = (_d = el3.dataset.countPrefix) != null ? _d : "";
      const suffix = (_e = el3.dataset.countSuffix) != null ? _e : "";
      const start = performance.now();
      const duration = 1400;
      const step = (now) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        el3.textContent = `${prefix}${format(from + (to - from) * eased, decimals)}${suffix}`;
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          io.unobserve(entry.target);
          run(entry.target);
        });
      },
      { threshold: 0.6 }
    );
    nodes.forEach((el3) => io.observe(el3));
  }
  function initGlow() {
    document.querySelectorAll("[data-glow]").forEach((card) => {
      card.addEventListener("pointermove", (event) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${event.clientX - rect.left}px`);
        card.style.setProperty("--my", `${event.clientY - rect.top}px`);
      });
    });
  }
  function initScrollFx() {
    if (!document.querySelector("[data-scrub], [data-count-to], [data-glow]")) return;
    initScrub();
    initCounters();
    initGlow();
  }

  // src/site/drawer.ts
  var COMMUNITY_URL = "https://chat.whatsapp.com/G61d4XzN63wAC1IecRwwFD";
  var onHome = () => Boolean(document.querySelector("[data-catalog]"));
  var homeLink = (hash) => onHome() ? hash : `index.html${hash}`;
  var CATEGORIES2 = [
    { label: "Pré-treino", hash: "#produtos-pre-treino", image: "assets/produtos/bope-black-skull-300g.webp" },
    { label: "Proteínas", hash: "#produtos-proteina", image: "assets/produtos/whey-synthesize-907g.webp" },
    { label: "Creatina", hash: "#produtos-creatina", image: "assets/produtos/creatina-hardcore-300g.webp" },
    { label: "Barras de proteína", hash: "#produtos-barras", image: "assets/produtos/protein-crisp-bar.webp" }
  ];
  function el2(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
    node.append(...children);
    return node;
  }
  var drawer = null;
  var lastTrigger = null;
  function build() {
    const close = el2("button", { type: "button", class: "dw-close", "aria-label": "Fechar menu" }, "×");
    const dialog = el2(
      "dialog",
      { class: "dw", "aria-labelledby": "dw-title" },
      el2(
        "div",
        { class: "dw-in" },
        el2("div", { class: "dw-head" }, el2("h2", { id: "dw-title" }, "Compre por categoria"), close),
        el2(
          "ul",
          { class: "dw-cats" },
          ...CATEGORIES2.map(
            (c) => el2("li", {}, el2("a", { href: homeLink(c.hash), class: "dw-cat" }, el2("span", { class: "dw-ring" }, el2("img", { src: c.image, alt: "", width: "56", height: "56" })), el2("span", {}, c.label)))
          )
        ),
        el2(
          "ul",
          { class: "dw-links" },
          el2("li", {}, el2("a", { href: homeLink("#produtos") }, "Todos os produtos")),
          el2("li", {}, el2("a", { href: "kits.html", class: "dw-hot" }, "Kits e promoções")),
          el2("li", {}, el2("a", { href: "treinos.html" }, "Treinos")),
          el2("li", {}, el2("a", { href: "conta.html" }, "Minha conta")),
          el2("li", {}, el2("a", { href: "carrinho.html" }, "Carrinho"))
        ),
        el2("a", { class: "dw-community", href: COMMUNITY_URL, target: "_blank", rel: "noopener" }, el2("strong", {}, "Final Form Community"), el2("span", {}, "Cupons e promoções no WhatsApp"))
      )
    );
    close.addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
      if (event.target instanceof Element && event.target.closest("a")) dialog.close();
    });
    dialog.addEventListener("close", () => {
      document.documentElement.classList.remove("dw-open");
      lastTrigger == null ? void 0 : lastTrigger.focus();
    });
    document.body.append(dialog);
    return dialog;
  }
  function open(trigger) {
    drawer != null ? drawer : drawer = build();
    lastTrigger = trigger;
    document.documentElement.classList.add("dw-open");
    drawer.showModal();
  }
  function initDrawer() {
    document.addEventListener("click", (event) => {
      const trigger = event.target instanceof Element ? event.target.closest("[data-drawer], [data-menu]") : null;
      if (!trigger || typeof HTMLDialogElement !== "function") return;
      event.preventDefault();
      event.stopPropagation();
      open(trigger);
    }, true);
  }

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
  function save(s) {
    try {
      if (s) localStorage.setItem(KEY, JSON.stringify(s));
      else localStorage.removeItem(KEY);
    } catch {
    }
    window.dispatchEvent(new CustomEvent(ACCOUNT_EVENT));
  }
  function captureLoginRedirect() {
    var _a;
    if (!location.hash.includes("access_token=")) return false;
    const params = new URLSearchParams(location.hash.slice(1));
    const access = params.get("access_token");
    const refresh = params.get("refresh_token");
    history.replaceState(null, "", location.pathname + location.search);
    if (!access || !refresh) return false;
    save(fromTokens(access, refresh, Number((_a = params.get("expires_in")) != null ? _a : 3600)));
    return true;
  }

  // src/site/reveal.ts
  var REVEAL_SELECTOR = ".rv,.rvs,.rvx";
  var PENDING_SELECTOR = ".rv:not(.on),.rvs:not(.on),.rvx:not(.on)";
  var VISIBLE_CLASS = "on";
  function supportsScrollTimeline() {
    return typeof CSS !== "undefined" && typeof CSS.supports === "function" && CSS.supports("animation-timeline: view()");
  }
  function showAllImmediately() {
    document.querySelectorAll(REVEAL_SELECTOR).forEach((element) => element.classList.add(VISIBLE_CLASS));
  }
  function observeOnScroll() {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add(VISIBLE_CLASS);
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -8% 0px" }
    );
    const watchPending = () => {
      document.querySelectorAll(PENDING_SELECTOR).forEach((element) => observer.observe(element));
    };
    watchPending();
    const app = document.getElementById("app");
    if (app) new MutationObserver(watchPending).observe(app, { childList: true, subtree: true });
  }
  function initScrollReveal() {
    if (supportsScrollTimeline()) return;
    if ("IntersectionObserver" in window) observeOnScroll();
    else showAllImmediately();
  }
  var STAGGER_SELECTOR = "[data-reveal]";
  var STAGGER_ITEM_SELECTOR = "[data-reveal-item]";
  var IN_CLASS = "is-in";
  function initStaggerReveal() {
    const targets = document.querySelectorAll(STAGGER_SELECTOR);
    targets.forEach((target) => {
      target.querySelectorAll(STAGGER_ITEM_SELECTOR).forEach((item, index) => {
        item.style.setProperty("--i", String(Math.min(index, 8)));
      });
    });
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || !("IntersectionObserver" in window)) {
      targets.forEach((target) => target.classList.add(IN_CLASS));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add(IN_CLASS);
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.05 }
    );
    targets.forEach((target) => observer.observe(target));
  }

  // src/site/main.ts
  function markJavaScriptEnabled() {
    const root = document.documentElement;
    root.classList.remove("nojs");
    root.classList.add("js");
  }
  markJavaScriptEnabled();
  initScrollReveal();
  initStaggerReveal();
  initMobileMenu();
  initCarousels();
  initCatalogFilter();
  initCartButtons();
  initCylinders();
  initFlipCards();
  captureLoginRedirect();
  initConsent();
  initPixel();
  initLivePrices();
  initScrollFx();
  initDrawer();
})();
