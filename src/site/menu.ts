/** Menu hambúrguer do celular. Usa delegação de eventos porque o cabeçalho pode ser re-renderizado. */
const MENU_BUTTON_SELECTOR = '[data-menu]';
const OPEN_NAV_LINK_SELECTOR = 'header.open .nav a';
const OPEN_CLASS = 'open';

function setButtonState(button: Element, open: boolean): void {
  button.setAttribute('aria-expanded', String(open));
  button.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
}

function toggleMenu(button: Element): void {
  const header = button.closest('header');
  if (!header) return;
  setButtonState(button, header.classList.toggle(OPEN_CLASS));
}

function closeMenu(link: Element): void {
  const header = link.closest('header');
  if (!header) return;
  header.classList.remove(OPEN_CLASS);
  const button = header.querySelector(MENU_BUTTON_SELECTOR);
  if (button) setButtonState(button, false);
}

export function initMobileMenu(): void {
  document.addEventListener('click', (event) => {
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
