/** Telas do playbook. Cada função devolve um elemento pronto; o estado mora em Progress. */
import { h, icon, ICONS } from './dom';
import type { Progress } from './progress';
import type { Day, DayId, Exercise, Plan, RecoveryDay, TrainingDay, WeekPhase } from './types';

export interface ViewContext {
  readonly plan: Plan;
  readonly progress: Progress;
  readonly navigate: (route: string) => void;
  readonly rerender: () => void;
}

const DAY_ROUTE_PREFIX = '#/dia/';

export function dayRoute(day: DayId): string {
  return `${DAY_ROUTE_PREFIX}${day}`;
}

export function parseDayRoute(hash: string): string | null {
  return hash.startsWith(DAY_ROUTE_PREFIX) ? hash.slice(DAY_ROUTE_PREFIX.length) : null;
}

function currentPhase(ctx: ViewContext): WeekPhase {
  return ctx.plan.weeks[ctx.progress.week - 1] ?? ctx.plan.weeks[0]!;
}

/* ---------- Capa ---------- */

export function homeView(ctx: ViewContext): HTMLElement {
  const { plan } = ctx;
  return h(
    'main',
    { className: 'view' },
    h(
      'header',
      { className: 'cover' },
      h('p', { className: 'eyebrow' }, plan.eyebrow),
      h('h1', { className: 'cover-title' }, plan.title),
      h('p', { className: 'serif cover-tagline' }, plan.tagline),
      h('p', { className: 'muted' }, plan.intro),
    ),
    howToSection(plan),
    weekSection(ctx),
    daysSection(ctx),
    glossarySection(plan),
    safetySection(plan),
  );
}

function howToSection(plan: Plan): HTMLElement {
  return h(
    'section',
    { className: 'panel' },
    h('h2', { className: 'section-title' }, 'Como usar'),
    h(
      'ol',
      { className: 'steps' },
      ...plan.howTo.map((step, index) => h('li', {}, h('span', { className: 'step-n' }, String(index + 1)), h('span', {}, step))),
    ),
  );
}

function weekSection(ctx: ViewContext): HTMLElement {
  const phase = currentPhase(ctx);
  const tabs = ctx.plan.weeks.map((week) => {
    const active = week.number === ctx.progress.week;
    return h(
      'button',
      {
        className: `week-tab${active ? ' is-active' : ''}`,
        attrs: { type: 'button', role: 'tab', 'aria-selected': String(active) },
        on: {
          click: () => {
            ctx.progress.week = week.number;
            ctx.rerender();
          },
        },
      },
      h('span', { className: 'week-n' }, `Semana ${week.number}`),
      h('span', { className: 'week-name' }, week.name),
    );
  });

  return h(
    'section',
    { className: 'panel' },
    h('h2', { className: 'section-title' }, 'Escolha a semana'),
    h('div', { className: 'week-tabs', attrs: { role: 'tablist', 'aria-label': 'Semanas do ciclo' } }, ...tabs),
    h(
      'div',
      { className: 'phase' },
      h('p', { className: 'phase-name' }, `Semana ${phase.number} · ${phase.name}`),
      h('p', { className: 'muted' }, phase.note),
      prescriptionChips(phase),
      h('p', { className: 'phase-effort' }, icon(ICONS.info, 16), phase.effort),
    ),
  );
}

function prescriptionChips(phase: WeekPhase): HTMLElement {
  return h(
    'div',
    { className: 'chips' },
    h('span', { className: 'chip' }, `${phase.sets} × ${phase.reps}`),
    h('span', { className: 'chip' }, `Descanso ${phase.rest}`),
  );
}

function daysSection(ctx: ViewContext): HTMLElement {
  const buttons = ctx.plan.days.map((day) => {
    const done = ctx.progress.isDone(ctx.progress.week, day.id);
    return h(
      'button',
      {
        className: `day-btn day-${day.kind}${done ? ' is-done' : ''}`,
        attrs: { type: 'button' },
        on: { click: () => ctx.navigate(dayRoute(day.id)) },
      },
      h('span', { className: 'day-label' }, day.label),
      h('span', { className: 'day-focus' }, day.focus),
      done ? h('span', { className: 'day-check', attrs: { 'aria-label': 'Concluído' } }, icon(ICONS.check, 16)) : null,
    );
  });

  return h(
    'section',
    { className: 'panel' },
    h('h2', { className: 'section-title' }, 'Toque no dia que deseja ver'),
    h('div', { className: 'days' }, ...buttons),
    h(
      'button',
      {
        className: 'link-btn',
        attrs: { type: 'button' },
        on: {
          click: () => {
            ctx.progress.resetWeek(ctx.progress.week);
            ctx.rerender();
          },
        },
      },
      `Zerar marcações da Semana ${ctx.progress.week}`,
    ),
  );
}

function glossarySection(plan: Plan): HTMLElement {
  return h(
    'section',
    { className: 'panel' },
    h('h2', { className: 'section-title' }, 'Entenda os termos'),
    ...plan.glossary.map((entry) =>
      h('details', { className: 'term' }, h('summary', {}, entry.term), h('p', { className: 'muted' }, entry.meaning)),
    ),
  );
}

function safetySection(plan: Plan): HTMLElement {
  return h(
    'section',
    { className: 'panel safety' },
    h('h2', { className: 'section-title' }, 'Antes de tudo'),
    h('ul', { className: 'bullets' }, ...plan.safety.map((line) => h('li', {}, line))),
  );
}

/* ---------- Dia ---------- */

export function dayView(ctx: ViewContext, day: Day): HTMLElement {
  return day.kind === 'treino' ? trainingDayView(ctx, day) : recoveryDayView(ctx, day);
}

function dayHeader(ctx: ViewContext, day: Day): HTMLElement {
  return h(
    'header',
    { className: 'day-header' },
    h(
      'button',
      { className: 'back-btn', attrs: { type: 'button' }, on: { click: () => ctx.navigate('#/') } },
      icon(ICONS.back, 18),
      `Semana ${ctx.progress.week}`,
    ),
    h('h1', { className: 'day-title' }, day.label, h('span', { className: 'day-title-focus' }, day.focus)),
  );
}

function trainingDayView(ctx: ViewContext, day: TrainingDay): HTMLElement {
  const phase = currentPhase(ctx);
  return h(
    'main',
    { className: 'view' },
    dayHeader(ctx, day),
    h(
      'section',
      { className: 'panel' },
      h('p', { className: 'eyebrow' }, `Semana ${phase.number} · ${phase.name}`),
      prescriptionChips(phase),
      h('p', { className: 'phase-effort' }, icon(ICONS.info, 16), phase.effort),
      h('h2', { className: 'section-title' }, 'Músculos trabalhados'),
      h('ul', { className: 'muscles' }, ...day.muscles.map((muscle) => h('li', {}, muscle))),
    ),
    checklistSection(ctx, day.id, 'Aquecimento (8–10 min)', 'aq', day.warmup),
    ...day.blocks.map((block, blockIndex) =>
      h(
        'section',
        { className: 'block' },
        h('h2', { className: 'block-title' }, block.title),
        ...block.exercises.map((exercise, exerciseIndex) =>
          exerciseCard(ctx, day.id, exercise, `b${blockIndex}e${exerciseIndex}`, phase),
        ),
      ),
    ),
    finishButton(ctx, day.id),
  );
}

const SETS_PATTERN = /^(\d+)\s*×/;

function prescriptionFor(exercise: Exercise, phase: WeekPhase): string {
  return exercise.byWeek?.[phase.number - 1] ?? exercise.fixed ?? `${phase.sets} × ${phase.reps}`;
}

/** "4 × 400 m" vira 4 marcações; prescrições sem séries ("30 min") viram uma só ("Feito"). */
function checkCount(prescription: string): number {
  const match = prescription.match(SETS_PATTERN);
  return match ? Number(match[1]) : 1;
}

function exerciseCard(ctx: ViewContext, day: DayId, exercise: Exercise, id: string, phase: WeekPhase): HTMLElement {
  const prescription = prescriptionFor(exercise, phase);
  const setCount = checkCount(prescription);
  const singleCheck = !SETS_PATTERN.test(prescription);
  const week = ctx.progress.week;

  const setButtons = Array.from({ length: setCount }, (_unused, index) => {
    const item = `${id}s${index}`;
    const button = h(
      'button',
      {
        className: `set-btn${singleCheck ? ' set-btn--wide' : ''}`,
        attrs: {
          type: 'button',
          'aria-pressed': String(ctx.progress.isChecked(week, day, item)),
          'aria-label': singleCheck ? `${exercise.name} feito` : `Série ${index + 1} de ${exercise.name}`,
        },
      },
      singleCheck ? 'Feito' : String(index + 1),
    );
    button.addEventListener('click', () => {
      button.setAttribute('aria-pressed', String(ctx.progress.toggle(week, day, item)));
    });
    return button;
  });

  return h(
    'article',
    { className: 'exercise' },
    h(
      'div',
      { className: 'exercise-head' },
      h('h3', { className: 'exercise-name' }, exercise.name),
      h('span', { className: 'exercise-rx' }, prescription),
    ),
    h('p', { className: 'muted' }, exercise.cue),
    exercise.alternative
      ? h('details', { className: 'alt' }, h('summary', {}, 'Alternativa'), h('p', { className: 'muted' }, exercise.alternative))
      : null,
    h('div', { className: 'sets' }, h('span', { className: 'sets-label' }, singleCheck ? 'Marcar' : 'Séries feitas'), ...setButtons),
  );
}

function checklistSection(ctx: ViewContext, day: DayId, title: string, prefix: string, items: readonly string[]): HTMLElement {
  const week = ctx.progress.week;
  return h(
    'section',
    { className: 'panel' },
    h('h2', { className: 'section-title' }, title),
    h(
      'ul',
      { className: 'checklist' },
      ...items.map((text, index) => {
        const item = `${prefix}${index}`;
        const button = h(
          'button',
          { className: 'check-item', attrs: { type: 'button', 'aria-pressed': String(ctx.progress.isChecked(week, day, item)) } },
          h('span', { className: 'check-box' }, icon(ICONS.check, 14)),
          h('span', {}, text),
        );
        button.addEventListener('click', () => {
          button.setAttribute('aria-pressed', String(ctx.progress.toggle(week, day, item)));
        });
        return h('li', {}, button);
      }),
    ),
  );
}

function recoveryDayView(ctx: ViewContext, day: RecoveryDay): HTMLElement {
  return h(
    'main',
    { className: 'view' },
    dayHeader(ctx, day),
    checklistSection(ctx, day.id, day.kind === 'descanso' ? 'Hoje é dia de' : 'Para hoje', 'rc', day.tasks),
    finishButton(ctx, day.id),
  );
}

function finishButton(ctx: ViewContext, day: DayId): HTMLElement {
  const week = ctx.progress.week;
  const done = ctx.progress.isDone(week, day);
  return h(
    'div',
    { className: 'finish' },
    h(
      'button',
      {
        className: `finish-btn${done ? ' is-done' : ''}`,
        attrs: { type: 'button' },
        on: {
          click: () => {
            ctx.progress.setDone(week, day, !done);
            if (done) ctx.rerender();
            else ctx.navigate('#/');
          },
        },
      },
      done ? 'Dia concluído · desmarcar' : 'Concluir o dia',
    ),
  );
}
