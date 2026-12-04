/**
 * Eventos de medição (Pixel da Meta). As páginas só disparam "ff:track";
 * src/site/pixel.ts decide se envia, conforme o consentimento de cookies.
 */
export const TRACK_EVENT = 'ff:track';

export interface TrackDetail {
  readonly name: 'AddToCart' | 'InitiateCheckout' | 'Purchase' | 'ViewContent';
  readonly params?: Record<string, unknown>;
  readonly eventID?: string;
}

declare global {
  interface WindowEventMap {
    'ff:track': CustomEvent<TrackDetail>;
  }
}

export function track(detail: TrackDetail): void {
  window.dispatchEvent(new CustomEvent(TRACK_EVENT, { detail }));
}

/** Lê os cookies _fbp/_fbc do Pixel para a API de Conversões casar a compra com o anúncio. */
export function pixelCookies(): { fbp: string; fbc: string } {
  const read = (key: string): string => {
    const match = document.cookie.split('; ').find((part) => part.startsWith(`${key}=`));
    return match ? decodeURIComponent(match.slice(key.length + 1)) : '';
  };
  return { fbp: read('_fbp'), fbc: read('_fbc') };
}

/** O visitante aceitou cookies de medição e anúncios? */
export function adsConsent(): boolean {
  try {
    const saved = JSON.parse(window.localStorage.getItem('gorila-consent-v1') ?? 'null') as { analytics?: unknown } | null;
    return saved?.analytics === true;
  } catch {
    return false;
  }
}
