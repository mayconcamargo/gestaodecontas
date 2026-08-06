# Changelog — desde a última publicação em produção

> Base de comparação: commit `45d4bd7` (fix: cadastro mostrava "{}" em vez de mensagem de erro), que é o que está no ar em produção agora. Tudo abaixo está em dev, **nada commitado nem publicado ainda** — publicação fica pra quando você pedir.

## Novidades (Fase 1 do roadmap — [`docs/proposta-roadmap.md`](proposta-roadmap.md))

### Detecção de anomalia por regra fixa
Dashboard aponta quando um gasto do mês numa categoria foge muito da média histórica (3x ou mais, com diferença mínima de R$ 50 pra ignorar variação pequena) — sem IA, comparação com os últimos 3 meses da própria conta. Funciona mesmo antes de a renda do mês ser cadastrada.
- `src/lib/calculos.ts`, `src/lib/dados.ts` (`mediaGastoPorCategoria`), `src/app/(app)/dashboard/page.tsx`

### PWA (app instalável)
Manifest, service worker (network-first) e meta tags de instalabilidade — dá pra "adicionar à tela inicial" no celular.
- `src/app/manifest.ts`, `public/sw.js`, `src/components/layout/RegistrarServiceWorker.tsx`, `src/app/layout.tsx`
- **Bug real encontrado e corrigido no caminho**: o proxy de autenticação bloqueava `manifest.webmanifest` e `sw.js` (redirecionava pra `/entrar`, mesma classe do bug que já tinha quebrado o webhook do Mercado Pago antes) — `src/proxy.ts`

### Importação de extrato (OFX/CSV)
Upload de extrato bancário → revisão (categoria por linha) → importa como lançamentos. Reconhece débitos automaticamente (ignora créditos/salário), evita reimportar a mesma transação duas vezes via `FITID` (OFX).
- `src/lib/extrato.ts` (parser OFX + CSV), `src/app/(app)/lancamentos/importar/` (tela + server actions), `src/components/lancamentos/ImportarExtrato.tsx`
- **Banco**: nova coluna `lancamentos.fitid` + índice único — **precisa rodar em produção antes de publicar** (ver `supabase/schema.sql`, o bloco logo depois da tabela `lancamentos`)

## Ajustes visuais

- **Dashboard**: eixo do gráfico "Evolução por grupo" volta a mostrar valor real em R$ (estava abreviado tipo "1,4k"); dois gráficos novos — "Lançamentos por status" (pago vs. a pagar) e "Lançamentos por categoria" (por quantidade, não valor); clicar numa categoria da legenda do gráfico "Para onde foi" isola só aquela fatia.
- **Fonte**: corpo do texto trocado de Inter pra **IBM Plex Sans** (números continuam em IBM Plex Mono, já era a escolha certa — a dupla natural da mesma família tipográfica).
- **Tela de login/cadastro**: removida a frase "Seus dados ficam só na sua conta."; painel escuro (desktop) com logo ancorado no canto e o texto ("Seu salário já tem dono...") centralizado no meio do painel; versão mobile ganhou uma vitrine condensada (logo + texto + barra 50/30/20, sem os rótulos de percentual) no topo do card, já que o painel escuro fica escondido no celular.

## Testes

Suíte e2e reorganizada de uma lista solta pra pastas por área — `src/e2e/tests/<área>/` (`login`, `dashboard`, `lancamentos`, `categorias`, `contas-fixas`, `planos`, `pwa`), com `fixtures/` e `pages/` (Page Objects) como helpers compartilhados fora de `tests/`. Ver [`docs/skill-automacao-testes.md`](skill-automacao-testes.md).

**80 testes passando** (73 na suíte principal + 7 na suíte do paywall):
- Tabela de decisão pura pra detecção de anomalia (11 casos) e pro parser de OFX/CSV (23 casos, incluindo um arquivo OFX real de banco fornecido como fixture de regressão)
- Integração via UI pra anomalia (3), importação de extrato completa — upload, revisão, dedupe (3), PWA (4)
- Suíte principal + suíte do paywall confirmadas verdes depois de cada mudança

## Documentação nova

- [`docs/skill-desenvolvimento-web.md`](skill-desenvolvimento-web.md), [`docs/skill-automacao-testes.md`](skill-automacao-testes.md), [`docs/skill-config-github-supabase-vercel.md`](skill-config-github-supabase-vercel.md) — playbooks reutilizáveis dos padrões e incidentes reais deste projeto
- [`docs/comparativo-mercado-pierre.md`](comparativo-mercado-pierre.md), [`docs/importacao-extrato-ofx-csv.md`](importacao-extrato-ofx-csv.md), [`docs/proposta-roadmap.md`](proposta-roadmap.md) — análise competitiva e a decisão de priorização que virou a Fase 1
- [`docs/testes-diarios-ci.md`](testes-diarios-ci.md) — guia de CI (ainda não implementado)

## O que falta antes de publicar

1. **Rodar em produção** a mesma migração de `fitid` que já rodou em dev (SQL no início deste documento, seção "Importação de extrato")
2. Commit + push de tudo isso pro GitHub (nada foi commitado ainda — está tudo só no working directory local)
3. Sua autorização explícita pra publicar (combinado que fica pra depois)
