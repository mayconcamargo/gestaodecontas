import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./src/e2e",
  // planos.spec.ts só faz sentido com os limites do plano grátis forçados
  // (FORCAR_LIMITES_PLANO=true) — roda em suíte própria, ver
  // playwright.planos.config.ts / npm run test:e2e:planos.
  testIgnore: "planos.spec.ts",
  fullyParallel: true,
  workers: 1,
  retries: 1,
  // Nunca apagar resultados/vídeos de execuções anteriores automaticamente.
  preserveOutput: "always",
  reporter: [["list"], ["html", { open: "never" }]],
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
