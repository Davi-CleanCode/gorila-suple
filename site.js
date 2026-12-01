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

  // src/site/consent.ts
  var STORAGE_KEY = "gorila-consent-v1";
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
      const parsed = JSON.parse((_a = localStorage.getItem(STORAGE_KEY)) != null ? _a : "null");
      return isConsent(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }
  function saveConsent(analytics) {
    const consent = Object.freeze({ essential: true, analytics, date: (/* @__PURE__ */ new Date()).toISOString() });
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(consent));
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

  // src/site/main.ts
  function markJavaScriptEnabled() {
    const root = document.documentElement;
    root.classList.remove("nojs");
    root.classList.add("js");
  }
  markJavaScriptEnabled();
  initScrollReveal();
  initMobileMenu();
  initCarousels();
  initConsent();
})();
