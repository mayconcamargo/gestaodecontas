import type { Page } from "@playwright/test";

export class NotasFiscaisPage {
  constructor(private readonly page: Page) {}

  async abrir() {
    await this.page.goto("/notas-fiscais", { waitUntil: "networkidle" });
  }

  async abrirModal() {
    await this.page.click('button:has-text("Importar Nota Fiscal")');
  }

  get modal() {
    return this.page.getByRole("heading", { name: "Importar Nota Fiscal" });
  }

  async enviarArquivo(nome: string, conteudo: string) {
    await this.page.locator("#arquivo-nota").setInputFiles({
      name: nome, mimeType: "application/pdf", buffer: Buffer.from(conteudo, "utf-8"),
    });
    await this.page.click('button:has-text("Processar")');
  }
}
