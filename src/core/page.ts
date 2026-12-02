/**
 * Ponte entre as páginas e o runtime global carregado por runtime.js.
 * Só tipos são importados de ./runtime, então o runtime não é duplicado em cada página.
 */
import type { Component as ComponentBase, ComponentClass, GorilaRuntimeApi } from './runtime';

const HYDRATION_DELAY_MS = 1200;
const APP_SELECTOR = 'app';
const TEMPLATE_SELECTOR = 'tpl';

function runtime(): GorilaRuntimeApi {
  if (!window.GorilaRuntime) {
    throw new Error('[Final Form] runtime.js precisa ser carregado antes do script da página.');
  }
  return window.GorilaRuntime;
}

/** Classe base dos componentes de página (vem do runtime global). */
export const PageComponent = runtime().Component;

/** Monta o componente em #app usando o template #tpl e marca a página como hidratada. */
export function mountPage<C extends ComponentBase<object, object>>(ComponentType: ComponentClass<C>): C {
  const root = document.getElementById(APP_SELECTOR);
  const instance = runtime().mount(root, document.getElementById(TEMPLATE_SELECTOR), ComponentType);
  window.setTimeout(() => root?.classList.add('hydrated'), HYDRATION_DELAY_MS);
  return instance;
}
