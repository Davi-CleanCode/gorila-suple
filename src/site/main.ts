/** Entrada de site.js: comportamentos comuns a todas as páginas. */
import { initCarousels } from './carousel';
import { initCatalogFilter } from './catalog-filter';
import { initCartButtons } from './cart-buttons';
import { initConsent } from './consent';
import { initCylinders } from './cylinder';
import { initFlipCards } from './flip';
import { initMobileMenu } from './menu';
import { initPixel } from './pixel';
import { initLivePrices } from './live-prices';
import { initScrollFx } from './scrollfx';
import { initScrollReveal, initStaggerReveal } from './reveal';

function markJavaScriptEnabled(): void {
  const root = document.documentElement;
  root.classList.remove('nojs');
  root.classList.add('js');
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
initPixel();
initLivePrices();
initScrollFx();
