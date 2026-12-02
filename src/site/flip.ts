/**
 * Foto de kit com giro 3D: no hover (desktop) o CSS vira o card; no toque e no teclado,
 * o botão [data-flip-toggle] alterna .is-flipped. Tocar na foto (fora de links) também vira.
 */
const FLIP = '[data-flip]';
const TOGGLE = '[data-flip-toggle]';
const FLIPPED = 'is-flipped';

function setFlipped(card: HTMLElement, flipped: boolean): void {
  card.classList.toggle(FLIPPED, flipped);
  card.querySelectorAll(TOGGLE).forEach((button) => button.setAttribute('aria-pressed', String(flipped)));
}

export function initFlipCards(): void {
  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const card = event.target.closest<HTMLElement>(FLIP);
    if (!card) return;
    const toggle = event.target.closest(TOGGLE);
    if (!toggle && event.target.closest('a')) return;
    setFlipped(card, !card.classList.contains(FLIPPED));
  });
}
