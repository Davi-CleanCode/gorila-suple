// Compila src/ (TypeScript) para os .js da raiz que as páginas HTML já carregam,
// e gera cada playbook (JS + CSS) dentro da sua pasta de acesso.
import { copyFile } from 'node:fs/promises';
import { build } from 'esbuild';

/** Pasta de acesso de cada playbook → arquivo de entrada. Os nomes das pastas não devem ser divulgados. */
const PLAYBOOKS = {
  'acesso-40-r8k3vz': 'src/playbook/entries/plan-40.ts',
  'acesso-musc-fc704bee': 'src/playbook/entries/plan-musculacao.ts',
  'acesso-hyrox-4f99a2ee': 'src/playbook/entries/plan-hyrox.ts',
  'acesso-corrida-38a05e98': 'src/playbook/entries/plan-corrida.ts',
};

const ENTRIES = {
  'runtime': 'src/core/runtime.global.ts',
  'site': 'src/site/main.ts',
  'carrinho.app': 'src/pages/carrinho.app.ts',
  'produto.app': 'src/pages/produto.app.ts',
  'pedido.app': 'src/pages/pedido.app.ts',
  'admin.app': 'src/admin/app.ts',
  'conta.app': 'src/pages/conta.app.ts',
  ...Object.fromEntries(Object.entries(PLAYBOOKS).map(([dir, entry]) => [`${dir}/playbook`, entry])),
};

await build({
  entryPoints: ENTRIES,
  outdir: '.',
  bundle: true,
  format: 'iife',
  target: ['es2019'],
  charset: 'utf8',
  legalComments: 'none',
  banner: { js: '/* Gerado a partir de src/ — não edite à mão. Rode `npm run compile`. */' },
  logLevel: 'info',
});

await Promise.all(Object.keys(PLAYBOOKS).map((dir) => copyFile('src/playbook/playbook.css', `${dir}/playbook.css`)));
