/** Catálogo de produtos usado pelas páginas dinâmicas. Preços em centavos. */
import { cents, type Cents } from './money';

export interface Product {
  readonly id: string;
  readonly brand: string;
  readonly name: string;
  readonly price: Cents;
}

export const PRODUCTS = {
  creatina: { id: 'cre', brand: 'Integralmédica', name: 'Creatina Hardcore 300g', price: cents(5990) },
  whey: { id: 'whey', brand: 'Integralmédica', name: 'Whey 100% Pure 900g', price: cents(14990) },
  preTreino: { id: 'pre', brand: 'Darkness', name: 'Pré-treino Évora PW 300g', price: cents(11990) },
} as const satisfies Record<string, Product>;
