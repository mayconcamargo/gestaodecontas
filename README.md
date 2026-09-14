# CamFinx — Método 50-30-20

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
8. [Senha: regras, mostrar/ocultar e recuperação por código](#8-senha-regras-mostrarocultar-e-recuperação-por-código)
9. [Publicar em produção (Vercel)](#9-publicar-em-produção-vercel)
10. [Plano Pro e pagamentos (Mercado Pago)](#10-plano-pro-e-pagamentos-mercado-pago)
11. [Decisões e desvios do plano original](#11-decisões-e-desvios-do-plano-original)

**Docs de referência** (método, não narrativa passo a passo — pra replicar os padrões deste projeto em outro):
- [`docs/skill-desenvolvimento-web.md`](docs/skill-desenvolvimento-web.md) — convenções de código, stack, checklist de feature nova
- [`docs/skill-automacao-testes.md`](docs/skill-automacao-testes.md) — estrutura da suíte Playwright, gotchas reais encontrados
- [`docs/skill-config-github-supabase-vercel.md`](docs/skill-config-github-supabase-vercel.md) — configuração e incidentes reais de infra (GitHub, Supabase, Vercel, Mercado Pago)
- [`docs/testes-diarios-ci.md`](docs/testes-diarios-ci.md) — como automatizar a suíte pra rodar todo dia (ainda não implementado)
- [`docs/comparativo-mercado-pierre.md`](docs/comparativo-mercado-pierre.md) — gap analysis vs. um concorrente (Pierre Finance), com priorização por esforço
- [`docs/importacao-extrato-ofx-csv.md`](docs/importacao-extrato-ofx-csv.md) — alternativa mais barata que Open Finance pra reduzir lançamento manual
- [`docs/proposta-roadmap.md`](docs/proposta-roadmap.md) — a decisão de prioridade: o que trazer agora, o que adiar, e por quê
- [`docs/changelog-fase1.md`](docs/changelog-fase1.md) — tudo que mudou em dev desde a última publicação em produção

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

> **Use um projeto Supabase separado para desenvolvimento/testes locais**, diferente do projeto de produção (que a Vercel usa via suas próprias variáveis de ambiente, configuradas direto no painel dela — nunca a partir do `.env.local`). Rodar os testes e2e localmente cria dezenas de contas reais a cada execução; se isso acontecer no mesmo projeto da produção, você esbarra no limite de cadastros por hora do Supabase e passa a afetar usuários reais. O `.env.local` (gitignored, nunca vai para o repositório nem para a Vercel) deve apontar sempre para o projeto de dev/teste.

### Passo a passo

1. Instale as dependências:
   ```bash
   npm install
   ```
2. Crie o arquivo `.env.local` na raiz do projeto (`financas/.env.local`) com as chaves do seu projeto Supabase (**Project Settings → API**):
   ```bash
   NEXT_PUBLIC_SUPABASE_URL=https://SEU-PROJETO.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=sua-chave-publica

   # opcionais em dev — só necessárias para testar o checkout do plano Pro
   # (ver seção 10). Sem elas o app funciona normal, só o botão de upgrade
   # mostra "Pagamento ainda não configurado neste ambiente."
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   MERCADOPAGO_ACCESS_TOKEN=TEST-xxxxxxxx (ou APP_USR-xxxxxxxx em produção)
   SUPABASE_SERVICE_ROLE_KEY=sua-service-role-key (Project Settings → API)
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
| `npm run test:e2e:video` | Percorre os mesmos cenários da suíte, mas grava tudo em **um único vídeo** (ver [seção 6](#6-testes-automatizados-e2e)) |

---

## 3. Estrutura de pastas

```
financas/
├── playwright.config.ts        configuração dos testes e2e
├── scripts/gravar-video-e2e.mjs  gera 1 vídeo único percorrendo os cenários da suíte
├── videos/                     saída do script acima (gitignored, não versionado)
├── supabase/schema.sql         schema completo do banco (tabelas, RLS, gatilho)
├── .env.local                  chaves do Supabase de dev/teste (não versionado)
└── src/
    ├── proxy.ts                 renova sessão e protege rotas (equivalente ao antigo middleware.ts)
    ├── e2e/                      testes end-to-end (Playwright)
    ├── lib/
    │   ├── supabase/client.ts    cliente Supabase para o navegador
    │   ├── supabase/server.ts    cliente Supabase para Server Components/Actions
    │   ├── types.ts              tipos compartilhados (Categoria, Lancamento, Bucket...)
    │   ├── format.ts             formatação de moeda/data e o parser de valores em pt-BR
    │   ├── senha.ts               regras de senha e mensagens do checklist
    │   ├── calculos.ts           motor do método: cálculo do resumo e do diagnóstico
    │   └── dados.ts              leitura do banco (agrega lançamentos, receitas, config do mês)
    ├── components/
    │   ├── auth/                 telas de entrar/criar conta/esqueci senha, CampoSenha, ChecklistSenha, ConferenciaSenha
    │   ├── layout/                barra lateral, seletor de mês, cabeçalho
    │   ├── dashboard/             trilho, cards por grupo, diagnóstico, gráficos
    │   ├── lancamentos/           formulário em lote + tabela
    │   ├── categorias/            formulário de nova categoria + botão de excluir
    │   ├── fixas/                 formulário de nova conta fixa
    │   └── renda/                 formulário de nova receita
    └── app/
        ├── entrar/ criar-conta/ esqueci-senha/ auth/callback/   autenticação (rotas públicas)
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

### Edição de cadastros
Renda, categorias, contas fixas e lançamentos têm um botão de lápis que troca a linha por um formulário inline (mesmo padrão nos quatro: `LinhaReceita`, `LinhaCategoria`, `LinhaFixa`, `LinhaLancamento`) — sem navegar para outra página nem abrir modal. "Salvar" chama a respectiva `editarX` (`"use server"`) e revalida a página; "Cancelar" descarta e volta ao valor original. As mesmas regras de categoria do plano grátis (seção 10) valem também na edição.

### Parser de valores em português (`parseValor`, em `lib/format.ts`)
Todo campo de valor aceita o formato brasileiro. Regra: se o texto tem vírgula, ela é o separador decimal e os pontos são de milhar (`"1.500,00"` → `1500`); sem vírgula, o ponto (se houver) é tratado como decimal.

---

## 5. Banco de dados e segurança

6 tabelas (`perfis`, `configuracoes`, `categorias`, `receitas`, `despesas_fixas`, `lancamentos`), todas com **Row Level Security** ligado.

As 5 últimas usam uma política única (`"dono"`) que restringe select/insert/update/delete a `auth.uid() = user_id`. Isso significa:
- As queries no código **nunca** filtram por `user_id` manualmente — o banco já garante o isolamento.
- Categorias com lançamentos ou contas fixas vinculadas não podem ser excluídas (`on delete restrict`) — a UI mostra uma mensagem amigável nesse caso em vez de falhar em silêncio.

`perfis` é a exceção proposital: a política (`"leitura_geral"`) deixa **qualquer pessoa autenticada ver todas as linhas**, não só a própria — é ela que espelha os cadastros de `auth.users` (schema interno do Supabase, sem visão direta pelo Table Editor) para dentro do `public`, com `email` e `criado_em`. Só o gatilho grava nela (roda como `security definer`); ninguém insere/edita direto.

Um gatilho (`handle_new_user`) roda automaticamente no `auth.users` a cada cadastro novo e insere a linha em `perfis`, a configuração padrão (50/30/20) e as 15 categorias padrão para a conta.

---

## 6. Testes automatizados (e2e)

Ficam em `src/e2e/`, escritos com Playwright, organizados por aba/área — um teste vive em `tests/<área>/`, os helpers compartilhados ficam em `fixtures/` e `pages/` (Page Objects) na raiz de `e2e/`:

```
src/e2e/
  fixtures/fixtures.ts          # cria conta nova (e-mail aleatório) e já entra logado
  pages/                        # Page Objects — um por tela: CategoriasPage, ConfiguracoesPage,
                                 # DashboardPage, EmprestimosPage, FixasPage, ImportarExtratoPage,
                                 # LancamentosPage, NotasFiscaisPage, PatrimonioPage, PwaHelper, RendaPage
  tests/
    ajuda/         ajuda.spec.ts
    categorias/    categorias.spec.ts
    configuracoes/ configuracoes.spec.ts
    contas-fixas/  fixas.spec.ts
    dashboard/     calculos.spec.ts, anomalias.spec.ts, barra-lateral.spec.ts, menu-usuario.spec.ts, responsivo.spec.ts
    emprestimos/   calculos.spec.ts, emprestimos.spec.ts
    lancamentos/   lancamentos.spec.ts, extrato.spec.ts, importar-extrato.spec.ts, pagamento.spec.ts
    login/         auth.spec.ts, erroAuth.spec.ts, senha.spec.ts, esqueci-senha.spec.ts
    notasfiscais/  parser.spec.ts, notasfiscais.spec.ts
    patrimonio/    patrimonio.spec.ts
    pwa/           pwa.spec.ts
    renda/         renda.spec.ts
```

Cada área mistura, quando faz sentido, um `.spec.ts` de **lógica pura** (sem `page`, roda instantâneo — ex.: `calculos.spec.ts`, `extrato.spec.ts`, `parser.spec.ts`, `erroAuth.spec.ts`) com um `.spec.ts` de **UI** (usa a fixture `contaNova`, testa o fluxo clicando de verdade).

| Arquivo | O que cobre |
|---|---|
| `login/auth.spec.ts` | Cadastro cria conta e já entra direto (sem confirmação de e-mail), categorias padrão aparecem, logout bloqueia rotas internas, senha errada mostra mensagem amigável |
| `login/erroAuth.spec.ts` | Tabela de decisão pura pra `mensagemErroAuth` — traduz o erro cru do Supabase Auth pra uma mensagem amigável em pt-BR |
| `login/senha.spec.ts` | Cada regra de senha (tamanho, maiúscula, minúscula, símbolo, número) barra o cadastro com a mensagem certa; confirmar senha diferente é recusado; checklist ao vivo marca os requisitos conforme digita; botão de mostrar/ocultar alterna o `type` do campo |
| `login/esqueci-senha.spec.ts` | Navegação entre as três etapas do fluxo de recuperação; código inválido mostra erro e não avança para a troca de senha (o envio real do e-mail/código não é verificável em teste automatizado) |
| `dashboard/calculos.spec.ts` | Tabela de decisão pura (sem navegador) pra `gerarDiagnostico` — detecção de anomalia por regra fixa |
| `dashboard/anomalias.spec.ts` | Integração via UI: gasto muito acima da média histórica da categoria aparece no Diagnóstico, mesmo sem renda cadastrada |
| `dashboard/barra-lateral.spec.ts` | Recolher/expandir a barra lateral, e que a preferência persiste (localStorage) |
| `dashboard/menu-usuario.spec.ts` | Menu de conta (canto superior direito): abre, mostra e-mail, sai |
| `dashboard/responsivo.spec.ts` | Nenhuma página gera scroll horizontal do celular (375px) a um monitor 4K (3840px); em telas largas o conteúdo fica centralizado, não colado à esquerda |
| `lancamentos/lancamentos.spec.ts` | Descrição, Valor e Categoria são obrigatórios; o parser de valores aceita formato brasileiro com milhar (`1.500,00`); lançamento em lote soma o total corretamente; mesma validação obrigatória em Renda |
| `lancamentos/extrato.spec.ts` | Tabela de decisão pura pro parser de OFX/CSV — inclui um arquivo OFX real de banco como fixture de regressão |
| `lancamentos/importar-extrato.spec.ts` | Fluxo completo de upload → revisão → importação, e o dedupe por `fitid` numa reimportação |
| `lancamentos/pagamento.spec.ts` | Diálogo "Marcar como pago" (débito/crédito): debita/credita a conta certa em Patrimônio, desmarcar reverte o saldo, modo livre sem conta de renda definida |
| `categorias/categorias.spec.ts` | Nome e Grupo são obrigatórios (destaque em vermelho ao tentar salvar vazio); cadastra categoria nova no grupo escolhido |
| `configuracoes/configuracoes.spec.ts` | Abas (Meu perfil, Modelos, Menu, Suporte); troca de senha; percentuais do modelo 50/30/20; ocultar item do menu lateral |
| `contas-fixas/fixas.spec.ts` | Descrição, Valor e Categoria são obrigatórios; gerar contas do mês não duplica ao rodar de novo; parcelamento gera todas as parcelas de uma vez, uma por mês; contrato com prazo para de gerar sozinho ao atingir o limite; os dois são mutuamente exclusivos na UI |
| `renda/renda.spec.ts` | Editar e excluir uma renda; usar o saldo de uma conta do Patrimônio como renda; ligar/desligar "usar saldo do Patrimônio como minha renda" |
| `emprestimos/calculos.spec.ts` | Tabela de decisão pura pra `calcularPrestacao`, `calcularTaxaPelaPrestacao` e `gerarTabelaAmortizacao` (tabela Price) |
| `emprestimos/emprestimos.spec.ts` | Simular por taxa ou por prestação desejada, salvar, marcar parcela como paga, encerrar/reativar/excluir um empréstimo |
| `notasfiscais/parser.spec.ts` | Tabela de decisão pura pra `parseNotaFiscal` e `gerarLancamentosDaNota` — extração de produtos/valores do texto de um PDF |
| `notasfiscais/notasfiscais.spec.ts` | UI do modal de importação: abrir/fechar, aba Scan QR Code ("em breve"), validações (sem arquivo, PDF corrompido) — o parsing em si já é coberto por `parser.spec.ts`, sem precisar fabricar um PDF binário de verdade |
| `patrimonio/patrimonio.spec.ts` | Contas e subcontas, marcar/desmarcar conta de renda, editar saldo, excluir subconta |
| `ajuda/ajuda.spec.ts` | Sino do topo abre o histórico completo de novidades; Manual lista as seções e aceita feedback (carinhas); ícone de ajuda contextual ("?") abre o mesmo conteúdo sem sair da tela |
| `pwa/pwa.spec.ts` | Manifest válido, service worker registra e responde 200, meta tags de instalabilidade presentes |

Rodar:

```bash
npm run test:e2e         # roda tudo em modo headless
npm run test:e2e:ui      # abre a interface do Playwright para depurar teste a teste
npm run test:e2e:video   # grava 1 vídeo único com todos os cenários (ver abaixo)
```

### Rodando a suíte todo dia automaticamente

Ainda não configurado — [`docs/testes-diarios-ci.md`](docs/testes-diarios-ci.md) tem o passo a passo (GitHub Actions, gratuito) pra quando quiser ligar isso.

Cada teste sobe uma conta de e-mail única (`e2e.<nome-do-teste>.<timestamp>@example.com`) direto no Supabase configurado no `.env.local` — não há mock. Por isso os testes precisam de um projeto Supabase real e configurado (e com **Confirm email** desligado, senão o login não acontece na hora). **Use sempre um projeto Supabase dedicado a dev/teste, nunca o de produção** — cada rodada completa cria ~15 contas reais, e rodar isso contra produção esbarra no limite de cadastros/e-mails por hora do Supabase (foi exatamente o que causou instabilidade intermitente até percebermos e separarmos os dois projetos).

`playwright.config.ts`:
- `webServer` sobe `npm run start` (build de produção) automaticamente antes dos testes — mais rápido e estável que `npm run dev`, que recompila rotas sob demanda e pode causar timeouts aleatórios em navegações.
- `preserveOutput: "always"` garante que `src/e2e/test-results/` (vídeos, traces) de execuções anteriores não sejam apagados a cada nova rodada.
- `retries: 1` reexecuta automaticamente um teste que falhar uma vez antes de reportar erro — cobre falhas transitórias (rede, e-mail) sem intervenção manual.

### Vídeo único de demonstração (`scripts/gravar-video-e2e.mjs`)

Diferente do `test:e2e` (que grava um `.webm` por teste, isolado), esse script abre **um único navegador e uma única gravação** e percorre manualmente os mesmos cenários da suíte em sequência — cadastro com regras de senha ao vivo, categorias, renda, contas fixas, lançamentos (avulso e em lote), dashboard, responsividade em 5 tamanhos de tela, logout, login com erro e o fluxo de recuperação de senha. Não substitui os testes automatizados (`src/e2e/*.spec.ts` continuam sendo a fonte de verdade sobre o que está funcionando) — é só para gerar material de demonstração.

```bash
npm run build && npm run start   # em um terminal, deixe rodando
npm run test:e2e:video           # em outro terminal
```

Cada execução salva um arquivo novo em `src/e2e/videos/demo-e2e-<timestamp>.webm` **sem apagar os anteriores** (pasta gitignored, arquivos grandes demais para versionar).

---

## 7. Login com Google

O botão está **comentado** em `src/components/auth/FormularioAuth.tsx` (não foi configurado o provedor no Supabase ainda, e tentar usar sem configurar dá erro `provider is not enabled`). Para reativar:

1. Configure um projeto OAuth no Google Cloud Console e ative o provedor Google em **Authentication → Providers** no Supabase (URL de callback: `https://SEU-PROJETO.supabase.co/auth/v1/callback`).
2. Em **Authentication → URL Configuration**, adicione `http://localhost:3000/**` (e depois a URL de produção) em *Redirect URLs*.
3. Descomente a função `entrarComGoogle` e o botão correspondente em `FormularioAuth.tsx`.

---

## 8. Senha: regras, mostrar/ocultar e recuperação por código

### Regras de senha
Aplicadas no cadastro (`FormularioAuth.tsx`) e na troca de senha pelo fluxo de recuperação (`FormularioEsqueciSenha.tsx`), via `REGRAS_SENHA`/`validarSenha` em `src/lib/senha.ts`: 8 a 70 caracteres, pelo menos 1 letra maiúscula, 1 minúscula, 1 símbolo e 1 número. `REGRAS_SENHA` é uma lista (não só uma mensagem) para alimentar o checklist ao vivo; `validarSenha` reaproveita essa mesma lista para validar no envio. A validação é só no cliente (o Supabase Auth em si só exige 6+ caracteres) — no envio, se alguma regra falhar, a mensagem genérica "Sua senha ainda não atende a todos os requisitos abaixo" aparece (sem repetir o texto do checklist, que já mostra qual regra específica falta).

### Checklist ao vivo (`ChecklistSenha.tsx`) e conferência de senha (`ConferenciaSenha.tsx`)
Conforme a pessoa digita, cada regra de `REGRAS_SENHA` ganha um ícone verde (atendida) ou cinza (pendente) — sem esperar o envio do formulário. Da mesma forma, o campo "Confirmar senha" mostra ao vivo "As senhas são iguais" ou "As senhas devem ser iguais" assim que a pessoa começa a digitar a confirmação, sem duplicar essa mensagem como erro no envio.

### Mostrar/ocultar senha
`src/components/auth/CampoSenha.tsx` é um input de senha reutilizável com o botão de olho (ícones `Eye`/`EyeOff` do lucide-react) que alterna o `type` entre `password` e `text`. Usado em todos os campos de senha do app (entrar, criar conta, confirmar senha, recuperação).

### Confirmar senha no cadastro
A tela de criar conta pede a senha duas vezes; o envio só segue adiante se as duas baterem e passarem em `validarSenha`.

### Campos obrigatórios com destaque visual
O mesmo padrão se repete em Lançamentos, Categorias, Contas fixas e Renda: campos obrigatórios têm `*` no rótulo e, se o envio for tentado sem preenchê-los, ganham borda vermelha (`border-alerta`) e um texto "Campo obrigatório." — sem empurrar os demais campos da linha (a mensagem é posicionada em `absolute` para não alterar a altura/alinhamento do formulário).

### "Esqueci minha senha" (código por e-mail)
Fluxo em três etapas na rota `/esqueci-senha` (`FormularioEsqueciSenha.tsx`), pública mas fora da lista de rotas que redirecionam quem já está logado (ver comentário em `src/proxy.ts`):

1. **E-mail** → `supabase.auth.resetPasswordForEmail(email)`.
2. **Código** → `supabase.auth.verifyOtp({ email, token, type: "recovery" })`. Acertar o código já autentica a pessoa (sessão de recuperação).
3. **Nova senha + confirmar** → `supabase.auth.updateUser({ password })`, aproveitando a sessão criada no passo 2, e redireciona para o dashboard.

**Passo manual obrigatório no Supabase** — por padrão o e-mail de recuperação do Supabase manda um **link** (`{{ .ConfirmationURL }}`), não um código. Para a pessoa receber o código de 6 dígitos que esse fluxo pede, edite o template em **Authentication → Email Templates → Reset Password** e troque o corpo para usar `{{ .Token }}`, por exemplo:

```html
<h2>Redefinir senha</h2>
<p>Use o código abaixo para redefinir sua senha no CamFinx:</p>
<h1>{{ .Token }}</h1>
<p>Esse código expira em 1 hora. Se você não pediu isso, ignore este e-mail.</p>
```

Sem esse ajuste, o e-mail chega só com o link antigo e o campo de código fica sem o que preencher.

---

## 9. Publicar em produção (Vercel)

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
3. Em **Settings → Environment Variables**, adicione `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` do projeto Supabase **de produção** (diferente do de dev/teste — ver aviso na seção 2) e, para o plano Pro funcionar (seção 10), também `NEXT_PUBLIC_SITE_URL` (`https://sua-url.vercel.app`), `MERCADOPAGO_ACCESS_TOKEN` (credencial `APP_USR-`, de produção) e `SUPABASE_SERVICE_ROLE_KEY` (do mesmo projeto Supabase de produção). Se adicionar depois do primeiro deploy, é preciso rodar um **Redeploy** — variáveis `NEXT_PUBLIC_*` são embutidas no código no momento do build, não lidas em tempo de execução.
4. Depois do deploy, volte ao Supabase em **Authentication → URL Configuration** e defina a URL de produção em *Site URL*, e adicione `https://sua-url.vercel.app/**` em *Redirect URLs* — sem isso o login quebra em produção.

### Problemas reais encontrados ao publicar (e como resolver)

- **Site inteiro redirecionando para um login da Vercel** (`vercel.com/sso-api?...`): o projeto estava com **Deployment Protection** ativo (Settings → Deployment Protection → Vercel Authentication). Para um app pessoal público, desligue o toggle "Require Log In" e salve.
- **Toda rota retornando `404 NOT_FOUND` da própria Vercel** (não é o 404 do Next.js — o build até terminava "Ready" sem erro nenhum): o **Framework Preset** do projeto estava em **"Other"** em vez de **"Next.js"** (Settings → Build and Deployment → Framework Settings). Isso acontece quando o primeiro commit importado não tinha `package.json` na raiz (por exemplo, se o repositório no GitHub foi criado com a opção "inicializar com README" e só depois recebeu o código real) — a Vercel detecta o framework uma vez na importação e não refaz a detecção sozinha depois. Corrigir: trocar o preset para "Next.js", salvar e rodar **Redeploy**.
- **Domínio de produção sumiu** (`gestaodecontas.vercel.app` passou a dar 404, e em Settings → Domains aparecia "No Production Domain"/"No domains have been added yet"): o domínio se desassociou do projeto em algum momento. Corrigir: **Settings → Domains → Add Existing**, digitar o domínio padrão (`<nome-do-projeto>.vercel.app`), deixar em "Connect to an environment: Production" e confirmar — ele volta a apontar para o deployment mais recente automaticamente.

---

## 10. Plano Pro e pagamentos (Mercado Pago)

O app é **freemium**: toda conta nasce no plano grátis, com um pagamento único e vitalício (não recorrente) pra remover os limites — sem mensalidade.

> **Os limites do plano grátis só valem na produção real** (`LIMITES_ATIVOS` em `lib/planos.ts`, checando `process.env.VERCEL_ENV === "production"` — só a Vercel define essa variável, e só assim na produção). Em dev/local (`npm run dev` ou `npm run start`, mesmo com build de produção) tudo fica liberado, categorias padrão inclusive, pra não travar teste manual toda hora.

### Limites do plano grátis

| Recurso | Limite | Onde é checado |
|---|---|---|
| Lançamentos por mês | 10 | `podeLancarMais` em `lib/planos.ts`, chamado em `lancamentos/acoes.ts` e `fixas/acoes.ts` (geração automática) |
| Categorias próprias | 2 | `podeCriarCategoria` em `lib/planos.ts`, chamado em `categorias/acoes.ts` |
| As 15 categorias padrão do método | Bloqueadas — só usáveis no Pro | `podeUsarCategorias` em `lib/planos.ts`, chamado em `lancamentos/acoes.ts` e `fixas/acoes.ts` |
| Fontes de renda por mês | 1 | `podeCriarReceita` em `lib/planos.ts`, chamado em `renda/acoes.ts` |
| Gráfico "Evolução mensal e por categoria" (dashboard) | Bloqueado — só no Pro | checado direto em `dashboard/page.tsx` (`graficosBloqueados`), mostra um card com cadeado no lugar dos gráficos |

As 15 categorias padrão continuam existindo na conta (seed do gatilho `handle_new_user`, marcadas `padrao = true`) e aparecem na página Categorias, mas ficam com um selo "Pro" e não podem ser escolhidas em lançamentos/contas fixas — só as categorias próprias (até 2) funcionam no grátis. Isso é enforced tanto na UI (`<option disabled>` nos selects) quanto no servidor (`podeUsarCategorias`, porque a UI sozinha não impede nada).

Contas criadas **antes** desse gatilho semear as 15 categorias existirem não têm nada pra bloquear — a categoria simplesmente não existe pra elas. `supabase/schema.sql` tem um backfill idempotente (`on conflict (user_id, nome) do nothing`) que insere as que estiverem faltando pra qualquer conta já existente; precisa rodar esse SQL de novo (dev e produção) sempre que uma conta antiga aparecer sem as categorias padrão na listagem.

Todo limite é checado **duas vezes**: no componente (desabilita a opção/mostra o aviso) e de novo dentro da server action (porque quem chama a action não precisa passar pela UI). A UI é só conveniência — quem garante a regra é o server action.

### Preço

`PRECO_PRO` (R$ 29,90 — oferta de lançamento) e `PRECO_TABELA_PRO` (R$ 99,90 — preço "de tabela", mostrado riscado) vivem em `lib/planos.ts`. Pagando uma vez, `assinaturas.plano` vira `'pro'` para sempre — não há renovação, cobrança recorrente nem data de expiração.

### Como o pagamento funciona

1. `src/app/(app)/configuracoes/pagamento.ts` (`criarCheckoutPro`, `"use server"`) cria uma **Preference** do Mercado Pago (Checkout Pro — pagamento único) via `mercadopago` (SDK oficial) e devolve a URL de checkout (`init_point`).
2. O usuário paga no Mercado Pago e volta para `/configuracoes` (via `back_urls`).
3. O Mercado Pago notifica `src/app/api/mercadopago/webhook/route.ts`, que busca o status real do pagamento na API (nunca confia no corpo da notificação) e grava em `assinaturas` usando a service role (`lib/supabase/admin.ts`) — só ela ignora RLS o suficiente para escrever na conta de outro usuário.
4. `obterAssinatura()` em `lib/planos.ts` lê `assinaturas.plano/status` do usuário logado; sem linha (ou pagamento não aprovado), cai no grátis por padrão — falha segura.

No painel do Mercado Pago (**Suas integrações → Webhooks**), configure a URL `https://SEU-DOMINIO/api/mercadopago/webhook`.

### Credenciais: teste vs. produção

- `MERCADOPAGO_ACCESS_TOKEN` com prefixo `TEST-` é uma credencial de **teste** (pagamentos simulados, não geram cobrança real); `APP_USR-` é **produção real** — qualquer checkout completado de verdade com ela gera cobrança de verdade. Nunca misture: dev/local usa `TEST-`, a Vercel de produção usa `APP_USR-`, cada um no seu ambiente (nunca o de produção no `.env.local`).
- `SUPABASE_SERVICE_ROLE_KEY` ignora RLS por completo — só é usada no webhook (rota de servidor, sem sessão de usuário) e nunca deve ser exposta ao cliente. Confirme sempre, decodificando o JWT, que a chave pertence ao **mesmo projeto Supabase** apontado por `NEXT_PUBLIC_SUPABASE_URL` no mesmo ambiente — colar a service role key de produção num `.env.local` de dev (ou vice-versa) dá acesso total ao banco errado.
- **`auto_return` do Mercado Pago exige que `back_urls.success` seja uma URL pública em `https://`** — em dev (`NEXT_PUBLIC_SITE_URL=http://localhost:3000`) a API rejeita a criação da preferência com `auto_return invalid. back_url.success must be defined` se `auto_return` for enviado. `pagamento.ts` só liga `auto_return: "approved"` quando `NEXT_PUBLIC_SITE_URL` começa com `https://` — por isso é importante configurar essa variável com o domínio real (`https://gestaodecontas.vercel.app`) nas variáveis de ambiente da Vercel, senão o checkout funciona mas não retorna automaticamente para o site depois do pagamento aprovado.

---

## 11. Decisões e desvios do plano original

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
- **Marca**: o app passou a se chamar **CamFinx** (título da aba, barra lateral e tela de login). "Método 50-30-20" continua sendo o nome da metodologia em si, mas não aparece mais como texto de marca na interface. Só a marca mudou — pasta do projeto, repositório no GitHub e domínio na Vercel continuam com os nomes técnicos originais (`financas`/`gestaodecontas`), pra não quebrar o que já estava publicado.
- **Regras de senha, mostrar/ocultar e recuperação por código**: veja a [seção 8](#8-senha-regras-mostrarocultar-e-recuperação-por-código).
- **Tabela `perfis`**: criada para espelhar os cadastros de `auth.users` dentro do schema `public`, já que esse schema interno do Supabase não aparece no Table Editor — veja a [seção 5](#5-banco-de-dados-e-segurança).
- **Supabase de dev/teste separado da produção**: os testes e2e rodando repetidamente contra o mesmo projeto Supabase da produção causavam falhas intermitentes (timeout esperando login após cadastro) — era o limite de cadastros/e-mails por hora do Supabase sendo compartilhado com o app real. Depois de isolar um projeto Supabase só para dev/teste (apontado pelo `.env.local`), a suíte inteira passou a rodar de forma estável e rápida (~25s para 29 testes). Veja o aviso na [seção 2](#2-como-rodar-o-projeto).
- **Vídeo único de demonstração**: além dos vídeos individuais que o Playwright já grava por teste, `scripts/gravar-video-e2e.mjs` percorre os mesmos cenários manualmente numa única gravação contínua — útil para divulgação (ex.: vídeo de demonstração), sem precisar editar/concatenar vídeos depois. Veja a [seção 6](#6-testes-automatizados-e2e).
