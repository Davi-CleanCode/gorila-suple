var DCLogic = GorilaRuntime.DCLogic;

class Component extends DCLogic {
  constructor(p) { super(p); this.state = { pay: 0, items: [
    { id: 'cre', brand: 'Integralmédica', name: 'Creatina Hardcore 300g', price: 59.9, qty: 1 },
    { id: 'whey', brand: 'Integralmédica', name: 'Whey 100% Pure 900g', price: 149.9, qty: 1 }
  ] }; }
  setQty(id, d) { this.setState({ items: this.state.items.map((i) => i.id === id ? Object.assign({}, i, { qty: Math.max(1, i.qty + d) }) : i) }); }
  renderVals() {
    const s = this.state;
    const brl = (v) => 'R$ ' + v.toFixed(2).replace('.', ',');
    const sub = s.items.reduce((a, i) => a + i.price * i.qty, 0);
    const n = s.items.reduce((a, i) => a + i.qty, 0);
    const pays = [{ label: 'Pix', note: 'Aprovação na hora' }, { label: 'Cartão de crédito', note: 'Em até [X]x' }];
    return {
      countLabel: n === 0 ? 'Seu carrinho está vazio.' : n + (n === 1 ? ' item escolhido' : ' itens escolhidos'),
      items: s.items.map((i) => ({ brand: i.brand, name: i.name, qty: i.qty, unit: brl(i.price), total: brl(i.price * i.qty),
        inc: () => this.setQty(i.id, 1), dec: () => this.setQty(i.id, -1),
        remove: () => this.setState({ items: s.items.filter((x) => x.id !== i.id) }) })),
      showUpsell: !s.items.some((i) => i.id === 'bar'),
      addBar: () => this.setState({ items: s.items.concat([{ id: 'bar', brand: 'Integralmédica', name: 'Protein Crisp Bar 45g', price: 11.9, qty: 1 }]) }),
      subtotal: brl(sub),
      total: brl(sub),
      payments: pays.map((p, i) => ({ label: p.label, note: p.note, on: s.pay === i, border: s.pay === i ? '#D30310' : 'rgba(241,234,220,.2)', bg: s.pay === i ? 'rgba(211,3,16,.15)' : 'transparent', pick: () => this.setState({ pay: i }) }))
    };
  }
}

GorilaRuntime.mount(document.getElementById('app'), document.getElementById('tpl'), Component);
setTimeout(function(){ document.getElementById('app').classList.add('hydrated'); }, 1200);
