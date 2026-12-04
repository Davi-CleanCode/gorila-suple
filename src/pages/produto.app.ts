/** Página de produto (Creatina): galeria, quantidade, "compre junto" e abas de informação. */
import { mountPage, PageComponent } from '../core/page';
import { CATALOG } from '../../api/_catalog.mjs';
import { PRODUCTS, type Product } from '../shared/catalog';
import { CATALOG_EVENT, isAvailable, loadLiveCatalog } from '../shared/live';
import { addToCart } from '../shared/cart';
import { cents, formatBRL, multiply, sum, type Cents } from '../shared/money';
import { clampQuantity } from '../shared/quantity';
import { COLORS, pillColors } from '../shared/theme';

interface Pairing {
  readonly product: Product;
  readonly reason: string;
}

interface InfoTab {
  readonly label: string;
  readonly title: string;
  readonly body: string;
}

interface State {
  quantity: number;
  thumbIndex: number;
  tabIndex: number;
  selectedPairings: Readonly<Record<string, boolean>>;
}

const MAIN_PRODUCT = PRODUCTS.creatina;

/** Preço atual (painel /admin) com o do código como reserva. */
const priceOf = (product: Product): Cents => cents(CATALOG[product.id]?.price ?? product.price);
const CHECK_MARK = '✓';
const THUMBNAIL_COUNT = 4;
const TRUST_BADGES = ['Original com nota fiscal', 'Lote e validade conferidos', 'Entrega rápida em SP'] as const;

const PAIRINGS: readonly Pairing[] = [
  { product: PRODUCTS.whey, reason: 'Proteína para a recuperação' },
  { product: PRODUCTS.preTreino, reason: 'Energia para treinos intensos' },
];

const INFO_TABS = [
  {
    label: 'Para que serve',
    title: 'Para que serve',
    body: 'A creatina auxilia no aumento do desempenho físico durante exercícios repetidos de curta duração e alta intensidade, como a musculação.\nÉ um dos suplementos mais estudados do mercado e funciona com uso diário e contínuo.',
  },
  {
    label: 'Como usar',
    title: 'Como usar',
    body: 'Siga a porção indicada no rótulo do fabricante, todos os dias, inclusive nos dias sem treino.\nPode ser misturada em água, suco ou junto com o whey.\nEm caso de dúvida sobre a sua rotina, procure um nutricionista.',
  },
  {
    label: 'Procedência',
    title: 'Procedência e cuidado',
    body: 'Produto original, comprado de distribuidor autorizado, com nota fiscal.\nConferimos lote e validade antes do envio e armazenamos longe de calor e umidade.\nLote: [LOTE] · Validade: [VALIDADE]',
  },
] as const satisfies readonly InfoTab[];

function pairingCard(name: string, reason: string, price: string, selected: boolean, toggle: () => void) {
  return {
    name,
    why: reason,
    priceLabel: price,
    on: selected,
    mark: selected ? CHECK_MARK : '',
    box: selected ? COLORS.brandRed : COLORS.transparent,
    border: selected ? COLORS.brandRed : COLORS.creamBorder,
    bg: selected ? COLORS.redTint : COLORS.transparent,
    toggle,
  };
}

class ProductPage extends PageComponent<State> {
  state: State = {
    quantity: 1,
    thumbIndex: 0,
    tabIndex: 0,
    selectedPairings: { [PRODUCTS.whey.id]: true, [PRODUCTS.preTreino.id]: false },
  };

  private isPaired(id: string): boolean {
    return this.state.selectedPairings[id] === true;
  }

  private togglePairing(id: string): void {
    this.setState(({ selectedPairings }) => ({
      selectedPairings: { ...selectedPairings, [id]: !selectedPairings[id] },
    }));
  }

  private changeQuantity(delta: number): void {
    this.setState(({ quantity }) => ({ quantity: clampQuantity(quantity + delta) }));
  }

  renderVals() {
    const { quantity, thumbIndex, tabIndex } = this.state;
    const pairedPrices = PAIRINGS.filter(({ product }) => this.isPaired(product.id)).map(({ product }) => priceOf(product));
    const comboTotal = sum([priceOf(MAIN_PRODUCT), ...pairedPrices]);

    return {
      qty: quantity,
      unitPrice: formatBRL(priceOf(MAIN_PRODUCT)),
      lineTotal: formatBRL(multiply(priceOf(MAIN_PRODUCT), quantity)),
      inc: () => this.changeQuantity(1),
      dec: () => this.changeQuantity(-1),
      thumbs: Array.from({ length: THUMBNAIL_COUNT }, (_unused, index) => ({
        n: index + 1,
        label: `Ver foto ${index + 1}`,
        border: thumbIndex === index ? COLORS.brandRed : COLORS.transparent,
        pick: () => this.setState({ thumbIndex: index }),
      })),
      trust: TRUST_BADGES,
      pairs: [
        pairingCard(MAIN_PRODUCT.name, 'Este produto', formatBRL(priceOf(MAIN_PRODUCT)), true, () => undefined),
        ...PAIRINGS.map(({ product, reason }) =>
          pairingCard(product.name, isAvailable(product.id) ? reason : 'Esgotado', formatBRL(priceOf(product)), this.isPaired(product.id) && isAvailable(product.id), () =>
            this.togglePairing(product.id),
          ),
        ),
      ],
      comboTotal: formatBRL(comboTotal),
      add: () => {
        if (!isAvailable(MAIN_PRODUCT.id)) return;
        addToCart(MAIN_PRODUCT.id, quantity);
      },
      addCombo: () => {
        addToCart(MAIN_PRODUCT.id, 1);
        PAIRINGS.filter(({ product }) => this.isPaired(product.id)).forEach(({ product }) => addToCart(product.id, 1));
      },
      tabs: INFO_TABS.map((tab, index) => {
        const active = tabIndex === index;
        return { label: tab.label, on: active, ...pillColors(active), pick: () => this.setState({ tabIndex: index }) };
      }),
      panel: INFO_TABS[tabIndex] ?? INFO_TABS[0],
    };
  }
}

const page = mountPage(ProductPage);
window.addEventListener(CATALOG_EVENT, () => page.setState({}));
void loadLiveCatalog();
