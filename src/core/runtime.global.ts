/** Entrada de runtime.js: expõe o runtime em window.GorilaRuntime para as páginas. */
import { GorilaRuntime } from './runtime';

declare global {
  interface Window {
    GorilaRuntime: typeof GorilaRuntime;
  }
}

window.GorilaRuntime = Object.freeze(GorilaRuntime);
