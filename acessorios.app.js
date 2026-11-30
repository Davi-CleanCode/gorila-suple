var DCLogic = GorilaRuntime.DCLogic;

class Component extends DCLogic {
  constructor(p) { super(p); this.state = { cat: 'Todos' }; }
  renderVals() {
    const all = [
      { cat: 'Hidratação', name: 'Coqueteleira Gorila 700 ml', desc: 'Com a marca Gorila, tampa rosqueável e mola misturadora' },
      { cat: 'Estabilidade', name: 'Cinto de musculação', desc: 'Mais firmeza no tronco em agachamento e levantamento terra' },
      { cat: 'Pegada', name: 'Strap de pegada', desc: 'Para segurar a carga nas puxadas e no terra sem a pegada falhar antes' },
      { cat: 'Estabilidade', name: 'Munhequeira', desc: 'Firmeza no punho em supino e desenvolvimento' },
      { cat: 'Estabilidade', name: 'Joelheira de compressão', desc: 'Compressão e aquecimento para treinos de perna' },
      { cat: 'Hidratação', name: 'Porta-cápsulas Gorila', desc: 'Organiza as cápsulas do dia na bolsa de treino' }
    ];
    const cats = ['Todos', 'Pegada', 'Estabilidade', 'Hidratação'];
    const s = this.state;
    return {
      filters: cats.map((c) => ({ label: c, on: s.cat === c, bg: s.cat === c ? '#42121A' : 'transparent', fg: s.cat === c ? '#F1EADC' : '#1D1512', pick: () => this.setState({ cat: c }) })),
      items: all.filter((i) => s.cat === 'Todos' || i.cat === s.cat)
    };
  }
}

GorilaRuntime.mount(document.getElementById('app'), document.getElementById('tpl'), Component);
setTimeout(function(){ document.getElementById('app').classList.add('hydrated'); }, 1200);
