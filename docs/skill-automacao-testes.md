# Skill: Automação de testes (Playwright)

> Como a suíte e2e deste projeto foi estruturada, os problemas reais que apareceram no caminho, e como evitá-los num projeto novo.

## Regra número um: nunca teste contra o banco de produção

Rodar a suíte completa cria ~15 contas reais por execução (cada teste que precisa de sessão usa um e-mail único). Rodar isso repetidamente contra o mesmo projeto Supabase da produção esbarra no rate limit de cadastro/e-mail do Supabase — e foi exatamente isso que causou instabilidade intermitente nos testes até percebermos e criarmos um **projeto Supabase dedicado só para dev/teste**, separado do de produção.

Checklist antes de rodar qualquer suíte e2e num projeto novo:
- [ ] Existe um projeto Supabase **separado** pra dev/teste (não o mesmo de produção)
- [ ] `.env.local` aponta pra esse projeto de teste (nunca é commitado — confirmar no `.gitignore`)
- [ ] **Confirm email** desligado nesse projeto de teste (senão login não acontece na hora, e os testes que dependem de sessão travam)

## Estrutura da suíte

```
src/e2e/
  fixtures/fixtures.ts   # helper: cria conta com e-mail único e já loga
  pages/                 # Page Objects — uma classe por página (DashboardPage, LancamentosPage...)
  tests/
    login/        auth.spec.ts, senha.spec.ts, esqueci-senha.spec.ts
    dashboard/    calculos.spec.ts, anomalias.spec.ts, responsivo.spec.ts
    lancamentos/  lancamentos.spec.ts, extrato.spec.ts, importar-extrato.spec.ts
    categorias/   categorias.spec.ts
    contas-fixas/ fixas.spec.ts
    planos/       planos.spec.ts   # suíte à parte, ver seção "testando feature flags" abaixo
    pwa/          pwa.spec.ts
```

Cada teste mora na pasta da aba/área que ele cobre, não solto na raiz de `tests/` — facilita achar "onde está o teste de X" sem precisar abrir cada arquivo. `fixtures/` e `pages/` ficam fora de `tests/` porque são helpers compartilhados entre várias áreas, não teste de ninguém específico.

`fixtures/fixtures.ts` expõe uma fixture `contaNova` que cria uma conta com e-mail único (`e2e.<nome-do-teste>.<timestamp>@example.com`) e já garante sessão logada antes do teste — todo teste que precisa de usuário autenticado usa essa fixture em vez de repetir o fluxo de cadastro manualmente.

### Page Objects

Toda tela nova ganha uma classe em `pages/` (`DashboardPage`, `LancamentosPage`, `CategoriasPage`, `RendaPage`, `ImportarExtratoPage`...) — o teste chama métodos (`lancamentos.preencherLinha(...)`, `lancamentos.salvar()`) em vez de repetir seletores CSS/locators direto no `.spec.ts`. Isso paga dividendo real quando um seletor muda: conserta num lugar só, não em cada teste que usa aquela tela.

**Cuidado real que já mordeu aqui**: um método de Page Object que faz uma ação (ex.: `salvar()`) precisa esperar a confirmação antes de retornar — só clicar no botão e devolver o controle pro teste cria uma corrida real: se o teste imediatamente navegar pra outra página, a mutação (server action) pode ser cortada pela metade. `salvar()` faz `click()` **e depois** espera a mensagem de sucesso aparecer, sempre.

## `playwright.config.ts` — decisões e porquês

```ts
export default defineConfig({
  testDir: "./src/e2e/tests",
  fullyParallel: true,
  workers: 1,                    // sequencial: evita corrida por rate limit/dados compartilhados
  retries: 1,                    // reexecuta 1x sozinho antes de reportar erro (cobre falha transitória de rede/e-mail)
  preserveOutput: "always",      // NUNCA apaga vídeos/traces de execuções anteriores automaticamente
  webServer: {
    command: "npm run start",    // build de produção, não "npm run dev"
    url: "http://localhost:3000",
    reuseExistingServer: false,
  },
});
```

**Por que `npm run start` (build de produção) e não `npm run dev`**: `next dev` compila rotas sob demanda na primeira visita, o que pode causar timeouts aleatórios de navegação em testes — especialmente perceptível quando a suíte cresce. Trocar pra `next start` eliminou flakiness real neste projeto.

**Cuidado**: como `next start` serve o que já está compilado em `.next/`, qualquer mudança de código só aparece nos testes depois de rodar `npm run build` de novo. Se um teste falhar de um jeito que não faz sentido (comportamento antigo mesmo após editar o código), o primeiro suspeito é build desatualizado, não o teste em si.

## O gotcha mais caro desta sessão: `getByText` casa com ancestrais

`page.getByText("X")` (sem `exact: true`) faz match por **substring em qualquer elemento cujo texto combinado contenha X** — incluindo elementos ancestrais que têm X como parte de um texto maior. Se um `<h2>Título</h2>` e um `<p>descrição com a palavra procurada</p>` estão dentro do mesmo `<div>` pai, buscar por um texto que só está no `<p>` pode retornar **2 matches** (o `<p>` e o `<div>` pai, cujo texto combinado também contém a substring) — "strict mode violation".

Isso já causou um falso-negativo real neste projeto: um `.isVisible().catch(() => false)` engoliu o erro de strict mode e reportou "elemento não visível" quando na verdade ele estava lá, só que ambíguo.

Formas seguras de evitar isso:
- `.first()` quando só importa que ALGUM elemento com aquele texto esteja visível
- `{ exact: true }` com a **string inteira** do elemento-alvo (não um pedaço) — como o texto ancestral quase sempre tem MAIS conteúdo que o elemento-alvo, `exact: true` só bate no elemento certo
- Locators tipados (`getByRole`, `getByLabel`) em vez de `getByText` sempre que possível — são inerentemente mais precisos
- Escopar por tag: `page.locator("p", { hasText: "..." })` restringe a busca a um tipo de elemento

## Testando feature flags sem quebrar a suíte principal

Quando uma regra só vale em produção (`LIMITES_ATIVOS` — ver skill de desenvolvimento web), a suíte principal roda com a flag **desligada** (comportamento liberado) de propósito — não dá pra simplesmente ligar a flag pra suíte inteira, porque os testes existentes assumem acesso livre (ex.: selecionar qualquer categoria por índice, o que quebraria se categorias padrão viessem bloqueadas).

A solução: uma suíte **separada**, com seu próprio config e variável de ambiente:

```
playwright.planos.config.ts   # testMatch: "**/planos.spec.ts", porta própria (3001), env FORCAR_LIMITES_PLANO=true
playwright.config.ts          # testIgnore: "**/planos.spec.ts" (a suíte principal explicitamente ignora esse arquivo)
```

```bash
npm run test:e2e         # suíte principal, limites desligados
npm run test:e2e:planos  # suíte da feature flag, limites ligados, porta 3001
```

As duas nunca rodam ao mesmo tempo por acidente (`testIgnore`/`testMatch` são mutuamente exclusivos), e usam portas diferentes caso alguém rode as duas em paralelo mesmo assim.

## Vídeo único de demonstração vs. vídeo por teste

`npm run test:e2e` grava um `.webm` por teste (`test-results/`), útil pra debugar falha específica. Pra gerar material de demonstração (ex.: postar em rede social), um script à parte (`scripts/gravar-video-e2e.mjs`) abre **um único navegador e uma única gravação**, percorrendo manualmente os mesmos cenários da suíte em sequência — não substitui os testes automatizados, só gera o material visual. Cada execução salva com timestamp único no nome do arquivo, nunca sobrescrevendo a anterior.

## Scripts de diagnóstico pontuais (não fazem parte da suíte)

Durante o desenvolvimento, é comum precisar de um script rápido pra verificar algo específico (ex.: "essa mudança de preço está renderizando certo?") sem que isso vire um teste permanente. Convenção usada neste projeto: esses scripts vivem em `scripts/*-temp.mjs`, e são **deletados assim que cumprem o propósito** — não ficam no repositório. Só o que tem valor de regressão contínua vira `.spec.ts` de verdade em `src/e2e/`.

## Rodando a suíte todo dia (CI)

Ver [`docs/testes-diarios-ci.md`](testes-diarios-ci.md) — GitHub Actions com schedule, usando os secrets do projeto de dev/teste (nunca produção).
