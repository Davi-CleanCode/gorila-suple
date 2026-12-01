/** Página do carrinho: quantidades, upsell do pré-treino e forma de pagamento. */
import { mountPage, PageComponent } from '../core/page';
import { PRODUCTS, type Product } from '../shared/catalog';
import { formatBRL, multiply, sum } from '../shared/money';
import { clampQuantity } from '../shared/quantity';
import { COLORS } from '../shared/theme';

interface CartItem extends Product {
  readonly quantity: number;
}

interface PaymentMethod {
  readonly label: string;
  readonly note: string;
}

interface State {
  paymentIndex: number;
  items: readonly CartItem[];
}

const UPSELL_PRODUCT = PRODUCTS.preTreino;

const PAYMENT_METHODS: readonly PaymentMethod[] = [
  { label: 'Pix', note: 'Aprovação na hora' },
  { label: 'Cartão de crédito', note: 'Em até [X]x' },
];

function toCartItem(product: Product): CartItem {
  return { ...product, quantity: 1 };
}

function countLabel(count: number): string {
  if (count === 0) return 'Seu carrinho está vazio.';
  return `${count} ${count === 1 ? 'item escolhido' : 'itens escolhidos'}`;
}

class CartPage extends PageComponent<State> {
  state: State = {
    paymentIndex: 0,
    items: [toCartItem(PRODUCTS.creatina), toCartItem(PRODUCTS.whey)],
  };

  private changeQuantity(id: string, delta: number): void {
    this.setState(({ items }) => ({
      items: items.map((item) => (item.id === id ? { ...item, quantity: clampQuantity(item.quantity + delta) } : item)),
    }));
  }

  private removeItem(id: string): void {
    this.setState(({ items }) => ({ items: items.filter((item) => item.id !== id) }));
  }

  private addUpsell(): void {
    this.setState(({ items }) =>
      items.some((item) => item.id === UPSELL_PRODUCT.id) ? {} : { items: [...items, toCartItem(UPSELL_PRODUCT)] },
    );
  }

  renderVals() {
    const { items, paymentIndex } = this.state;
    const subtotal = sum(items.map((item) => multiply(item.price, item.quantity)));
    const itemCount = items.reduce((total, item) => total + item.quantity, 0);

    return {
      countLabel: countLabel(itemCount),
      items: items.map((item) => ({
        brand: item.brand,
        name: item.name,
        qty: item.quantity,
        unit: formatBRL(item.price),
        total: formatBRL(multiply(item.price, item.quantity)),
        inc: () => this.changeQuantity(item.id, 1),
        dec: () => this.changeQuantity(item.id, -1),
        remove: () => this.removeItem(item.id),
      })),
      showUpsell: !items.some((item) => item.id === UPSELL_PRODUCT.id),
      addBar: () => this.addUpsell(),
      subtotal: formatBRL(subtotal),
      total: formatBRL(subtotal),
      payments: PAYMENT_METHODS.map((method, index) => {
        const active = paymentIndex === index;
        return {
          label: method.label,
          note: method.note,
          on: active,
          border: active ? COLORS.brandRed : COLORS.creamBorderSoft,
          bg: active ? COLORS.redTintStrong : COLORS.transparent,
          pick: () => this.setState({ paymentIndex: index }),
        };
      }),
    };
  }
}

mountPage(CartPage);
