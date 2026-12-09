# Final Form

Site MVP da Final Form: curadoria de suplementos em São Paulo.

Site estático em HTML + CSS, com a lógica em **TypeScript**. Páginas: `index`, `produto`, `carrinho`, `treinos`, `termos`, `privacidade`.

## Estrutura

```
src/
  core/      runtime de templates, saneamento (segurança) e montagem das páginas
  shared/    catálogo, dinheiro em centavos, quantidade e cores da marca
  site/      comportamentos comuns: animação de rolagem, menu mobile, carrossel, cookies (LGPD)
  pages/     lógica de cada página dinâmica (produto, carrinho)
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

## Checkout (Mercado Pago)

- O carrinho fica no navegador (`src/shared/cart.ts`) e guarda só ids e quantidades.
- Preços, kits e frete vivem num único arquivo: `api/_catalog.mjs`. Ele é usado pelo site e pelo servidor.
  Para mudar preço, frete por região ou o valor do frete grátis, edite só esse arquivo.
- `api/checkout.mjs` (função da Vercel) recalcula tudo com os preços do servidor e cria o pagamento
  no Mercado Pago (Checkout Pro). O cliente escolhe Pix ou cartão na página do Mercado Pago.
- Depois do pagamento, o cliente volta para `/pedido?status=aprovado|pendente|recusado`.

Para ativar, em Vercel → Settings → Environment Variables:

| Variável | Valor |
|---|---|
| `MP_ACCESS_TOKEN` | Access Token do Mercado Pago (`TEST-...` para testar, `APP_USR-...` para vender) |
| `SITE_URL` | `https://gorila-suple.vercel.app` (ou o domínio próprio) |
| `ORIGEM_CEP` | CEP de onde o motoboy sai (ativa o frete por distância) |
| `ORIGEM_COORDS` | opcional: `lat,lng` do ponto de saída, para CEPs sem coordenadas na BrasilAPI |

Sem `MP_ACCESS_TOKEN` e `SITE_URL`, o checkout mostra a mensagem para falar com o atendimento.

Frete: `api/_shipping.mjs` consulta o CEP na BrasilAPI (gratuita; sem coordenadas, busca a rua no OpenStreetMap),
mede a distância até o ponto de saída e cobra taxa base + valor por km (`MOTOBOY_RATE`, sem teto).
Área atendida: `DELIVERY_CITIES` (capital + Alto Tietê). Sem coordenadas, usa a tabela por faixa de CEP de `api/_catalog.mjs`.
O formulário preenche rua e bairro pelo CEP.
Os pedidos pagos aparecem no painel do Mercado Pago, com o endereço de entrega e o WhatsApp no campo de informações adicionais.

## Painel interno (/admin)

Pedidos, nota fiscal, estoque, embalagens, caixa e contas a pagar/receber. Dados no Supabase (projeto `final-form`).

- Acesso: só os e-mails da tabela `admins` (hoje finalform.suple@gmail.com e daviviana2732@gmail.com). Para incluir alguém:
  `insert into admins (email) values ('nome@exemplo.com');`
- Primeiro acesso: em /admin, "Primeiro acesso? Criar senha", confirmar pelo e-mail do Supabase e entrar.
- Vendas do site: o botão "Buscar no Mercado Pago" (e a abertura do painel) chama `api/admin-sync.mjs`, que lê os pagamentos
  dos últimos 60 dias e grava pela função `sync_payment`: cria o pedido, baixa o estoque (kits baixam os componentes)
  e lança a conta a receber com a data de liberação do Mercado Pago.
- Regras de negócio ficam no banco (funções `set_order_status`, `create_manual_order`, `settle_bill`, gatilhos de estoque).

### Painel → site
- Nome, preço e situação (à venda, esgotado, escondido) mudam no painel e chegam ao site em até 1 minuto,
  por `/api/catalog` (função pública `public_catalog` do banco, só campos públicos, cache de 30 s na borda).
- O checkout também lê o painel: cobra o preço atual e recusa item esgotado (409).
- "Esgotar sozinho quando zerar" é opcional por produto; kits esgotam quando um componente esgota.

### Segurança das rotas
- Fontes (`src`, `scripts`, `package.json`, README) ficam fora do deploy (`.vercelignore`); `api/_*.mjs` não viram rota.
- `/api/checkout` e `/api/admin-sync` só aceitam pedidos do próprio site (Origin) e têm limite por IP.
- `/api/admin-sync` exige login de admin; o banco confere de novo (RLS e funções com `require_admin`).
- Cadastro no Supabase só é aceito para e-mails da tabela `admins` (gatilho em `auth.users`).
- `/api/mp-webhook` nunca confia no corpo (busca o pagamento no Mercado Pago) e confere a assinatura
  `x-signature` se `MP_WEBHOOK_SECRET` estiver configurado.
- Produto novo: painel → Estoque → "Novo produto" (nome, marca, categoria, frase, preço e foto). A foto vai para o
  armazenamento `produtos` do Supabase (envio só por admin) e o card aparece na Home, igual aos outros, em até 1 minuto.
  O carrinho e o checkout aceitam o produto novo; kits continuam sendo montados no código.

## Minha conta (/conta)
- Login do cliente com Google (Supabase Auth). E-mail e senha continuam só para admins (gatilho em `auth.users`).
- Tabela `customers` (dados de entrega, cada um vê só o seu) e `orders.customer_id`; o cliente vê os pedidos da conta
  ou do mesmo e-mail. O carrinho preenche os campos com a conta e salva os dados ao pagar.
- Configuração no Supabase: Authentication → Providers → Google (Client ID e segredo do Google Cloud) e
  Authentication → URL Configuration (Site URL e Redirect URLs com /conta e /carrinho).
