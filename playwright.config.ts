import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./src/e2e/tests",
  fullyParallel: true,
  workers: 1,
  retries: 1,
  // Nunca apagar resultados/vídeos de execuções anteriores automaticamente.
  preserveOutput: "always",
  // Tudo que a automação gera (vídeos/traces por teste, relatório HTML) fica
  // dentro de src/e2e/ junto do resto da suíte, não solto na raiz do projeto.
  outputDir: "./src/e2e/test-results",
  reporter: [["list"], ["html", { open: "never", outputFolder: "./src/e2e/playwright-report" }]],
  use: {
    baseURL: "http://localhost:3000",
    trace: "on-first-retry",
    video: "on",
  },
  webServer: {
    command: "npm run start",
    url: "http://localhost:3000",
    reuseExistingServer: false,
    timeout: 60_000,
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
  ],
});
