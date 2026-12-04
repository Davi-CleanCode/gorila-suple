/**
 * Pixel da Meta, carregado só depois que o visitante aceita os cookies de medição e anúncios.
 * As páginas disparam "ff:track" (src/shared/track.ts); os eventos esperam numa fila até a decisão.
 * O site exige Trusted Types: a política "default" só libera scripts de connect.facebook.net.
 */
import { TRACK_EVENT, type TrackDetail } from '../shared/track';

const PIXEL_ID = '4424416794447577';
const PIXEL_SRC = 'https://connect.facebook.net/en_US/fbevents.js';
const PIXEL_HOST = 'connect.facebook.net';

type Fbq = ((...args: unknown[]) => void) & { callMethod?: (...a: unknown[]) => void; queue: unknown[][]; loaded: boolean; version: string; push: unknown };

declare global {
  interface Window {
    fbq?: Fbq;
    _fbq?: Fbq;
    trustedTypes?: { createPolicy: (name: string, rules: { createScriptURL?: (url: string) => string }) => unknown };
  }
}

let state: 'waiting' | 'on' | 'off' = 'waiting';
const pending: TrackDetail[] = [];

function allowPixelScripts(): boolean {
  const tt = window.trustedTypes;
  if (!tt) return true;
  try {
    tt.createPolicy('default', {
      createScriptURL: (url: string) => {
        const parsed = new URL(url, window.location.href);
        if (parsed.protocol === 'https:' && parsed.hostname === PIXEL_HOST) return parsed.href;
        throw new TypeError('script bloqueado');
      },
    });
    return true;
  } catch {
    return false; // política já criada ou proibida pela CSP
  }
}

function loadPixel(): void {
  if (window.fbq || !allowPixelScripts()) return;
  const queue: unknown[][] = [];
  const fbq = ((...args: unknown[]) => {
    if (fbq.callMethod) fbq.callMethod(...args);
    else queue.push(args);
  }) as Fbq;
  fbq.queue = queue;
  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = '2.0';
  window.fbq = fbq;
  window._fbq = fbq;
  const script = document.createElement('script');
  script.async = true;
  script.src = PIXEL_SRC; // passa pela política "default" acima
  document.head.append(script);
  fbq('init', PIXEL_ID);
  fbq('track', 'PageView');
}

function send(detail: TrackDetail): void {
  window.fbq?.('track', detail.name, detail.params ?? {}, detail.eventID ? { eventID: detail.eventID } : undefined);
}

function decide(analytics: boolean): void {
  if (analytics) {
    state = 'on';
    loadPixel();
    pending.splice(0).forEach(send);
  } else {
    state = 'off';
    pending.length = 0;
  }
}

export function initPixel(): void {
  window.addEventListener(TRACK_EVENT, (event) => {
    if (state === 'on') send(event.detail);
    else if (state === 'waiting') pending.push(event.detail);
  });
  document.addEventListener('gorila:consent', (event) => decide(event.detail.analytics));
  const current = window.gorilaConsent;
  if (current) decide(current.analytics);
}
