import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "online.camfinx.app",
  appName: "CamFinx",
  webDir: "public",
  server: {
    // App dinâmico (Server Actions, sessão via cookie) — em teste local
    // aponta pro dev server (via `adb reverse tcp:3000 tcp:3000`), mesmo
    // padrão da web. Pra build de loja de verdade, trocar pra
    // "https://www.camfinx.online" (produção já publicada).
    url: "http://localhost:3000",
    androidScheme: "http",
    cleartext: true,
  },
};

export default config;
