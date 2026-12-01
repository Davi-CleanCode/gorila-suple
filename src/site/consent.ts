/**
 * Consentimento de cookies (LGPD): só armazenamento essencial até o visitante aceitar.
 * Scripts de rastreamento (ex.: Meta Pixel) só podem carregar quando window.gorilaConsent.analytics === true,
 * de preferência ouvindo o evento "gorila:consent".
 */
export interface Consent {
  readonly essential: true;
  readonly analytics: boolean;
  readonly date: string;
}

declare global {
  interface Window {
    gorilaConsent: Consent | null;
  }
  interface DocumentEventMap {
    'gorila:consent': CustomEvent<Consent>;
  }
}

const STORAGE_KEY = 'gorila-consent-v1';
const BANNER_CLASS = 'ck';
const PREFERENCES_TRIGGER_SELECTOR = '[data-cookie-prefs]';
const PRIVACY_LINK = 'privacidade.html#cookies';
const BANNER_TEXT =
  'Usamos cookies essenciais para o site funcionar. Com a sua permissão, também usamos cookies de medição e anúncios para melhorar a sua experiência. ';

function isConsent(value: unknown): value is Consent {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    candidate.essential === true &&
    typeof candidate.analytics === 'boolean' &&
    typeof candidate.date === 'string' &&
    !Number.isNaN(Date.parse(candidate.date))
  );
}

/** Lê e valida o consentimento salvo; qualquer valor adulterado é descartado. */
function readConsent(): Consent | null {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    return isConsent(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function saveConsent(analytics: boolean): void {
  const consent: Consent = Object.freeze({ essential: true, analytics, date: new Date().toISOString() });
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(consent));
  } catch {
    // Navegação privada ou storage cheio: o consentimento vale só para esta visita.
  }
  window.gorilaConsent = consent;
  document.dispatchEvent(new CustomEvent('gorila:consent', { detail: consent }));
}

function createButton(label: string, onClick: () => void, primary = false): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  if (primary) button.className = 'pri';
  button.addEventListener('click', onClick);
  return button;
}

function showBanner(): void {
  if (document.querySelector(`.${BANNER_CLASS}`)) return;

  const banner = document.createElement('section');
  banner.className = BANNER_CLASS;
  banner.setAttribute('role', 'dialog');
  banner.setAttribute('aria-label', 'Aviso de cookies');

  const message = document.createElement('p');
  message.textContent = BANNER_TEXT;
  const learnMore = document.createElement('a');
  learnMore.href = PRIVACY_LINK;
  learnMore.textContent = 'Saiba mais';
  message.appendChild(learnMore);

  const choose = (analytics: boolean) => (): void => {
    saveConsent(analytics);
    banner.remove();
  };
  const actions = document.createElement('div');
  actions.append(createButton('Aceitar todos', choose(true), true), createButton('Só essenciais', choose(false)));

  banner.append(message, actions);
  document.body.appendChild(banner);
}

export function initConsent(): void {
  window.gorilaConsent = readConsent();
  if (!window.gorilaConsent) showBanner();

  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    if (!event.target.closest(PREFERENCES_TRIGGER_SELECTOR)) return;
    event.preventDefault();
    showBanner();
  });
}
