import { defineConfig, devices } from "@playwright/test";

// O `next start` (webServer abaixo) carrega .env.local sozinho, mas o
// processo do Playwright (que roda planos.spec.ts diretamente em Node, pra
// acessar a service role e simular trial vencido) não — precisa carregar
// aqui também.
process.loadEnvFile(".env.local");

// Suíte separada pra testar o gate de acesso (trial de 30 dias + assinatura
// mensal/anual). Roda numa porta própria (3001) com FORCAR_LIMITES_PLANO=true,
// pra não interferir com a suíte principal (playwright.config.ts), que testa
// tudo com o bloqueio desligado — ver BLOQUEIO_ATIVO em src/lib/planos.ts.
export default defineConfig({
  testDir: "./src/e2e/tests",
  testMatch: "**/planos.spec.ts",
  fullyParallel: false,
  workers: 1,
  retries: 1,
  preserveOutput: "always",
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report-planos" }]],
  use: {
    baseURL: "http://localhost:3001",
    trace: "on-first-retry",
    video: "on",
  },
  webServer: {
    command: "npm run start -- -p 3001",
    url: "http://localhost:3001",
    reuseExistingServer: false,
    timeout: 60_000,
    env: { FORCAR_LIMITES_PLANO: "true" },
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
  ],
});
