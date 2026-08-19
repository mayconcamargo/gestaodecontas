import type { Page } from "@playwright/test";

export class ImportarExtratoPage {
  constructor(private readonly page: Page) {}

  async abrir() {
    await this.page.goto("/lancamentos/importar", { waitUntil: "networkidle" });
  }

  async selecionarArquivo(nome: string, conteudo: string, mimeType = "text/csv") {
    await this.page.locator("#arquivo-extrato").setInputFiles({
      name: nome, mimeType, buffer: Buffer.from(conteudo, "utf-8"),
    });
  }

  async analisar() {
    await this.page.click('button:has-text("Analisar arquivo")');
  }

  get erro() {
    return this.page.locator("p.text-alerta").first();
  }

  get linhasRevisao() {
    // cada linha de revisão tem um checkbox "Incluir <descrição>" — conta por esse aria-label
    return this.page.locator('input[type="checkbox"][aria-label^="Incluir"]');
  }

  async selecionarCategoria(indice: number, nomeCategoria: string) {
    await this.page.locator('button[aria-label="Categoria"]').nth(indice).click();
    await this.page.getByRole("option", { name: nomeCategoria, exact: true }).click();
  }

  async desmarcarLinha(indice: number) {
    await this.linhasRevisao.nth(indice).uncheck();
  }

  async confirmar() {
    await this.page.click('button:has-text("Confirmar importação")');
  }

  get mensagemConcluido() {
    return this.page.getByText(/importado\(s\) com sucesso/);
  }
}
