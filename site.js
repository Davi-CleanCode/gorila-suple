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
  function pageWidth(track) {
    const firstCard = track.firstElementChild;
    if (!(firstCard instanceof HTMLElement)) return track.clientWidth;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    const step = firstCard.offsetWidth + gap;
    const cardsPerPage = Math.max(1, Math.floor((track.clientWidth + gap) / step));
    return cardsPerPage * step;
  }
  function scrollPage(track, direction) {
    track.scrollBy({ left: direction * pageWidth(track), behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }
  function syncCarousel(carousel) {
    const track = carousel.querySelector(TRACK);
    if (!track) return;
    const { scrollLeft, scrollWidth, clientWidth } = track;
    const scrollable = scrollWidth - clientWidth > EDGE_TOLERANCE_PX;
    carousel.setAttribute("data-scrollable", String(scrollable));
    const prev = carousel.querySelector(PREV);
    const next = carousel.querySelector(NEXT);
    if (prev) prev.disabled = scrollLeft <= EDGE_TOLERANCE_PX;
    if (next) next.disabled = scrollLeft + clientWidth >= scrollWidth - EDGE_TOLERANCE_PX;
    const progress = carousel.querySelector(PROGRESS);
    if (progress && scrollWidth > 0 && clientWidth > 0) {
      progress.style.setProperty("--carousel-size", String(clientWidth / scrollWidth));
      progress.style.setProperty("--carousel-offset", String(scrollLeft / clientWidth));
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
    const track = (_a = button == null ? void 0 : button.closest(CAROUSEL)) == null ? void 0 : _a.querySelector(TRACK);
    if (!button || !track) return;
    scrollPage(track, button.matches(PREV) ? -1 : 1);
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
  function apply(category, query) {
    const root = catalog();
    if (!root) return;
    const q = normalize(query);
    let visible = 0;
    root.querySelectorAll(CARD).forEach((card) => {
      var _a;
      const inCategory = category === ALL || card.dataset.cat === category;
      const matches = !q || normalize((_a = card.textContent) != null ? _a : "").includes(q);
      const show = inCategory && matches;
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
  var CATALOG2 = Object.freeze({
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
    if (!Object.prototype.hasOwnProperty.call(CATALOG2, id)) return readCart();
    const lines = readCart();
    const existing = lines.find((line) => line.id === id);
    const next = existing ? lines.map((line) => line.id === id ? { id, qty: Math.min(MAX_QUANTITY, line.qty + qty) } : line) : [...lines, { id, qty }];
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
    document.querySelectorAll(COUNT_SELECTOR).forEach((el) => {
      el.textContent = String(count);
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
    return root.clientWidth < 560 ? 210 : 280;
  }
  function visibleItems(ring) {
    return Array.from(ring.querySelectorAll(ITEM)).filter((item) => !item.hidden);
  }
  function render(state) {
    const { ring, items, step, radius } = state;
    const n = items.length;
    ring.style.transform = `translateZ(${-radius}px) rotateY(${-state.index * step}deg)`;
    items.forEach((item, i) => {
      let delta = state.loop ? ((i - state.index) * step % 360 + 540) % 360 - 180 : (i - state.index) * step;
      if (n === 1) delta = 0;
      const isFront = Math.abs(delta) < step / 2;
      item.classList.toggle(FRONT_CLASS, isFront);
      if (state.scrollSection && step > 0) {
        const steps = delta / step;
        const fade = steps > 0 ? 1 - Math.max(0, steps - 0.15) / 1.1 : 1 - Math.max(0, -steps - 0.6) / 1.4;
        item.style.opacity = String(Math.max(0, Math.min(1, fade)));
      } else {
        item.style.opacity = String(Math.max(0, 1 - Math.abs(delta) / 110));
      }
      item.querySelectorAll("a,button").forEach((el) => {
        if (isFront) el.removeAttribute("tabindex");
        else el.setAttribute("tabindex", "-1");
      });
      item.setAttribute("aria-hidden", String(!isFront));
    });
    const count = state.root.querySelector(COUNT2);
    const shown = Math.round(state.index);
    if (count) count.textContent = n ? `${(shown % n + n) % n + 1} / ${n}` : "0 / 0";
  }
  function layout(state, resetIndex) {
    const { root, ring } = state;
    const width = cardWidth(root);
    const items = visibleItems(ring);
    const n = items.length;
    state.items = items;
    const maxStep = root.clientWidth < 560 ? 40 : 34;
    state.loop = !state.scrollSection && n > 1 && 360 / n <= maxStep;
    state.step = n > 1 ? Math.min(360 / n, maxStep) : 0;
    if (resetIndex) state.index = 0;
    ring.querySelectorAll(ITEM).forEach((item) => {
      item.style.width = `${width}px`;
      item.style.transform = "";
    });
    const gap = 24;
    state.radius = n <= 1 ? 0 : (width / 2 + gap / 2) / Math.tan(state.step * Math.PI / 360);
    let height = 0;
    items.forEach((item, i) => {
      height = Math.max(height, item.offsetHeight);
      item.style.transform = `rotateY(${i * state.step}deg) translateZ(${state.radius}px)`;
    });
    ring.style.width = `${width}px`;
    ring.style.height = `${height}px`;
    root.style.setProperty("--cyl-h", `${height}px`);
    if (state.scrollSection) {
      state.scrollSection.style.setProperty("--n", String(Math.max(1, n)));
      const header = document.querySelector("header");
      state.scrollSection.style.setProperty("--hd-h", `${header ? header.offsetHeight : 0}px`);
      syncWithScroll(state);
    }
    render(state);
  }
  function scrollRange(section) {
    return Math.max(1, section.offsetHeight - window.innerHeight);
  }
  function syncWithScroll(state) {
    const section = state.scrollSection;
    if (!section) return;
    const n = state.items.length;
    const progress = Math.min(1, Math.max(0, -section.getBoundingClientRect().top / scrollRange(section)));
    state.index = n > 1 ? progress * (n - 1) : 0;
  }
  function scrollToIndex(state, target) {
    const section = state.scrollSection;
    const n = state.items.length;
    if (!section || n < 2) return;
    const index = Math.max(0, Math.min(n - 1, target));
    const top = section.getBoundingClientRect().top + window.scrollY + index / (n - 1) * scrollRange(section);
    window.scrollTo({ top, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
  function go(state, delta) {
    const n = state.items.length;
    if (n < 2) return;
    if (state.scrollSection) {
      scrollToIndex(state, Math.round(state.index) + delta);
      return;
    }
    state.index = state.loop ? state.index + delta : Math.max(0, Math.min(n - 1, state.index + delta));
    render(state);
  }
  function stopAutoplay(state) {
    state.userTouched = true;
    if (state.timer !== void 0) window.clearInterval(state.timer);
    state.timer = void 0;
  }
  function startAutoplay(state) {
    if (state.scrollSection) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    state.timer = window.setInterval(() => {
      if (state.userTouched || document.visibilityState !== "visible") return;
      const atEnd = !state.loop && state.index >= state.items.length - 1;
      if (atEnd) {
        state.index = 0;
        render(state);
      } else go(state, 1);
    }, AUTOPLAY_MS);
  }
  function bindDrag(state) {
    const { root } = state;
    let startX = 0;
    let dragging = false;
    let moved = false;
    root.addEventListener("pointerdown", (event) => {
      if (state.scrollSection) return;
      if (event.target.closest(`${PREV2},${NEXT2}`)) return;
      dragging = true;
      moved = false;
      startX = event.clientX;
    });
    root.addEventListener("pointermove", (event) => {
      if (!dragging) return;
      const dx = event.clientX - startX;
      if (Math.abs(dx) >= DRAG_STEP_PX) {
        stopAutoplay(state);
        go(state, dx < 0 ? 1 : -1);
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
        stopAutoplay(state);
        const i = state.items.indexOf(item);
        if (i < 0) return;
        const n = state.items.length;
        if (state.scrollSection) {
          scrollToIndex(state, i);
          return;
        }
        const current = (state.index % n + n) % n;
        let delta = i - current;
        if (state.loop) {
          if (delta > n / 2) delta -= n;
          if (delta < -n / 2) delta += n;
        }
        go(state, delta);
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
    const state = { root, ring, index: 0, radius: 0, step: 0, items: [], timer: void 0, userTouched: false, loop: true, scrollSection };
    layout(state, true);
    (_a = root.querySelector(PREV2)) == null ? void 0 : _a.addEventListener("click", () => {
      stopAutoplay(state);
      go(state, -1);
    });
    (_b = root.querySelector(NEXT2)) == null ? void 0 : _b.addEventListener("click", () => {
      stopAutoplay(state);
      go(state, 1);
    });
    root.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft") {
        stopAutoplay(state);
        go(state, -1);
      } else if (event.key === "ArrowRight") {
        stopAutoplay(state);
        go(state, 1);
      }
    });
    root.addEventListener("mouseenter", () => stopAutoplay(state));
    bindDrag(state);
    new MutationObserver(() => layout(state, true)).observe(ring, { attributes: true, attributeFilter: ["hidden"], subtree: true });
    let resizeFrame = 0;
    window.addEventListener("resize", () => {
      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(() => layout(state, false));
    });
    (_c = document.fonts) == null ? void 0 : _c.ready.then(() => layout(state, false));
    if (scrollSection) {
      let scrollFrame = 0;
      window.addEventListener(
        "scroll",
        () => {
          cancelAnimationFrame(scrollFrame);
          scrollFrame = requestAnimationFrame(() => {
            syncWithScroll(state);
            render(state);
          });
        },
        { passive: true }
      );
    }
    startAutoplay(state);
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
  function setButtonState(button, open) {
    button.setAttribute("aria-expanded", String(open));
    button.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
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
  initConsent();
})();
