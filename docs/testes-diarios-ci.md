# Testes automatizados diários (CI)

> Este documento é só um guia — nada aqui está implementado ainda. É o passo a passo pra quando quiser configurar.

## Por que GitHub Actions

O repositório já está no GitHub, e é a integração oficial recomendada pelo Playwright. Free tier:
- Repositório **privado**: 2.000 minutos/mês grátis (a suíte atual leva menos de 1 minuto — dá pra rodar várias vezes por dia sem preocupação).
- Repositório **público**: minutos ilimitados.

## Regra inegociável antes de configurar

Os testes **têm que** rodar contra o projeto Supabase de **dev/teste** (`kxafhbgeootcnluekspl`, ver README seção 2), nunca o de produção. Rodar a suíte cria ~15 contas reais por execução — contra produção, isso volta a causar o mesmo problema de rate limit que já resolvemos nesta sessão (foi por isso que existe um projeto Supabase separado só pra testes).

## Passo a passo

### 1. Criar o workflow

Criar o arquivo `.github/workflows/e2e-diario.yml` na raiz do repositório:

```yaml
name: E2E diário

on:
  schedule:
    # 09:00 no horário de Brasília (UTC-3) = 12:00 UTC
    - cron: "0 12 * * *"
  workflow_dispatch: {} # permite rodar manualmente pela aba Actions também

jobs:
  e2e:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: financas
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
          cache-dependency-path: financas/package-lock.json

      - run: npm ci

      - run: npx playwright install --with-deps chromium

      - name: Rodar suíte principal
        run: npm run test:e2e
        env:
          NEXT_PUBLIC_SUPABASE_URL: ${{ secrets.DEV_SUPABASE_URL }}
          NEXT_PUBLIC_SUPABASE_ANON_KEY: ${{ secrets.DEV_SUPABASE_ANON_KEY }}

      - name: Subir relatório em caso de falha
        if: failure()
        uses: actions/upload-artifact@v4
        with:
          name: playwright-report
          path: financas/playwright-report/
          retention-days: 7
```

### 2. Cadastrar os secrets

No GitHub: **Settings → Secrets and variables → Actions → New repository secret**. Criar:
- `DEV_SUPABASE_URL` — a mesma URL do `.env.local` local (projeto de dev/teste)
- `DEV_SUPABASE_ANON_KEY` — a mesma anon key do `.env.local` local (projeto de dev/teste)

Nunca colar a URL/chave de produção aqui.

### 3. Conferir o resultado

Aba **Actions** do repositório no GitHub mostra o histórico de execuções (verde = passou, vermelho = falhou). Clicando numa execução que falhou, o relatório do Playwright (`playwright-report/`) fica disponível pra download em "Artifacts" — mostra vídeo e trace de qual teste quebrou.

### 4. Notificação por e-mail (opcional)

O GitHub já manda e-mail automaticamente para quem tem acesso ao repositório quando um workflow agendado falha — não precisa configurar nada extra pra isso. Dá pra ajustar em **Settings (da sua conta) → Notifications → Actions**.

### 5. Rodar a suíte do paywall também (opcional)

Se quiser incluir `npm run test:e2e:planos` (que testa os limites do plano grátis, ver README seção 10), adicionar mais um step similar ao "Rodar suíte principal" acima, chamando esse comando — ele já sobe o próprio servidor numa porta separada (3001), então não conflita com o passo anterior.

## Alternativas descartadas (e por quê)

| Ferramenta | Por que não |
|---|---|
| Windows Task Scheduler | Só roda se o PC estiver ligado no horário — não confiável pra rodar todo dia sem falta |
| Vercel Cron Jobs (Hobby) | Só dispara uma chamada HTTP a uma rota — não roda um navegador Chromium, não serve pra Playwright |
| GitLab CI | Mesmo conceito do GitHub Actions, mas exigiria migrar o repositório sem necessidade |
