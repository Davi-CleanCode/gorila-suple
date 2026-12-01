/** Entrada de site.js: comportamentos comuns a todas as páginas. */
import { initCarousels } from './carousel';
import { initConsent } from './consent';
import { initMobileMenu } from './menu';
import { initScrollReveal } from './reveal';

function markJavaScriptEnabled(): void {
  const root = document.documentElement;
  root.classList.remove('nojs');
  root.classList.add('js');
}

markJavaScriptEnabled();
initScrollReveal();
initMobileMenu();
initCarousels();
initConsent();
