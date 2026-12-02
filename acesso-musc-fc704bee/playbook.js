/* Gerado a partir de src/ — não edite à mão. Rode `npm run compile`. */
"use strict";
(() => {
  // src/playbook/progress.ts
  var EMPTY = { week: 1, checked: {}, done: {} };
  function isFlagMap(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value) && Object.values(value).every((flag) => flag === true);
  }
  function isProgressData(value) {
    if (typeof value !== "object" || value === null) return false;
    const data = value;
    return Number.isInteger(data.week) && isFlagMap(data.checked) && isFlagMap(data.done);
  }
  var Progress = class {
    constructor(storageKey, weekCount) {
      this.storageKey = storageKey;
      this.weekCount = weekCount;
      this.data = this.load();
    }
    get week() {
      return this.data.week;
    }
    set week(week) {
      this.data.week = Math.min(this.weekCount, Math.max(1, week));
      this.save();
    }
    isChecked(week, day, item) {
      return this.data.checked[itemKey(week, day, item)] === true;
    }
    toggle(week, day, item) {
      const key = itemKey(week, day, item);
      const checked = !this.data.checked[key];
      if (checked) this.data.checked[key] = true;
      else delete this.data.checked[key];
      this.save();
      return checked;
    }
    isDone(week, day) {
      return this.data.done[dayKey(week, day)] === true;
    }
    setDone(week, day, done) {
      const key = dayKey(week, day);
      if (done) this.data.done[key] = true;
      else delete this.data.done[key];
      this.save();
    }
    resetWeek(week) {
      const prefix = `s${week}:`;
      for (const map of [this.data.checked, this.data.done]) {
        for (const key of Object.keys(map)) if (key.startsWith(prefix)) delete map[key];
      }
      this.save();
    }
    load() {
      var _a;
      try {
        const parsed = JSON.parse((_a = localStorage.getItem(this.storageKey)) != null ? _a : "null");
        if (isProgressData(parsed)) {
          return { ...parsed, week: Math.min(this.weekCount, Math.max(1, parsed.week)) };
        }
      } catch {
      }
      return structuredCloneSafe(EMPTY);
    }
    save() {
      try {
        localStorage.setItem(this.storageKey, JSON.stringify(this.data));
      } catch {
      }
    }
  };
  function itemKey(week, day, item) {
    return `${dayKey(week, day)}:${item}`;
  }
  function dayKey(week, day) {
    return `s${week}:${day}`;
  }
  function structuredCloneSafe(data) {
    return { week: data.week, checked: { ...data.checked }, done: { ...data.done } };
  }

  // src/playbook/dom.ts
  function h(tag, props = {}, ...children) {
    var _a, _b;
    const element = document.createElement(tag);
    if (props.className) element.className = props.className;
    for (const [name, value] of Object.entries((_a = props.attrs) != null ? _a : {})) element.setAttribute(name, value);
    for (const [event, listener] of Object.entries((_b = props.on) != null ? _b : {})) {
      if (listener) element.addEventListener(event, listener);
    }
    for (const child of children) {
      if (child === null || child === void 0 || child === false) continue;
      element.append(typeof child === "string" ? document.createTextNode(child) : child);
    }
    return element;
  }
  var SVG_NS = "http://www.w3.org/2000/svg";
  function icon(path, size = 18) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("width", String(size));
    svg.setAttribute("height", String(size));
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2.2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    const shape = document.createElementNS(SVG_NS, "path");
    shape.setAttribute("d", path);
    svg.append(shape);
    return svg;
  }
  var ICONS = {
    back: "m15 18-6-6 6-6",
    next: "m9 18 6-6-6-6",
    check: "M20 6 9 17l-5-5",
    timer: "M12 8v5l3 2M9 2h6M12 22a9 9 0 1 0 0-18 9 9 0 0 0 0 18z",
    close: "M18 6 6 18M6 6l12 12",
    info: "M12 16v-4M12 8h.01M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z"
  };

  // src/playbook/rest-timer.ts
  var PRESETS_SECONDS = [60, 90, 120];
  var TICK_MS = 250;
  var FINISH_VIBRATION_MS = [200, 100, 200];
  function formatClock(totalSeconds) {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${String(seconds).padStart(2, "0")}`;
  }
  var RestTimer = class {
    constructor() {
      this.endsAt = 0;
      this.intervalId = null;
      this.display = h("span", { className: "timer-display", attrs: { "aria-live": "polite" } }, "Descanso");
      this.stopButton = h(
        "button",
        { className: "timer-stop", attrs: { type: "button", "aria-label": "Parar cronômetro", hidden: "" }, on: { click: () => this.stop() } },
        icon(ICONS.close, 16)
      );
      const presets = PRESETS_SECONDS.map(
        (seconds) => h(
          "button",
          { className: "timer-preset", attrs: { type: "button" }, on: { click: () => this.start(seconds) } },
          `${seconds}s`
        )
      );
      this.element = h(
        "aside",
        { className: "timer", attrs: { "aria-label": "Cronômetro de descanso" } },
        h("span", { className: "timer-icon" }, icon(ICONS.timer, 18)),
        this.display,
        h("div", { className: "timer-presets" }, ...presets, this.stopButton)
      );
    }
    start(seconds) {
      this.endsAt = Date.now() + seconds * 1e3;
      this.element.classList.add("is-running");
      this.element.classList.remove("is-finished");
      this.stopButton.hidden = false;
      this.clearInterval();
      this.tick();
      this.intervalId = window.setInterval(() => this.tick(), TICK_MS);
    }
    stop() {
      this.clearInterval();
      this.element.classList.remove("is-running", "is-finished");
      this.stopButton.hidden = true;
      this.display.textContent = "Descanso";
    }
    tick() {
      var _a;
      const remaining = Math.max(0, Math.ceil((this.endsAt - Date.now()) / 1e3));
      this.display.textContent = formatClock(remaining);
      if (remaining > 0) return;
      this.clearInterval();
      this.element.classList.replace("is-running", "is-finished");
      this.display.textContent = "Bora, próxima série!";
      (_a = navigator.vibrate) == null ? void 0 : _a.call(navigator, FINISH_VIBRATION_MS);
    }
    clearInterval() {
      if (this.intervalId !== null) window.clearInterval(this.intervalId);
      this.intervalId = null;
    }
  };

  // src/playbook/views.ts
  var DAY_ROUTE_PREFIX = "#/dia/";
  function dayRoute(day) {
    return `${DAY_ROUTE_PREFIX}${day}`;
  }
  function parseDayRoute(hash) {
    return hash.startsWith(DAY_ROUTE_PREFIX) ? hash.slice(DAY_ROUTE_PREFIX.length) : null;
  }
  function currentPhase(ctx) {
    var _a;
    return (_a = ctx.plan.weeks[ctx.progress.week - 1]) != null ? _a : ctx.plan.weeks[0];
  }
  function homeView(ctx) {
    const { plan } = ctx;
    return h(
      "main",
      { className: "view" },
      h(
        "header",
        { className: "cover" },
        h("p", { className: "eyebrow" }, plan.eyebrow),
        h("h1", { className: "cover-title" }, plan.title),
        h("p", { className: "serif cover-tagline" }, plan.tagline),
        h("p", { className: "muted" }, plan.intro)
      ),
      howToSection(plan),
      weekSection(ctx),
      daysSection(ctx),
      glossarySection(plan),
      safetySection(plan)
    );
  }
  function howToSection(plan) {
    return h(
      "section",
      { className: "panel" },
      h("h2", { className: "section-title" }, "Como usar"),
      h(
        "ol",
        { className: "steps" },
        ...plan.howTo.map((step, index) => h("li", {}, h("span", { className: "step-n" }, String(index + 1)), h("span", {}, step)))
      )
    );
  }
  function weekSection(ctx) {
    const phase = currentPhase(ctx);
    const tabs = ctx.plan.weeks.map((week) => {
      const active = week.number === ctx.progress.week;
      return h(
        "button",
        {
          className: `week-tab${active ? " is-active" : ""}`,
          attrs: { type: "button", role: "tab", "aria-selected": String(active) },
          on: {
            click: () => {
              ctx.progress.week = week.number;
              ctx.rerender();
            }
          }
        },
        h("span", { className: "week-n" }, `Semana ${week.number}`),
        h("span", { className: "week-name" }, week.name)
      );
    });
    return h(
      "section",
      { className: "panel" },
      h("h2", { className: "section-title" }, "Escolha a semana"),
      h("div", { className: "week-tabs", attrs: { role: "tablist", "aria-label": "Semanas do ciclo" } }, ...tabs),
      h(
        "div",
        { className: "phase" },
        h("p", { className: "phase-name" }, `Semana ${phase.number} · ${phase.name}`),
        h("p", { className: "muted" }, phase.note),
        prescriptionChips(phase),
        h("p", { className: "phase-effort" }, icon(ICONS.info, 16), phase.effort)
      )
    );
  }
  function prescriptionChips(phase) {
    return h(
      "div",
      { className: "chips" },
      h("span", { className: "chip" }, `${phase.sets} × ${phase.reps}`),
      h("span", { className: "chip" }, `Descanso ${phase.rest}`)
    );
  }
  function daysSection(ctx) {
    const buttons = ctx.plan.days.map((day) => {
      const done = ctx.progress.isDone(ctx.progress.week, day.id);
      return h(
        "button",
        {
          className: `day-btn day-${day.kind}${done ? " is-done" : ""}`,
          attrs: { type: "button" },
          on: { click: () => ctx.navigate(dayRoute(day.id)) }
        },
        h("span", { className: "day-label" }, day.label),
        h("span", { className: "day-focus" }, day.focus),
        done ? h("span", { className: "day-check", attrs: { "aria-label": "Concluído" } }, icon(ICONS.check, 16)) : null
      );
    });
    return h(
      "section",
      { className: "panel" },
      h("h2", { className: "section-title" }, "Toque no dia que deseja ver"),
      h("div", { className: "days" }, ...buttons),
      h(
        "button",
        {
          className: "link-btn",
          attrs: { type: "button" },
          on: {
            click: () => {
              ctx.progress.resetWeek(ctx.progress.week);
              ctx.rerender();
            }
          }
        },
        `Zerar marcações da Semana ${ctx.progress.week}`
      )
    );
  }
  function glossarySection(plan) {
    return h(
      "section",
      { className: "panel" },
      h("h2", { className: "section-title" }, "Entenda os termos"),
      ...plan.glossary.map(
        (entry) => h("details", { className: "term" }, h("summary", {}, entry.term), h("p", { className: "muted" }, entry.meaning))
      )
    );
  }
  function safetySection(plan) {
    return h(
      "section",
      { className: "panel safety" },
      h("h2", { className: "section-title" }, "Antes de tudo"),
      h("ul", { className: "bullets" }, ...plan.safety.map((line) => h("li", {}, line)))
    );
  }
  function dayView(ctx, day) {
    return day.kind === "treino" ? trainingDayView(ctx, day) : recoveryDayView(ctx, day);
  }
  function dayHeader(ctx, day) {
    return h(
      "header",
      { className: "day-header" },
      h(
        "button",
        { className: "back-btn", attrs: { type: "button" }, on: { click: () => ctx.navigate("#/") } },
        icon(ICONS.back, 18),
        `Semana ${ctx.progress.week}`
      ),
      h("h1", { className: "day-title" }, day.label, h("span", { className: "day-title-focus" }, day.focus))
    );
  }
  function trainingDayView(ctx, day) {
    const phase = currentPhase(ctx);
    return h(
      "main",
      { className: "view" },
      dayHeader(ctx, day),
      h(
        "section",
        { className: "panel" },
        h("p", { className: "eyebrow" }, `Semana ${phase.number} · ${phase.name}`),
        prescriptionChips(phase),
        h("p", { className: "phase-effort" }, icon(ICONS.info, 16), phase.effort),
        h("h2", { className: "section-title" }, "Músculos trabalhados"),
        h("ul", { className: "muscles" }, ...day.muscles.map((muscle) => h("li", {}, muscle)))
      ),
      checklistSection(ctx, day.id, "Aquecimento (8–10 min)", "aq", day.warmup),
      ...day.blocks.map(
        (block, blockIndex) => h(
          "section",
          { className: "block" },
          h("h2", { className: "block-title" }, block.title),
          ...block.exercises.map(
            (exercise, exerciseIndex) => exerciseCard(ctx, day.id, exercise, `b${blockIndex}e${exerciseIndex}`, phase)
          )
        )
      ),
      finishButton(ctx, day.id)
    );
  }
  var SETS_PATTERN = /^(\d+)\s*×/;
  function prescriptionFor(exercise, phase) {
    var _a, _b, _c;
    return (_c = (_b = (_a = exercise.byWeek) == null ? void 0 : _a[phase.number - 1]) != null ? _b : exercise.fixed) != null ? _c : `${phase.sets} × ${phase.reps}`;
  }
  function checkCount(prescription) {
    const match = prescription.match(SETS_PATTERN);
    return match ? Number(match[1]) : 1;
  }
  function exerciseCard(ctx, day, exercise, id, phase) {
    const prescription = prescriptionFor(exercise, phase);
    const setCount = checkCount(prescription);
    const singleCheck = !SETS_PATTERN.test(prescription);
    const week = ctx.progress.week;
    const setButtons = Array.from({ length: setCount }, (_unused, index) => {
      const item = `${id}s${index}`;
      const button = h(
        "button",
        {
          className: `set-btn${singleCheck ? " set-btn--wide" : ""}`,
          attrs: {
            type: "button",
            "aria-pressed": String(ctx.progress.isChecked(week, day, item)),
            "aria-label": singleCheck ? `${exercise.name} feito` : `Série ${index + 1} de ${exercise.name}`
          }
        },
        singleCheck ? "Feito" : String(index + 1)
      );
      button.addEventListener("click", () => {
        button.setAttribute("aria-pressed", String(ctx.progress.toggle(week, day, item)));
      });
      return button;
    });
    return h(
      "article",
      { className: "exercise" },
      h(
        "div",
        { className: "exercise-head" },
        h("h3", { className: "exercise-name" }, exercise.name),
        h("span", { className: "exercise-rx" }, prescription)
      ),
      h("p", { className: "muted" }, exercise.cue),
      exercise.alternative ? h("details", { className: "alt" }, h("summary", {}, "Alternativa"), h("p", { className: "muted" }, exercise.alternative)) : null,
      h("div", { className: "sets" }, h("span", { className: "sets-label" }, singleCheck ? "Marcar" : "Séries feitas"), ...setButtons)
    );
  }
  function checklistSection(ctx, day, title, prefix, items) {
    const week = ctx.progress.week;
    return h(
      "section",
      { className: "panel" },
      h("h2", { className: "section-title" }, title),
      h(
        "ul",
        { className: "checklist" },
        ...items.map((text, index) => {
          const item = `${prefix}${index}`;
          const button = h(
            "button",
            { className: "check-item", attrs: { type: "button", "aria-pressed": String(ctx.progress.isChecked(week, day, item)) } },
            h("span", { className: "check-box" }, icon(ICONS.check, 14)),
            h("span", {}, text)
          );
          button.addEventListener("click", () => {
            button.setAttribute("aria-pressed", String(ctx.progress.toggle(week, day, item)));
          });
          return h("li", {}, button);
        })
      )
    );
  }
  function recoveryDayView(ctx, day) {
    return h(
      "main",
      { className: "view" },
      dayHeader(ctx, day),
      checklistSection(ctx, day.id, day.kind === "descanso" ? "Hoje é dia de" : "Para hoje", "rc", day.tasks),
      finishButton(ctx, day.id)
    );
  }
  function finishButton(ctx, day) {
    const week = ctx.progress.week;
    const done = ctx.progress.isDone(week, day);
    return h(
      "div",
      { className: "finish" },
      h(
        "button",
        {
          className: `finish-btn${done ? " is-done" : ""}`,
          attrs: { type: "button" },
          on: {
            click: () => {
              ctx.progress.setDone(week, day, !done);
              if (done) ctx.rerender();
              else ctx.navigate("#/");
            }
          }
        },
        done ? "Dia concluído · desmarcar" : "Concluir o dia"
      )
    );
  }

  // src/playbook/app.ts
  var STORAGE_PREFIX = "gorila-playbook-v1:";
  function startPlaybook(plan) {
    const root = document.getElementById("playbook");
    if (!root) throw new Error("[Playbook] Elemento #playbook não encontrado.");
    const progress = new Progress(STORAGE_PREFIX + plan.id, plan.weeks.length);
    const timer = new RestTimer();
    const render = () => {
      const dayId = parseDayRoute(location.hash);
      const day = dayId ? plan.days.find((candidate) => candidate.id === dayId) : void 0;
      root.replaceChildren(day ? dayView(context, day) : homeView(context));
      root.append(timer.element);
    };
    const context = {
      plan,
      progress,
      rerender: render,
      navigate: (route) => {
        if (location.hash === route) render();
        else location.hash = route;
        window.scrollTo({ top: 0 });
      }
    };
    window.addEventListener("hashchange", render);
    render();
  }

  // src/playbook/plans/shared.ts
  var STRENGTH_WARMUP = [
    "5 min de bike, esteira ou remo em ritmo leve, até aquecer o corpo",
    "Mobilidade: 10 rotações de quadril e 10 de ombro para cada lado",
    "No 1º exercício, faça 2 séries leves (metade da carga) antes das séries do dia"
  ];
  var BASE_GLOSSARY = [
    { term: "Série", meaning: 'Um bloco de repetições seguidas. "4 × 10" quer dizer 4 séries de 10 repetições.' },
    { term: "Repetição", meaning: "Uma execução completa do movimento: descer e subir." },
    { term: "Descanso", meaning: "Tempo parado entre uma série e outra. Use o cronômetro do rodapé." },
    {
      term: "Esforço",
      meaning: 'Quanto ainda sobraria no tanque ao fim da série. "Sobrar 2" significa que você conseguiria fazer mais 2 repetições com boa execução.'
    },
    {
      term: "Carga",
      meaning: "O peso usado. Quando todas as séries ficarem fáceis no esforço pedido, aumente um pouco no treino seguinte."
    },
    { term: "Alternativa", meaning: "Troca para quando o aparelho estiver ocupado ou alguma articulação reclamar." },
    {
      term: "Semana de recuperação",
      meaning: "Semana mais leve no fim do ciclo. Não é tempo perdido: é quando o corpo consolida o ganho."
    }
  ];
  var BASE_SAFETY = [
    "Se você tem alguma condição de saúde, passe por uma avaliação médica antes de começar.",
    "Dor articular aguda, tontura, falta de ar fora do normal ou dor no peito: pare o treino e procure orientação.",
    "Execução vem antes da carga. Sempre."
  ];

  // src/playbook/plans/plan-musculacao.ts
  var PLAN_MUSCULACAO = {
    id: "musculacao",
    eyebrow: "Playbook Final Form · Hipertrofia",
    title: "Musculação",
    tagline: "Divisão clara. Carga subindo. Shape respondendo.",
    intro: "Cinco treinos por semana, um grupo muscular por vez, com progressão de carga planejada. Serve para bulking e para cutting: quem muda é a dieta, o treino segue pesado.",
    howTo: [
      "Escolha a semana em que você está. Comece sempre pela Semana 1.",
      "Toque no dia de hoje para abrir o treino completo.",
      "Marque cada série feita e anote mentalmente a carga: na próxima semana ela sobe."
    ],
    weeks: [
      {
        number: 1,
        name: "Base",
        sets: 3,
        reps: "12",
        rest: "60–90 s",
        effort: "Termine cada série sentindo que faria mais 2 ou 3 repetições.",
        note: "Encontre a carga certa de cada exercício. Execução impecável antes de tudo."
      },
      {
        number: 2,
        name: "Volume",
        sets: 4,
        reps: "10",
        rest: "90 s",
        effort: "Termine cada série sentindo que faria mais 2 repetições.",
        note: "Uma série a mais em cada exercício. Mantenha a carga da Semana 1 ou suba um pouco."
      },
      {
        number: 3,
        name: "Intensidade",
        sets: 4,
        reps: "8",
        rest: "90–120 s",
        effort: "Termine cada série sentindo que faria só mais 1 repetição.",
        note: "Carga mais pesada do ciclo. Descanse bem entre as séries e não negocie a execução."
      },
      {
        number: 4,
        name: "Recuperação",
        sets: 2,
        reps: "12",
        rest: "60 s",
        effort: "Carga leve: termine cada série sobrando 4 ou mais repetições.",
        note: "Semana leve de propósito. Depois dela, recomece da Semana 1 com cargas maiores."
      }
    ],
    days: [
      {
        id: "seg",
        label: "Segunda",
        kind: "treino",
        focus: "Peito e tríceps",
        muscles: ["Peitoral", "Tríceps", "Ombro anterior"],
        warmup: STRENGTH_WARMUP,
        blocks: [
          {
            title: "Peitoral",
            exercises: [
              { name: "Supino reto com barra", cue: "Escápulas encaixadas, pés firmes. Desça a barra até tocar o peito e empurre forte.", alternative: "Supino reto com halteres." },
              { name: "Supino inclinado com halteres", cue: "Banco a 30°. Desça os halteres até a linha do peito, cotovelos a 45° do corpo." },
              { name: "Crucifixo na polia (cross-over)", cue: "Braços levemente flexionados, feche as mãos à frente do peito e segure 1 segundo." },
              { name: "Voador (peck deck)", cue: "Cotovelos na altura do peito. Volte devagar sentindo o alongamento." }
            ]
          },
          {
            title: "Tríceps",
            exercises: [
              { name: "Tríceps na polia com barra V", cue: "Cotovelos colados no corpo, estenda até o fim sem balançar o tronco." },
              { name: "Tríceps francês com halter", cue: "Sentado, halter atrás da cabeça. Só o antebraço se move.", alternative: "Tríceps na polia com corda acima da cabeça." }
            ]
          }
        ]
      },
      {
        id: "ter",
        label: "Terça",
        kind: "treino",
        focus: "Costas e bíceps",
        muscles: ["Dorsal", "Trapézio médio", "Bíceps", "Antebraço"],
        warmup: STRENGTH_WARMUP,
        blocks: [
          {
            title: "Dorsal",
            exercises: [
              { name: "Puxada frontal pegada aberta", cue: "Puxe a barra até a parte de cima do peito, sem jogar o corpo para trás." },
              { name: "Remada curvada com barra", cue: "Tronco inclinado a 45°, coluna reta. Puxe a barra até o umbigo.", alternative: "Remada no cavalinho (T-bar) com apoio de peito." },
              { name: "Remada baixa com triângulo", cue: "Peito alto, cotovelos rentes ao corpo. Segure 1 segundo com as costas contraídas." },
              { name: "Pulldown com corda", cue: "Braços quase estendidos, leve a corda até as coxas usando as costas." }
            ]
          },
          {
            title: "Bíceps",
            exercises: [
              { name: "Rosca direta com barra", cue: "Cotovelos parados. Suba sem embalo e desça em 3 segundos." },
              { name: "Rosca martelo com halteres", cue: "Palmas viradas uma para a outra, alternando os braços." }
            ]
          }
        ]
      },
      {
        id: "qua",
        label: "Quarta",
        kind: "treino",
        focus: "Pernas: quadríceps",
        muscles: ["Quadríceps", "Glúteos", "Panturrilha"],
        warmup: STRENGTH_WARMUP,
        blocks: [
          {
            title: "Quadríceps",
            exercises: [
              { name: "Agachamento livre", cue: "Barra nas costas, pés na largura dos ombros. Desça até a coxa ficar paralela ao chão.", alternative: "Agachamento no smith ou hack machine." },
              { name: "Leg press 45°", cue: "Pés no meio da plataforma. Desça até onde a lombar continua encostada." },
              { name: "Afundo búlgaro com halteres", cue: "Pé de trás apoiado no banco. Desça reto, joelho da frente alinhado com o pé." },
              { name: "Cadeira extensora", cue: "Segure 1 segundo lá em cima e desça devagar." }
            ]
          },
          {
            title: "Panturrilha",
            exercises: [{ name: "Panturrilha em pé", fixed: "4 × 15", cue: "Pausa de 1 segundo em cima e alongue bem embaixo." }]
          }
        ]
      },
      {
        id: "qui",
        label: "Quinta",
        kind: "treino",
        focus: "Ombros e abdômen",
        muscles: ["Ombros", "Trapézio", "Abdômen"],
        warmup: STRENGTH_WARMUP,
        blocks: [
          {
            title: "Ombros",
            exercises: [
              { name: "Desenvolvimento com halteres sentado", cue: "Encosto alto. Empurre os halteres para cima sem travar os cotovelos." },
              { name: "Elevação lateral com halteres", cue: "Suba até a altura dos ombros, cotovelos levemente flexionados." },
              { name: "Elevação frontal na polia", cue: "Suba até a linha dos olhos, sem balançar o corpo." },
              { name: "Voador invertido", cue: "Peito apoiado, abra os braços puxando com a parte de trás do ombro." },
              { name: "Encolhimento com halteres", cue: "Suba os ombros em direção às orelhas e segure 1 segundo." }
            ]
          },
          {
            title: "Abdômen",
            exercises: [
              { name: "Abdominal na polia (crunch)", fixed: "4 × 15", cue: "Ajoelhado, enrole o tronco levando os cotovelos em direção às coxas." },
              { name: "Elevação de pernas", fixed: "3 × 15", cue: "Deitado ou pendurado, suba as pernas sem embalo e desça devagar." }
            ]
          }
        ]
      },
      {
        id: "sex",
        label: "Sexta",
        kind: "treino",
        focus: "Pernas: posterior e glúteo",
        muscles: ["Posterior de coxa", "Glúteos", "Panturrilha"],
        warmup: STRENGTH_WARMUP,
        blocks: [
          {
            title: "Posterior e glúteo",
            exercises: [
              { name: "Stiff com barra", cue: "Joelhos levemente dobrados, quadril para trás. Barra rente às pernas, coluna sempre reta." },
              { name: "Mesa flexora", cue: "Quadril colado no apoio. Desça em 3 segundos." },
              { name: "Elevação pélvica com barra", cue: "Costas no banco, queixo para baixo. Suba e aperte os glúteos por 1 segundo." },
              { name: "Cadeira abdutora", cue: "Tronco levemente inclinado à frente. Abra as pernas e volte controlando." }
            ]
          },
          {
            title: "Panturrilha",
            exercises: [{ name: "Panturrilha sentado", fixed: "4 × 15", cue: "Amplitude completa, pausa embaixo e em cima." }]
          }
        ]
      },
      {
        id: "sab",
        label: "Sábado",
        kind: "recuperacao",
        focus: "Recuperação ativa",
        tasks: ["Caminhada ou bike leve de 30 a 40 minutos", "Alongamento de peitoral, quadril e posterior: 2 × 30 s cada", "Dormir 7 horas ou mais"]
      },
      {
        id: "dom",
        label: "Domingo",
        kind: "descanso",
        focus: "Descanso",
        tasks: ["Descanso completo. O músculo cresce enquanto você descansa.", "Planeje as refeições e o treino da semana"]
      }
    ],
    glossary: [
      ...BASE_GLOSSARY,
      {
        term: "Bulking e cutting",
        meaning: "O treino é o mesmo nos dois. No bulking, busque subir a carga toda semana. No cutting, segure a carga o máximo possível e não corte séries: quem ajusta é a dieta."
      }
    ],
    safety: BASE_SAFETY
  };

  // src/playbook/entries/plan-musculacao.ts
  startPlaybook(PLAN_MUSCULACAO);
})();
