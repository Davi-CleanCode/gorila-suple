/* Gerado a partir de src/ — não edite à mão. Rode `npm run compile`. */
"use strict";
(() => {
  // src/core/page.ts
  var HYDRATION_DELAY_MS = 1200;
  var APP_SELECTOR = "app";
  var TEMPLATE_SELECTOR = "tpl";
  function runtime() {
    if (!window.GorilaRuntime) {
      throw new Error("[Final Form] runtime.js precisa ser carregado antes do script da página.");
    }
    return window.GorilaRuntime;
  }
  var PageComponent = runtime().Component;
  function mountPage(ComponentType) {
    const root = document.getElementById(APP_SELECTOR);
    const instance = runtime().mount(root, document.getElementById(TEMPLATE_SELECTOR), ComponentType);
    window.setTimeout(() => root == null ? void 0 : root.classList.add("hydrated"), HYDRATION_DELAY_MS);
    return instance;
  }

  // src/shared/theme.ts
  var COLORS = {
    wine: "#42121A",
    cream: "#F1EADC",
    ink: "#1D1512",
    brandRed: "#D30310",
    transparent: "transparent",
    creamBorder: "rgba(241,234,220,.25)",
    creamBorderSoft: "rgba(241,234,220,.2)",
    redTint: "rgba(211,3,16,.12)",
    redTintStrong: "rgba(211,3,16,.15)"
  };
  function pillColors(active) {
    return active ? { bg: COLORS.wine, fg: COLORS.cream } : { bg: COLORS.transparent, fg: COLORS.ink };
  }

  // src/pages/acessorios.app.ts
  var FILTERS = ["Todos", "Pegada", "Estabilidade", "Hidratação"];
  var ACCESSORIES = [
    { category: "Hidratação", name: "Coqueteleira Final Form 700 ml", description: "Com a marca Final Form, tampa rosqueável e mola misturadora" },
    { category: "Estabilidade", name: "Cinto de musculação", description: "Mais firmeza no tronco em agachamento e levantamento terra" },
    { category: "Pegada", name: "Strap de pegada", description: "Para segurar a carga nas puxadas e no terra sem a pegada falhar antes" },
    { category: "Estabilidade", name: "Munhequeira", description: "Firmeza no punho em supino e desenvolvimento" },
    { category: "Estabilidade", name: "Joelheira de compressão", description: "Compressão e aquecimento para treinos de perna" },
    { category: "Hidratação", name: "Porta-cápsulas Final Form", description: "Organiza as cápsulas do dia na bolsa de treino" }
  ];
  function matchesFilter(item, filter) {
    return filter === "Todos" || item.category === filter;
  }
  var AccessoriesPage = class extends PageComponent {
    constructor() {
      super(...arguments);
      this.state = { filter: "Todos" };
    }
    renderVals() {
      const { filter } = this.state;
      return {
        filters: FILTERS.map((option) => {
          const active = filter === option;
          return { label: option, on: active, ...pillColors(active), pick: () => this.setState({ filter: option }) };
        }),
        items: ACCESSORIES.filter((item) => matchesFilter(item, filter)).map((item) => ({ cat: item.category, name: item.name, desc: item.description }))
      };
    }
  };
  mountPage(AccessoriesPage);
})();
