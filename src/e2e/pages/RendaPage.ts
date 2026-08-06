import type { Page } from "@playwright/test";

export class RendaPage {
  constructor(private readonly page: Page) {}

  async abrir(mes?: string) {
    const url = mes ? `/renda?mes=${mes}` : "/renda";
    await this.page.goto(url, { waitUntil: "networkidle" });
  }

  async adicionar(descricao: string, valor: string) {
    await this.page.fill("#descricao", descricao);
    await this.page.fill("#valor", valor);
    await this.page.click('button:has-text("Adicionar renda")');
  }
}
