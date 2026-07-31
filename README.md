# Método 50-30-20 — Controle financeiro pessoal

App web para organizar a renda mensal em três grupos — **Necessidades (50%)**, **Desejos (30%)** e **Prioridades financeiras (20%)** — com dashboard visual, lançamento de gastos avulso ou em lote, contas fixas recorrentes e diagnóstico automático de onde o dinheiro está estourando.

Multiusuário desde o início: cada pessoa só enxerga os próprios dados (isolamento via Row Level Security no banco).

- **Produção:** https://gestaodecontas.vercel.app
- **Repositório:** git@github.com:mayconcamargo/gestaodecontas.git

---

## Índice

1. [Stack e o que foi instalado](#1-stack-e-o-que-foi-instalado)
2. [Como rodar o projeto](#2-como-rodar-o-projeto)
3. [Estrutura de pastas](#3-estrutura-de-pastas)
4. [Como funciona](#4-como-funciona)
5. [Banco de dados e segurança](#5-banco-de-dados-e-segurança)
6. [Testes automatizados (e2e)](#6-testes-automatizados-e2e)
7. [Login com Google](#7-login-com-google)
8. [Publicar em produção (Vercel)](#8-publicar-em-produção-vercel)
9. [Decisões e desvios do plano original](#9-decisões-e-desvios-do-plano-original)

---

## 1. Stack e o que foi instalado

| Camada | Tecnologia | Versão instalada |
|---|---|---|
| Framework | Next.js (App Router) | 16.2.12 |
| UI | React | 19.2.4 |
| Linguagem | TypeScript | ^5 |
| Estilo | Tailwind CSS v4 | ^4 |
| Banco + Auth | Supabase (Postgres gerenciado) | `@supabase/supabase-js` ^2.111, `@supabase/ssr` ^0.12 |
| Gráficos | Recharts | ^3.10 |
| Ícones | lucide-react | ^1.28 |
| Datas | date-fns | ^4.4 (instalado, uso pontual — a maior parte da lógica de datas está em `lib/format.ts`) |
| Testes e2e | Playwright (`@playwright/test`) | ^1.62 |
| Lint | ESLint + `eslint-config-next` | ^9 / 16.2.12 |

Nada de Docker nem banco local — o Postgres roda inteiramente no Supabase (nuvem).

Comandos usados para instalar tudo:

```bash
npx create-next-app@latest financas --typescript --tailwind --app --src-dir --eslint --no-turbopack
npm install @supabase/supabase-js @supabase/ssr recharts lucide-react date-fns
npm install -D @playwright/test
npx playwright install chromium
```

---

## 2. Como rodar o projeto

### Pré-requisitos
- Node.js 20+ (`node -v`)
- Uma conta e um projeto criado em [supabase.com](https://supabase.com)

### Passo a passo

1. Instale as dependências:
   ```bash
   npm install
   ```
2. Crie o arquivo `.env.local` na raiz do projeto (`financas/.env.local`) com as chaves do seu projeto Supabase (**Project Settings → API**):
   ```bash
   NEXT_PUBLIC_SUPABASE_URL=https://SEU-PROJETO.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=sua-chave-publica
   ```
3. Rode o conteúdo de `supabase/schema.sql` no **SQL Editor** do painel do Supabase (Run uma vez só — cria as tabelas, ativa o RLS e o gatilho que gera as categorias padrão para cada conta nova).
4. Em **Authentication → Providers → Email**, deixe ativado. Para uso pessoal, desligue **Confirm email** (assim a conta já entra sem precisar confirmar o e-mail).
5. Rode o servidor:
   ```bash
   npm run dev
   ```
6. Acesse [http://localhost:3000](http://localhost:3000) — a rota `/` redireciona para `/dashboard`, que por sua vez manda para `/entrar` se não houver sessão.

### Scripts disponíveis

| Comando | O que faz |
|---|---|
| `npm run dev` | Sobe o servidor de desenvolvimento (Turbopack, padrão do Next 16) |
| `npm run build` | Build de produção |
| `npm run start` | Roda o build de produção localmente |
| `npm run lint` | ESLint |
| `npm run test:e2e` | Roda a suíte de testes end-to-end (Playwright) |
| `npm run test:e2e:ui` | Mesma suíte, com a interface visual do Playwright para depurar |

---

## 3. Estrutura de pastas

```
financas/
├── playwright.config.ts        configuração dos testes e2e
├── supabase/schema.sql         schema completo do banco (tabelas, RLS, gatilho)
├── .env.local                  chaves do Supabase (não versionado)
└── src/
    ├── proxy.ts                 renova sessão e protege rotas (equivalente ao antigo middleware.ts)
    ├── e2e/                      testes end-to-end (Playwright)
    ├── lib/
    │   ├── supabase/client.ts    cliente Supabase para o navegador
    │   ├── supabase/server.ts    cliente Supabase para Server Components/Actions
    │   ├── types.ts              tipos compartilhados (Categoria, Lancamento, Bucket...)
    │   ├── format.ts             formatação de moeda/data e o parser de valores em pt-BR
    │   ├── calculos.ts           motor do método: cálculo do resumo e do diagnóstico
    │   └── dados.ts              leitura do banco (agrega lançamentos, receitas, config do mês)
    ├── components/
    │   ├── auth/                 telas de entrar/criar conta
    │   ├── layout/                barra lateral, seletor de mês, cabeçalho
    │   ├── dashboard/             trilho, cards por grupo, diagnóstico, gráficos
    │   ├── lancamentos/           formulário em lote + tabela
    │   └── categorias/            botão de excluir com tratamento de erro
    └── app/
        ├── entrar/ criar-conta/ auth/callback/    autenticação (rotas públicas)
        └── (app)/                                  rotas internas (exigem login)
            ├── dashboard/ lancamentos/ categorias/ fixas/ renda/ configuracoes/
            ├── layout.tsx         monta a barra lateral e protege o grupo de rotas
            └── sessao.ts          server action de logout
```

---

## 4. Como funciona

### O motor do método (`src/lib/calculos.ts`)
Tudo que a tela mostra sai de duas funções:
- **`calcularResumo`** — soma os lançamentos do mês por grupo (`necessidade`/`desejo`/`prioridade`), compara com a meta (`renda × percentual configurado`) e devolve quanto ainda cabe ou quanto estourou em cada grupo.
- **`gerarDiagnostico`** — a partir desse resumo, aponta o maior vilão de cada grupo estourado (qual categoria pesa mais) e sugere ações. Sempre mostra pelo menos um cartão (mesmo que seja "mês dentro do método").

### Leitura de dados por mês (`src/lib/dados.ts`)
`carregarMes(mes)` busca em paralelo os lançamentos do intervalo do mês, as receitas (recorrentes de qualquer mês anterior + avulsas do próprio mês), a configuração de percentuais e as categorias — tudo já filtrado pelo usuário logado via RLS (não é preciso passar `user_id` nas queries).

### Autenticação e proteção de rotas
- `src/proxy.ts` roda em toda navegação: renova a sessão do Supabase nos cookies e redireciona para `/entrar` quem não está logado (ou para `/dashboard` quem já está logado e tenta acessar `/entrar`/`/criar-conta`).
- O grupo de rotas `(app)/` tem seu próprio `layout.tsx` que verifica o usuário de novo no servidor antes de renderizar a barra lateral — dupla proteção (proxy + layout).

### O trilho (elemento visual principal do dashboard)
Uma régua de 100% da renda: a linha de cima mostra a meta de cada grupo (50/30/20 ou o que estiver configurado), a linha de baixo mostra o gasto real. Se o total passar de 100% da renda, a régua ganha uma escala maior e uma marca vermelha em 100%, deixando visualmente óbvio quando o mês estourou.

### Lançamentos em lote
A tela de Lançamentos abre com uma linha em branco; "Adicionar linha" repete a data e a categoria da última linha preenchida, pensado para lançar várias compras da semana de uma vez em um único `insert`.

### Contas fixas → lançamentos
Cada conta fixa (aluguel, internet...) é só um cadastro. O botão "Gerar contas do mês" cria os lançamentos do mês corrente marcados como *A pagar*; um índice único no banco (`despesa_fixa_id` + ano + mês) impede gerar a mesma conta duas vezes.

### Parser de valores em português (`parseValor`, em `lib/format.ts`)
Todo campo de valor aceita o formato brasileiro. Regra: se o texto tem vírgula, ela é o separador decimal e os pontos são de milhar (`"1.500,00"` → `1500`); sem vírgula, o ponto (se houver) é tratado como decimal.

---

## 5. Banco de dados e segurança

5 tabelas (`configuracoes`, `categorias`, `receitas`, `despesas_fixas`, `lancamentos`), todas com **Row Level Security** ligado e uma política única (`"dono"`) que restringe select/insert/update/delete a `auth.uid() = user_id`. Isso significa:
- As queries no código **nunca** filtram por `user_id` manualmente — o banco já garante o isolamento.
- Um gatilho (`handle_new_user`) roda automaticamente no `auth.users` a cada cadastro novo e insere a configuração padrão (50/30/20) e as 15 categorias padrão para a conta.
- Categorias com lançamentos ou contas fixas vinculadas não podem ser excluídas (`on delete restrict`) — a UI mostra uma mensagem amigável nesse caso em vez de falhar em silêncio.

---

## 6. Testes automatizados (e2e)

Ficam em `src/e2e/`, escritos com Playwright:

| Arquivo | O que cobre |
|---|---|
| `fixtures.ts` | Helper que cria uma conta nova (e-mail aleatório) e já entra logado — usado pelos outros testes |
| `auth.spec.ts` | Cadastro cria conta e já entra direto (sem confirmação de e-mail), categorias padrão aparecem, logout bloqueia rotas internas, senha errada mostra mensagem amigável |
| `lancamentos.spec.ts` | O parser de valores aceita formato brasileiro com milhar (`1.500,00`), lançamento em lote soma o total corretamente |
| `fixas.spec.ts` | Seleção de categoria funciona e salva a conta fixa; gerar contas do mês não duplica ao rodar duas vezes |
| `responsivo.spec.ts` | Nenhuma página gera scroll horizontal do celular (375px) a um monitor 4K (3840px); em telas largas o conteúdo fica centralizado, não colado à esquerda |

Rodar:

```bash
npm run test:e2e        # roda tudo em modo headless
npm run test:e2e:ui     # abre a interface do Playwright para depurar teste a teste
```

Cada teste sobe uma conta de e-mail única (`e2e.<nome-do-teste>.<timestamp>@example.com`) direto no Supabase configurado no `.env.local` — não há mock. Por isso os testes precisam de um projeto Supabase real e configurado (e com **Confirm email** desligado, senão o login não acontece na hora).

O `playwright.config.ts` já sobe o `npm run dev` automaticamente se ele não estiver rodando (`reuseExistingServer: true` usa um servidor já ativo, se houver).

---

## 7. Login com Google

O botão está **comentado** em `src/components/auth/FormularioAuth.tsx` (não foi configurado o provedor no Supabase ainda, e tentar usar sem configurar dá erro `provider is not enabled`). Para reativar:

1. Configure um projeto OAuth no Google Cloud Console e ative o provedor Google em **Authentication → Providers** no Supabase (URL de callback: `https://SEU-PROJETO.supabase.co/auth/v1/callback`).
2. Em **Authentication → URL Configuration**, adicione `http://localhost:3000/**` (e depois a URL de produção) em *Redirect URLs*.
3. Descomente a função `entrarComGoogle` e o botão correspondente em `FormularioAuth.tsx`.

---

## 8. Publicar em produção (Vercel)

Já publicado em **https://gestaodecontas.vercel.app**, a partir do repositório `git@github.com:mayconcamargo/gestaodecontas.git` (branch `main`). Depois de publicado, o app roda inteiramente na infraestrutura da Vercel + Supabase — não depende de nenhuma máquina local ligada; cada `git push` para `main` gera um novo deploy automático.

### Passo a passo (do zero)

1. `git init && git add . && git commit -m "primeira versao"`, configure um remoto SSH e suba para o GitHub:
   ```bash
   git remote add origin git@github.com:usuario/repositorio.git
   git branch -M main
   git push -u origin main
   ```
   Se o `git push` falhar com `Permission denied (publickey)`, gere uma chave (`ssh-keygen -t ed25519 -C "seu@email.com"`) e cadastre a pública em **github.com/settings/ssh/new**.
2. Importe o repositório em [vercel.com](https://vercel.com) (**Add New → Project**).
3. Em **Settings → Environment Variables**, adicione `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` (os mesmos valores do `.env.local`). Se adicionar depois do primeiro deploy, é preciso rodar um **Redeploy** — variáveis `NEXT_PUBLIC_*` são embutidas no código no momento do build, não lidas em tempo de execução.
4. Depois do deploy, volte ao Supabase em **Authentication → URL Configuration** e defina a URL de produção em *Site URL*, e adicione `https://sua-url.vercel.app/**` em *Redirect URLs* — sem isso o login quebra em produção.

### Problemas reais encontrados ao publicar (e como resolver)

- **Site inteiro redirecionando para um login da Vercel** (`vercel.com/sso-api?...`): o projeto estava com **Deployment Protection** ativo (Settings → Deployment Protection → Vercel Authentication). Para um app pessoal público, desligue o toggle "Require Log In" e salve.
- **Toda rota retornando `404 NOT_FOUND` da própria Vercel** (não é o 404 do Next.js — o build até terminava "Ready" sem erro nenhum): o **Framework Preset** do projeto estava em **"Other"** em vez de **"Next.js"** (Settings → Build and Deployment → Framework Settings). Isso acontece quando o primeiro commit importado não tinha `package.json` na raiz (por exemplo, se o repositório no GitHub foi criado com a opção "inicializar com README" e só depois recebeu o código real) — a Vercel detecta o framework uma vez na importação e não refaz a detecção sozinha depois. Corrigir: trocar o preset para "Next.js", salvar e rodar **Redeploy**.

---

## 9. Decisões e desvios do plano original

O plano inicial do app foi escrito para **Next.js 15**; o `create-next-app` instalou a **16.2.12**, que trouxe mudanças relevantes:

- `src/middleware.ts` **não existe mais** — foi renomeado para `src/proxy.ts`, com a função exportada como `proxy` (não `middleware`). O runtime `edge` também não é mais suportado nesse arquivo.
- A assinatura do `formatter` do `<Tooltip>` do Recharts mudou na v3 (ajustado em `components/dashboard/Graficos.tsx`).
- Sem os tipos do banco gerados via Supabase CLI, o `supabase-js` não sabe inferir sozinho que `categorias` é uma relação de um-para-um em certas queries — isso foi tratado manualmente em `lib/dados.ts` (`serieMeses`).
- O `eslint-config-next` 16 já vem com a regra `react-hooks/immutability` (ligada ao React Compiler) ativa por padrão, que reprova mutação de variável durante a renderização — o cálculo das marcas do trilho (`components/dashboard/Trilho.tsx`) foi escrito de forma funcional (sem `let`/reatribuição) por causa disso.

Correções feitas em cima do plano original:

- **Parser de valores monetários**: o formato ingênuo (`.replace(",", ".")`) quebrava com separador de milhar (`"1.500,00"` virava `NaN`). Substituído por `parseValor` em `lib/format.ts`.
- **Excluir categoria em uso**: antes falhava em silêncio; agora mostra mensagem amigável ("Essa categoria já tem lançamentos ou contas fixas...").
- **Salvar percentuais que não somam 100**: antes não fazia nada visível; agora mostra erro explícito.
- **Categoria em branco no formulário de Contas fixas**: o `<select>` não tinha opção vazia — se a lista de categorias estivesse vazia, a pessoa não conseguia ver isso. Agora tem opção "Selecione..." e um aviso quando não há nenhuma categoria cadastrada.
- **Tela grande (27"/32")**: o conteúdo principal ficava colado à esquerda da tela, deixando um vão vazio enorme à direita em monitores largos. `main` agora centraliza (`mx-auto`) dentro do espaço disponível.
- **Login com Google**: desativado (comentado) até o provedor ser configurado no Supabase — veja a [seção 7](#7-login-com-google).
