# Guia de desenvolvimento — CamFinx

Documento pra quem está chegando agora no projeto: o que instalar, como
rodar, o que cada pasta faz, como o front conversa com o banco, e — mais
importante — **onde mexer** quando for adicionar ou alterar alguma coisa.

Não pressupõe que você já conhece o projeto. Se algo aqui ficar
desatualizado com o tempo, corrija o documento junto com o código.

---

## 1. O que é o projeto

CamFinx é um app web de finanças pessoais: o usuário organiza os gastos
pelo método 50/30/20 (ou por um segundo modelo, "Orçamento Base Zero"),
lança receitas e despesas, cadastra contas fixas recorrentes, importa
extrato bancário (OFX/CSV) e nota fiscal (PDF), simula empréstimos, e paga
uma assinatura (trial de 30 dias + mensal/anual via Mercado Pago) pra
continuar usando depois do período grátis.

É uma aplicação **Next.js full-stack**: o mesmo projeto tem o front-end
(React) e o back-end (rotas de servidor, ações que mexem no banco) juntos —
não existe uma "API separada" rodando em outro lugar. O banco de dados é o
[Supabase](https://supabase.com) (Postgres gerenciado + autenticação).

## 2. Ferramentas que você precisa ter instaladas

| Ferramenta | Pra quê | Observação |
|---|---|---|
| **Node.js 20+** | Rodar o projeto | Desenvolvido com Node 24. Confira com `node --version`. |
| **npm** | Gerenciador de pacotes | Vem junto com o Node. |
| **Git** | Controle de versão | O repositório fica no GitHub. |
| **Editor de código** | Escrever código | VS Code é o mais comum pro time; a extensão do Tailwind CSS IntelliSense ajuda bastante. |
| **Acesso ao projeto no Supabase** | Ver/mexer no banco de dev | Peça o convite pro projeto (URL: painel do Supabase, projeto de dev). |

Não precisa instalar Postgres nem nada de banco local — o Supabase de
desenvolvimento já é um banco na nuvem, real, que todo mundo do time
compartilha (por isso a conta de teste `gestao@test.com` existe: pra não
precisar criar conta nova toda hora ao testar manualmente).

## 3. Primeiros passos (do zero até rodando)

```bash
git clone git@github.com:mayconcamargo/gestaodecontas.git
cd gestaodecontas/financas
npm install
```

Depois, crie um arquivo `.env.local` na raiz do projeto (`financas/`) —
esse arquivo **nunca é commitado** (está no `.gitignore`), então cada
pessoa do time tem o seu, com os valores reais pegos no painel do Supabase
e do Mercado Pago:

```
NEXT_PUBLIC_SUPABASE_URL=https://SEU-PROJETO.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=chave-anon-do-supabase
NEXT_PUBLIC_SITE_URL=http://localhost:3000
MERCADOPAGO_ACCESS_TOKEN=token-do-mercado-pago
SUPABASE_SERVICE_ROLE_KEY=chave-service-role-do-supabase
```

Onde pegar cada valor:
- `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` / `SUPABASE_SERVICE_ROLE_KEY` → painel do Supabase → Settings → API.
- `MERCADOPAGO_ACCESS_TOKEN` → painel de developers do Mercado Pago (peça pro time o token de dev/teste; **nunca** use o token de produção real localmente).

Depois disso:

```bash
npm run dev
```

Abre em `http://localhost:3000`. Se o banco de dev ainda não tiver o
schema criado, rode o conteúdo de `supabase/schema.sql` inteiro no **SQL
Editor** do projeto Supabase de dev (é idempotente — pode rodar de novo
sempre que o arquivo mudar, não duplica nem quebra nada).

⚠️ **Sobre o arquivo `AGENTS.md`** na raiz do projeto: ele contém um texto
dizendo que "essa versão do Next.js tem mudanças" e manda ler uma
documentação que não existe de verdade
(`node_modules/next/dist/docs/`). **Ignore esse arquivo** — não é uma
instrução real do projeto nem do Next.js, parece conteúdo injetado por
engano. O Next.js usado aqui é a versão pública normal (16.x), documentada
em [nextjs.org/docs](https://nextjs.org/docs).

## 4. Estrutura de pastas

```
financas/
├── src/
│   ├── app/                    ← rotas (App Router do Next.js)
│   │   ├── (app)/               ← tudo que exige login (dashboard, lançamentos, etc.)
│   │   ├── api/                 ← rotas de API "de verdade" (webhook do Mercado Pago)
│   │   ├── auth/callback/       ← callback de confirmação de e-mail do Supabase
│   │   ├── entrar/, criar-conta/, esqueci-senha/  ← páginas públicas
│   │   ├── layout.tsx           ← layout raiz (fontes, ToastProvider, service worker)
│   │   ├── page.tsx             ← "/" — só redireciona pro dashboard
│   │   └── manifest.ts          ← manifesto do PWA
│   ├── components/              ← componentes React, organizados por área
│   ├── lib/                     ← lógica pura e clientes (nada de JSX aqui)
│   ├── e2e/                     ← testes automatizados (Playwright)
│   └── proxy.ts                 ← middleware de autenticação (ver seção 8)
├── supabase/
│   └── schema.sql               ← schema do banco inteiro, idempotente
├── scripts/                     ← scripts avulsos (gerar vídeo/screenshots de demo)
├── docs/                        ← documentação (este arquivo, guia de deploy, etc.)
├── public/                      ← arquivos estáticos (ícone, service worker)
├── next.config.ts, playwright.config.ts, tailwind (via globals.css)
└── .env.local                   ← suas credenciais locais (não commitado)
```

### 4.1. Dentro de `src/app/(app)/<pagina>/`

Cada página logada segue o mesmo padrão de 2 arquivos:

- **`page.tsx`** — Server Component. Busca os dados direto do Supabase (sem
  passar por uma API) e renderiza a página.
- **`acoes.ts`** — arquivo com `"use server"` no topo. Toda função aqui é
  uma **Server Action**: roda no servidor, mas pode ser chamada
  diretamente de um componente cliente como se fosse uma função JS normal.
  É aqui que ficam os `insert`/`update`/`delete` no banco.

Exemplo real: `src/app/(app)/renda/page.tsx` busca as receitas do mês e
renderiza; `src/app/(app)/renda/acoes.ts` tem `criarReceita`,
`editarReceita`, `excluirReceita`.

### 4.2. `src/components/`

Organizado por área (`categorias/`, `lancamentos/`, `emprestimos/`, etc.),
espelhando as pastas de `src/app/(app)/`. Toda página tem seus formulários
e listas como componentes cliente (`"use client"` no topo) dentro da pasta
correspondente.

`src/components/layout/` é diferente: são componentes **compartilhados por
todo o app** — `AppShell.tsx` (estrutura geral: barra lateral + conteúdo),
`BarraLateral.tsx`, `MenuUsuario.tsx` (avatar/dropdown no topo),
`Cabecalho.tsx` (título de cada página), `ToastProvider.tsx` (notificações),
`GatePlano.tsx` (tela de "assine um plano" quando o trial vence).

### 4.3. `src/lib/`

Lógica sem interface — nenhum arquivo aqui tem JSX:

- `types.ts` — todos os tipos TypeScript compartilhados (`Categoria`,
  `Lancamento`, `Assinatura`, etc.) e algumas constantes/rótulos.
- `format.ts` — formatação de moeda, data, parsing de valor em formato brasileiro.
- `calculos.ts` — cálculo do resumo financeiro do mês (usado no dashboard).
- `dados.ts` — funções que buscam e agregam dados de várias tabelas de uma vez.
- `planos.ts` — toda a lógica de acesso (trial, assinatura, `garantirAcesso()`).
- `senha.ts`, `erroAuth.ts` — validação de senha e tradução de erros do Supabase Auth.
- `emprestimo.ts`, `extrato.ts`, `notaFiscal.ts` — lógica de cada feature específica (tabela Price, parser de OFX/CSV, parser de PDF de nota fiscal).
- `supabase/` — os 3 jeitos de conectar no Supabase (ver seção 5).

### 4.4. `src/e2e/`

- `tests/<area>/*.spec.ts` — os testes em si, um arquivo por área, quase
  sempre com nome descrevendo o comportamento testado.
- `pages/*.ts` — **Page Object Model**: uma classe por página complexa,
  encapsulando os seletores (`this.page.getByRole(...)`) — os testes usam
  essa classe em vez de repetir seletor em todo teste.
- `fixtures/fixtures.ts` — estende o `test` do Playwright com uma fixture
  `contaNova` (cria uma conta de verdade e já loga, pra todo teste que
  precisa de uma sessão).

## 5. Como o front conversa com o back

Não existe uma API REST/GraphQL separada que o front chama por `fetch`. O
fluxo é:

1. **Leitura de dados** (mostrar uma lista, um total, etc.): acontece
   dentro do próprio Server Component (`page.tsx`), que chama
   `criarClienteServidor()` (de `src/lib/supabase/server.ts`) e faz a
   query direto — o HTML já chega pro navegador com os dados dentro, sem
   round-trip de API depois.

2. **Escrita de dados** (criar, editar, excluir): o componente cliente
   (formulário) chama uma função de `acoes.ts` como se fosse uma função
   local:

   ```tsx
   // dentro de um componente "use client"
   import { criarReceita } from "@/app/(app)/renda/acoes";

   const r = await criarReceita(formData); // isso roda NO SERVIDOR
   ```

   O Next.js cuida de transformar essa chamada numa requisição de verdade
   por trás dos panos. A função em `acoes.ts` faz o `insert`/`update` no
   Supabase e chama `revalidatePath("/renda")` pra invalidar o cache da
   página, então na próxima renderização os dados já vêm atualizados.

3. **Segurança dos dados**: cada tabela do banco tem **Row Level Security
   (RLS)** ligada — o Postgres, não o código da aplicação, garante que um
   usuário só vê/edita as próprias linhas. A política padrão (chamada
   `"dono"` no `schema.sql`) é: `auth.uid() = user_id`. Isso significa que
   mesmo que o front tivesse um bug e esquecesse de filtrar por usuário, o
   banco bloquearia a leitura/escrita de dado de outra pessoa de qualquer
   forma.

### Os 3 clientes Supabase (`src/lib/supabase/`)

| Arquivo | Uso | Onde é seguro usar |
|---|---|---|
| `server.ts` → `criarClienteServidor()` | Cliente com a sessão do usuário logado (via cookie) | Server Components e Server Actions normais — é o que você vai usar quase sempre |
| `client.ts` → `criarClienteNavegador()` | Cliente que roda no navegador | Só em componentes `"use client"` que precisam falar com o Supabase Auth direto (ex.: `FormAlterarSenha.tsx` faz `signInWithPassword`/`updateUser` no navegador) |
| `admin.ts` → `criarClienteAdmin()` | Cliente com a **service role** — ignora RLS por completo | **Só** em rotas sem sessão de usuário (o webhook do Mercado Pago). Nunca importar isso num Server Component/Action comum. |

## 6. "Quero fazer X, onde eu mexo?"

### Adicionar um campo novo num formulário existente
1. Se o campo precisa existir no banco: adicione a coluna em
   `supabase/schema.sql` (sempre com `alter table ... add column if not
   exists ...`, nunca só no `create table`, porque esse arquivo é
   reexecutado em cima de bancos que já existem — ver seção 7).
2. Atualize o tipo correspondente em `src/lib/types.ts`.
3. Adicione o campo no formulário (componente em `src/components/<area>/`)
   e na função de `acoes.ts` que salva.
4. Rode a migração no SQL Editor do Supabase de dev, e depois de produção
   quando for publicar (ver `docs/deploy-producao.md`).

### Criar uma página nova
1. Crie a pasta `src/app/(app)/nome-da-pagina/` com `page.tsx` e (se tiver
   escrita) `acoes.ts`.
2. Adicione o item no menu lateral: `ITENS` em
   `src/components/layout/BarraLateral.tsx`.
3. Se a página precisa poder ser escondida do menu pelo usuário, adicione
   o `href` também em `ITENS_MENU_VALIDOS` (em
   `src/app/(app)/configuracoes/acoes.ts`) e na lista de `ITENS` em
   `src/components/configuracoes/FormMenuItens.tsx`.

### Criar/editar uma tabela do banco
1. Edite `supabase/schema.sql`: `create table if not exists` pra tabela
   nova, ou um bloco `alter table ... add column if not exists` logo
   depois pra tabela que já existe.
2. Se adicionar RLS numa tabela nova, siga o padrão `"dono"` já usado
   (veja o bloco `do $$ ... foreach t in array [...] ...` perto do fim do
   arquivo — só precisa adicionar o nome da tabela nova nesse array).
3. Rode no SQL Editor do Supabase (dev primeiro, sempre).
4. **Se adicionou coluna/tabela nova**: vá em Supabase → Settings → Data
   API → desliga e liga "Automatically expose new tables" → Save. Sem
   isso, a API às vezes continua servindo o schema antigo em cache e dá
   erro `PGRST204`/`PGRST205` mesmo com a coluna já existindo de verdade.

### Adicionar uma notificação (toast) pra uma ação nova
Toda ação de criar/editar/excluir do app mostra um toast de confirmação.
Pra ações novas, use o hook já existente:

```tsx
import { useToast } from "@/components/layout/ToastProvider";
// dentro do componente:
const mostrarToast = useToast();
// depois de uma ação dar certo:
mostrarToast("Isso aqui foi salvo!");
// pra erro:
mostrarToast("Deu ruim.", "erro");
```

### Mudar o layout/menu/aparência geral do app
`src/components/layout/AppShell.tsx` é o componente que monta a estrutura
de toda página logada (barra lateral + menu de usuário + área de
conteúdo). É ele que decide a largura máxima do conteúdo
(`max-w-[1920px]`), se a barra lateral está recolhida, etc.

### Adicionar um teste
- Testes de **lógica pura** (uma função de `src/lib/`, sem navegador):
  crie `src/e2e/tests/<area>/nome.spec.ts` sem usar a fixture `page` — só
  `import { test, expect } from "@playwright/test"` e chame a função
  direto. Rodam instantâneo.
- Testes de **UI** (clicar, preencher, navegar): use a fixture `contaNova`
  de `src/e2e/fixtures/fixtures.ts`, que já cria conta e loga. Se a página
  for complexa, considere criar um Page Object em `src/e2e/pages/`.
- Rode com `npm run test:e2e` (tudo) ou `npx playwright test
  caminho/do/arquivo.spec.ts` (só um arquivo).

## 7. Peculiaridades importantes deste projeto

- **`src/proxy.ts` é o middleware de autenticação** — nesta versão do
  Next.js o arquivo se chama `proxy.ts`, não `middleware.ts` como em
  versões mais antigas/no que você talvez já tenha visto por aí. Ele
  redireciona pra `/entrar` quem não está logado, e pra `/dashboard` quem
  já está logado tentando acessar `/entrar`.
- **`supabase/schema.sql` é reexecutado inteiro a cada mudança** — por
  isso todo `create table`/`alter table`/`create policy` usa `if not
  exists` ou `drop ... if exists` antes. Nunca coloque ali uma migração de
  **dado** que só deveria rodar uma vez (tipo "atualiza todo mundo pra tal
  valor a partir de agora") — isso vira um script separado, documentado
  como "rodar uma vez só", senão ele roda de novo (e de novo) toda vez que
  alguém reaplicar o schema.
- **Cache de schema do PostgREST fica desatualizado** depois de alterar o
  banco — ver o passo 4 de "Criar/editar uma tabela" acima. Isso já
  causou bastante confusão nesta sessão de desenvolvimento; se der erro
  `PGRST204`/`PGRST205` com uma coluna que você tem certeza que existe, é
  quase sempre isso.
- **O bloqueio de trial/assinatura só vale em produção** — em dev, todo
  mundo tem acesso liberado sempre (`BLOQUEIO_ATIVO` em `src/lib/planos.ts`
  só liga com `VERCEL_ENV=production` ou a variável de teste
  `FORCAR_LIMITES_PLANO=true`, usada pela suíte `npm run
  test:e2e:planos`). Não é bug se você não conseguir reproduzir uma tela
  de bloqueio local sem essa variável.
- **Contas fixas de teste**: `gestao@test.com` / senha nas notas internas
  do time — use essa conta em teste manual em vez de criar conta nova toda
  hora (o Supabase tem limite de quantos cadastros por hora, e testes
  automatizados já usam bastante essa cota).

## 8. Rodando os testes

```bash
npm run test:e2e              # suíte inteira
npx playwright test src/e2e/tests/renda   # só uma pasta
npm run test:e2e:planos       # suíte do gate de trial/assinatura (porta própria, 3001)
npm run test:e2e:ui           # interface visual do Playwright, útil pra depurar
```

## 9. Publicando em produção

Isso é um assunto grande o suficiente pra ter o próprio documento — ver
[`docs/deploy-producao.md`](./deploy-producao.md): passo a passo completo,
variáveis de ambiente da Vercel, configuração do Mercado Pago, e uma
tabela de erros já vistos com a causa real de cada um.
