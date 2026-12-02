/** Página de acessórios: lista com filtro por categoria. */
import { mountPage, PageComponent } from '../core/page';
import { pillColors } from '../shared/theme';

type Category = 'Pegada' | 'Estabilidade' | 'Hidratação';
type CategoryFilter = 'Todos' | Category;

interface Accessory {
  readonly category: Category;
  readonly name: string;
  readonly description: string;
}

interface State {
  filter: CategoryFilter;
}

const FILTERS: readonly CategoryFilter[] = ['Todos', 'Pegada', 'Estabilidade', 'Hidratação'];

const ACCESSORIES: readonly Accessory[] = [
  { category: 'Hidratação', name: 'Coqueteleira Final Form 700 ml', description: 'Com a marca Final Form, tampa rosqueável e mola misturadora' },
  { category: 'Estabilidade', name: 'Cinto de musculação', description: 'Mais firmeza no tronco em agachamento e levantamento terra' },
  { category: 'Pegada', name: 'Strap de pegada', description: 'Para segurar a carga nas puxadas e no terra sem a pegada falhar antes' },
  { category: 'Estabilidade', name: 'Munhequeira', description: 'Firmeza no punho em supino e desenvolvimento' },
  { category: 'Estabilidade', name: 'Joelheira de compressão', description: 'Compressão e aquecimento para treinos de perna' },
  { category: 'Hidratação', name: 'Porta-cápsulas Final Form', description: 'Organiza as cápsulas do dia na bolsa de treino' },
];

function matchesFilter(item: Accessory, filter: CategoryFilter): boolean {
  return filter === 'Todos' || item.category === filter;
}

class AccessoriesPage extends PageComponent<State> {
  state: State = { filter: 'Todos' };

  renderVals() {
    const { filter } = this.state;
    return {
      filters: FILTERS.map((option) => {
        const active = filter === option;
        return { label: option, on: active, ...pillColors(active), pick: () => this.setState({ filter: option }) };
      }),
      items: ACCESSORIES
        .filter((item) => matchesFilter(item, filter))
        .map((item) => ({ cat: item.category, name: item.name, desc: item.description })),
    };
  }
}

mountPage(AccessoriesPage);
