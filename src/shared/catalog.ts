/** Catálogo de produtos usado pelas páginas dinâmicas. Preços em centavos. */
import { cents, type Cents } from './money';

export interface Product {
  readonly id: string;
  readonly brand: string;
  readonly name: string;
  readonly price: Cents;
}

export const PRODUCTS = {
  creatina: { id: 'cre', brand: 'Integralmédica', name: 'Creatina Hardcore 300g', price: cents(6000) },
  whey: { id: 'whey', brand: 'Synthesize', name: 'Whey 100% Concentrado 907g', price: cents(12990) },
  preTreino: { id: 'pre', brand: 'Darkness', name: 'Pré-treino Évora XT 300g', price: cents(9990) },
} as const satisfies Record<string, Product>;
