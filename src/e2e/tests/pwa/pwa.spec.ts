import { test, expect } from "@playwright/test";
import { PwaHelper } from "../../pages/PwaHelper";

// Checagens de instalabilidade — não precisam de conta logada, o manifest e
// o service worker valem pro app inteiro (inclusive páginas públicas).
test.describe("PWA — instalabilidade", () => {
  test("página pública tem link de manifest, e o manifest é válido", async ({ page, request }) => {
    await page.goto("/entrar", { waitUntil: "networkidle" });
    const pwa = new PwaHelper(page, request);

    await expect(pwa.manifestLinkTag()).toHaveAttribute("href", /manifest\.webmanifest$/);

    const { status, corpo } = await pwa.buscarManifest();
    expect(status).toBe(200);
    expect(corpo.name).toBe("CamFinx — Finanças Pessoais");
    expect(corpo.short_name).toBe("CamFinx");
    expect(corpo.display).toBe("standalone");
    expect(corpo.start_url).toBe("/dashboard");
    expect(Array.isArray(corpo.icons)).toBe(true);
    expect(corpo.icons.length).toBeGreaterThan(0);
  });

  test("service worker é servido e responde 200", async ({ page, request }) => {
    await page.goto("/entrar", { waitUntil: "networkidle" });
    const pwa = new PwaHelper(page, request);

    const resposta = await pwa.buscarServiceWorker();
    expect(resposta.status()).toBe(200);
  });

  test("service worker registra sozinho ao carregar a página (sem erro no console)", async ({ page }) => {
    const errosConsole: string[] = [];
    page.on("console", (msg) => { if (msg.type() === "error") errosConsole.push(msg.text()); });

    await page.goto("/entrar", { waitUntil: "networkidle" });

    // o componente cliente registra no useEffect — dá um instante pra promise resolver
    // antes de checar (registro em si é assíncrono, "networkidle" não espera por ele).
    await page.waitForFunction(
      async () => (await navigator.serviceWorker.getRegistrations()).length > 0,
      { timeout: 8000 }
    );

    const registros = await page.evaluate(async () =>
      (await navigator.serviceWorker.getRegistrations()).map((r) => r.active?.scriptURL ?? r.installing?.scriptURL)
    );
    expect(registros.some((url) => url?.endsWith("/sw.js"))).toBe(true);
    expect(errosConsole.filter((e) => e.toLowerCase().includes("service worker"))).toHaveLength(0);
  });

  test("meta tags de app instalável (theme-color, mobile-web-app-capable) estão presentes", async ({ page }) => {
    await page.goto("/entrar", { waitUntil: "networkidle" });
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#10233A");
    // Next 16 gera o nome moderno (sem prefixo "apple-") quando appleWebApp.capable é true.
    await expect(page.locator('meta[name="mobile-web-app-capable"]')).toHaveAttribute("content", "yes");
    await expect(page.locator('meta[name="apple-mobile-web-app-title"]')).toHaveAttribute("content", "CamFinx");
  });
});
