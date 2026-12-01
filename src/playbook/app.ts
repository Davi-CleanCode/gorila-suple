/**
 * Motor do playbook interativo. Cada plano tem a própria entrada em entries/,
 * para que o arquivo de um plano nunca carregue o conteúdo dos outros.
 * Navegação por hash (#/ e #/dia/seg) para o botão "voltar" do celular funcionar.
 */
import { Progress } from './progress';
import { RestTimer } from './rest-timer';
import type { Plan } from './types';
import { dayView, homeView, parseDayRoute, type ViewContext } from './views';

const STORAGE_PREFIX = 'gorila-playbook-v1:';

export function startPlaybook(plan: Plan): void {
  const root = document.getElementById('playbook');
  if (!root) throw new Error('[Playbook] Elemento #playbook não encontrado.');

  const progress = new Progress(STORAGE_PREFIX + plan.id, plan.weeks.length);
  const timer = new RestTimer();

  const render = (): void => {
    const dayId = parseDayRoute(location.hash);
    const day = dayId ? plan.days.find((candidate) => candidate.id === dayId) : undefined;
    root.replaceChildren(day ? dayView(context, day) : homeView(context));
    root.append(timer.element);
  };

  const context: ViewContext = {
    plan,
    progress,
    rerender: render,
    navigate: (route) => {
      if (location.hash === route) render();
      else location.hash = route;
      window.scrollTo({ top: 0 });
    },
  };

  window.addEventListener('hashchange', render);
  render();
}
