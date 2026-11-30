var DCLogic = GorilaRuntime.DCLogic;

class Component extends DCLogic {
  constructor(p) { super(p); this.state = { qty: 1, thumb: 0, tab: 0, pairs: { whey: true, pre: false } }; }
  renderVals() {
    const s = this.state;
    const brl = (v) => 'R$ ' + v.toFixed(2).replace('.', ',');
    const base = 59.9;
    const pairsData = [
      { id: 'whey', name: 'Whey 100% Pure 900g', why: 'Proteína para a recuperação', price: 149.9 },
      { id: 'pre', name: 'Pré-treino Évora PW 300g', why: 'Energia para treinos intensos', price: 119.9 }
    ];
    let combo = base;
    const pairs = [{ name: 'Creatina Hardcore 300g', why: 'Este produto', priceLabel: brl(base), on: true, mark: '✓', box: '#D30310', border: '#D30310', bg: 'rgba(211,3,16,.12)', toggle: () => {} }].concat(pairsData.map((p) => {
      const on = !!s.pairs[p.id];
      if (on) combo += p.price;
      return { name: p.name, why: p.why, priceLabel: brl(p.price), on: on, mark: on ? '✓' : '', box: on ? '#D30310' : 'transparent', border: on ? '#D30310' : 'rgba(241,234,220,.25)', bg: on ? 'rgba(211,3,16,.12)' : 'transparent', toggle: () => this.setState({ pairs: Object.assign({}, s.pairs, { [p.id]: !on }) }) };
    }));
    const tabsData = [
      { label: 'Para que serve', title: 'Para que serve', body: 'A creatina auxilia no aumento do desempenho físico durante exercícios repetidos de curta duração e alta intensidade, como a musculação.\nÉ um dos suplementos mais estudados do mercado e funciona com uso diário e contínuo.' },
      { label: 'Como usar', title: 'Como usar', body: 'Siga a porção indicada no rótulo do fabricante, todos os dias, inclusive nos dias sem treino.\nPode ser misturada em água, suco ou junto com o whey.\nEm caso de dúvida sobre a sua rotina, procure um nutricionista.' },
      { label: 'Procedência', title: 'Procedência e cuidado', body: 'Produto original, comprado de distribuidor autorizado, com nota fiscal.\nConferimos lote e validade antes do envio e armazenamos longe de calor e umidade.\nLote: [LOTE] · Validade: [VALIDADE]' }
    ];
    return {
      qty: s.qty,
      lineTotal: brl(base * s.qty),
      inc: () => this.setState({ qty: Math.min(s.qty + 1, 20) }),
      dec: () => this.setState({ qty: Math.max(s.qty - 1, 1) }),
      thumbs: [1, 2, 3, 4].map((n, i) => ({ n: n, label: 'Ver foto ' + n, border: s.thumb === i ? '#D30310' : 'transparent', pick: () => this.setState({ thumb: i }) })),
      trust: ['Original com nota fiscal', 'Lote e validade conferidos', 'Entrega rápida em SP'],
      pairs: pairs,
      comboTotal: brl(combo),
      tabs: tabsData.map((t, i) => ({ label: t.label, on: s.tab === i, bg: s.tab === i ? '#42121A' : 'transparent', fg: s.tab === i ? '#F1EADC' : '#1D1512', pick: () => this.setState({ tab: i }) })),
      panel: tabsData[s.tab]
    };
  }
}

GorilaRuntime.mount(document.getElementById('app'), document.getElementById('tpl'), Component);
setTimeout(function(){ document.getElementById('app').classList.add('hydrated'); }, 1200);
