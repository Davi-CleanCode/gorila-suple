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
  var RUN_WARMUP = [
    "10 min de trote bem leve",
    "Educativos: 2 × 20 m de skipping, anfersen e passada lateral",
    "2 acelerações progressivas de 60 m"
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
  var RUN_GLOSSARY = [
    {
      term: "Ritmo de conversa",
      meaning: "Rápido o bastante para suar, leve o bastante para falar frases completas. É a base de toda corrida leve."
    },
    { term: "Tiro", meaning: "Trecho em ritmo forte e controlado. Entre um tiro e outro, 90 s de trote leve ou caminhada." },
    { term: "Trote", meaning: "Corrida bem leve, quase caminhando. Serve para aquecer, recuperar e desaquecer." }
  ];
  var BASE_SAFETY = [
    "Se você tem alguma condição de saúde, passe por uma avaliação médica antes de começar.",
    "Dor articular aguda, tontura, falta de ar fora do normal ou dor no peito: pare o treino e procure orientação.",
    "Execução vem antes da carga. Sempre."
  ];

  // src/playbook/plans/plan-corrida.ts
  var PLAN_CORRIDA = {
    id: "musculacao-corrida",
    eyebrow: "Playbook Final Form · Endurance",
    title: "Musculação + Corrida",
    tagline: "Correr mais longe sem perder o shape.",
    intro: "Força para proteger as articulações e manter a massa muscular, mais tiros, rodagem e longão para evoluir o pace. Tudo encaixado na mesma semana.",
    howTo: [
      "Escolha a semana em que você está. Comece sempre pela Semana 1.",
      "Toque no dia de hoje: força ou corrida.",
      "Marque cada série e cada corrida feita. Seu progresso fica salvo neste aparelho."
    ],
    weeks: [
      {
        number: 1,
        name: "Base",
        sets: 3,
        reps: "10",
        rest: "90 s",
        effort: "Força: sobrar 3 repetições. Corrida: confortável, sem chegar no limite.",
        note: "Construa o hábito e encontre seus ritmos. A maior parte das corridas é leve."
      },
      {
        number: 2,
        name: "Construção",
        sets: 3,
        reps: "8",
        rest: "90 s",
        effort: "Força: sobrar 2 repetições. Corrida: tiros firmes e constantes.",
        note: "Mais tiros e um longão maior. A carga na musculação sobe um pouco."
      },
      {
        number: 3,
        name: "Pico",
        sets: 4,
        reps: "6",
        rest: "2 min",
        effort: "Força: sobrar 1 repetição. Corrida: tiros fortes, mas sem quebrar.",
        note: "Semana mais exigente do ciclo. Sono e alimentação fazem diferença aqui."
      },
      {
        number: 4,
        name: "Recuperação",
        sets: 2,
        reps: "8",
        rest: "90 s",
        effort: "Tudo leve: termine cada série e cada corrida com folga.",
        note: "Semana leve para o corpo assimilar. Depois, recomece da Semana 1 um pouco mais forte."
      }
    ],
    days: [
      {
        id: "seg",
        label: "Segunda",
        kind: "treino",
        focus: "Força inferior",
        muscles: ["Quadríceps", "Glúteos", "Posterior de coxa", "Panturrilha", "Core"],
        warmup: STRENGTH_WARMUP,
        blocks: [
          {
            title: "Pernas",
            exercises: [
              { name: "Afundo búlgaro com halteres", cue: "Pé de trás no banco, desça reto. Fortalece cada perna separadamente, como na corrida." },
              { name: "Levantamento terra romeno", cue: "Quadril para trás, coluna reta. Posterior forte protege o joelho." },
              { name: "Leg press 45°", cue: "Pés no meio da plataforma, desça até onde a lombar fica encostada." },
              { name: "Panturrilha em pé unilateral", fixed: "3 × 15 cada perna", cue: "Uma perna de cada vez, pausa em cima. Panturrilha forte é menos lesão." }
            ]
          },
          {
            title: "Core",
            exercises: [{ name: "Prancha lateral", fixed: "3 × 30 s cada lado", cue: "Quadril alto, corpo em linha reta da cabeça aos pés." }]
          }
        ]
      },
      {
        id: "ter",
        label: "Terça",
        kind: "treino",
        focus: "Corrida: tiros",
        muscles: ["Condicionamento", "Pernas"],
        warmup: RUN_WARMUP,
        blocks: [
          {
            title: "Corrida",
            exercises: [
              {
                name: "Tiros",
                byWeek: ["6 × 400 m", "8 × 400 m", "6 × 800 m", "4 × 400 m"],
                cue: "Ritmo forte e constante, 90 s de trote entre os tiros. O último tem que sair igual ao primeiro."
              },
              { name: "Desaquecimento", fixed: "10 min", cue: "Trote bem leve e caminhada até a respiração normalizar." }
            ]
          }
        ]
      },
      {
        id: "qua",
        label: "Quarta",
        kind: "treino",
        focus: "Força superior + core",
        muscles: ["Costas", "Peitoral", "Ombros", "Core"],
        warmup: STRENGTH_WARMUP,
        blocks: [
          {
            title: "Superiores",
            exercises: [
              { name: "Puxada frontal", cue: "Puxe até o peito sem jogar o corpo para trás." },
              { name: "Supino com halteres", cue: "Escápulas encaixadas, desça até a linha do peito." },
              { name: "Remada unilateral com halter", cue: "Apoie mão e joelho no banco, puxe o halter em direção ao quadril." },
              { name: "Desenvolvimento com halteres", cue: "Empurre para cima sem arquear a lombar." }
            ]
          },
          {
            title: "Core",
            exercises: [
              { name: "Dead bug", fixed: "3 × 10 cada lado", cue: "Lombar colada no chão, estenda braço e perna opostos devagar." },
              { name: "Elevação pélvica unilateral", fixed: "3 × 12 cada lado", cue: "Uma perna no chão, outra no ar. Suba o quadril e aperte o glúteo." }
            ]
          }
        ]
      },
      {
        id: "qui",
        label: "Quinta",
        kind: "treino",
        focus: "Corrida: rodagem leve",
        muscles: ["Resistência aeróbica"],
        warmup: ["5 min de caminhada rápida", "Mobilidade de tornozelo e quadril: 10 de cada lado"],
        blocks: [
          {
            title: "Corrida",
            exercises: [
              { name: "Rodagem", byWeek: ["25 min", "30 min", "35 min", "25 min"], cue: "Ritmo de conversa do início ao fim. É leve de propósito." },
              { name: "Educativos no final", fixed: "4 × 20 m", cue: "Skipping e anfersen, focando em passadas curtas e rápidas." }
            ]
          }
        ]
      },
      {
        id: "sex",
        label: "Sexta",
        kind: "treino",
        focus: "Força corpo inteiro",
        muscles: ["Pernas", "Costas", "Peitoral", "Core"],
        warmup: STRENGTH_WARMUP,
        blocks: [
          {
            title: "Corpo inteiro",
            exercises: [
              { name: "Agachamento goblet", cue: "Halter colado ao peito, tronco alto, desça controlando." },
              { name: "Stiff com halteres", cue: "Quadril para trás, halteres rentes às pernas, coluna reta." },
              { name: "Flexão de braço", cue: "Corpo em linha reta, peito quase encosta no chão.", alternative: "Flexão com os joelhos apoiados." },
              { name: "Subida no banco (step-up)", cue: "Suba empurrando com a perna de cima, sem impulso da de baixo." },
              { name: "Panturrilha sentado", fixed: "3 × 15", cue: "Amplitude completa, pausa embaixo e em cima." }
            ]
          }
        ]
      },
      {
        id: "sab",
        label: "Sábado",
        kind: "treino",
        focus: "Longão",
        muscles: ["Resistência aeróbica"],
        warmup: ["5 min de caminhada rápida", "Educativos leves: 2 × 20 m de skipping"],
        blocks: [
          {
            title: "Corrida",
            exercises: [
              { name: "Longão", byWeek: ["5 km", "6 km", "8 km", "5 km"], cue: "Ritmo de conversa. Leve água se passar de 45 minutos." }
            ]
          }
        ]
      },
      {
        id: "dom",
        label: "Domingo",
        kind: "descanso",
        focus: "Descanso",
        tasks: ["Descanso completo", "Alongamento leve de 10 minutos, se quiser"]
      }
    ],
    glossary: [...BASE_GLOSSARY, ...RUN_GLOSSARY],
    safety: BASE_SAFETY
  };

  // src/playbook/entries/plan-corrida.ts
  startPlaybook(PLAN_CORRIDA);
})();
