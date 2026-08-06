import type { Page, APIRequestContext } from "@playwright/test";

/** Não é bem uma "página" — agrupa checagens de instalabilidade PWA (manifest, ícone, service worker). */
export class PwaHelper {
  constructor(private readonly page: Page, private readonly request: APIRequestContext) {}

  manifestLinkTag() {
    return this.page.locator('link[rel="manifest"]');
  }

  async buscarManifest() {
    const href = await this.manifestLinkTag().getAttribute("href");
    const resposta = await this.request.get(href!);
    return { status: resposta.status(), corpo: await resposta.json() };
  }

  async buscarServiceWorker() {
    return this.request.get("/sw.js");
  }
}
