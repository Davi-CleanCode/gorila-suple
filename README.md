# Gorila Suple

Site MVP da Gorila Suple: curadoria de suplementos em São Paulo.

Site estático em HTML + CSS, com a lógica em **TypeScript**. Páginas: `index`, `produto`, `carrinho`, `acessorios`, `vestuario`, `treinos`, `termos`, `privacidade`.

## Estrutura

```
src/
  core/      runtime de templates, saneamento (segurança) e montagem das páginas
  shared/    catálogo, dinheiro em centavos, quantidade e cores da marca
  site/      comportamentos comuns: animação de rolagem, menu mobile, carrossel, cookies (LGPD)
  pages/     lógica de cada página dinâmica (produto, carrinho, acessórios)
scripts/build.mjs   compila src/ para os .js da raiz
```

Os arquivos `runtime.js`, `site.js` e `*.app.js` da raiz são **gerados**: não edite à mão.

## Desenvolvimento

```bash
npm install
npm run check      # checa os tipos e recompila os .js
```

Depois de mudar algo em `src/`, rode `npm run check` e faça commit dos `.js` gerados junto.

## Deploy

Vercel, sem etapa de build: os `.js` compilados já vão no repositório.
O `.vercelignore` impede que `src/`, `scripts/` e configs de desenvolvimento sejam publicados.

## Segurança

- Headers em `vercel.json`: CSP restritiva (sem script inline, Trusted Types), HSTS, anti-clickjacking, CORP/COOP e Permissions-Policy.
- O runtime de templates nunca escreve HTML: o texto vira nó de texto, handlers `on*` inline são descartados,
  URLs `javascript:` são bloqueadas, valores dentro de `style` são saneados e caminhos como `__proto__` são bloqueados.
- O consentimento de cookies salvo é validado ao ler; valores adulterados são descartados.
- Scripts de rastreamento (ex.: Meta Pixel) só podem carregar com `window.gorilaConsent.analytics === true`.

## Playbooks de treino (produto digital)

Playbooks interativos (sem PDF) ficam em pastas de acesso com nome difícil de adivinhar, com `noindex`:

- Musculação 40+: `acesso-40-r8k3vz/` (conteúdo em `src/playbook/plans/plan-40.ts`)

Para criar outro plano: adicione um arquivo em `src/playbook/plans/`, registre em `src/playbook/app.ts`,
crie a pasta de acesso com `index.html` + `playbook.css` e a entrada no `scripts/build.mjs`.
O link da pasta é entregue ao cliente depois da compra (checkout).
