import type { Page } from "@playwright/test";
import type { Bucket } from "@/lib/types";

export class CategoriasPage {
  constructor(private readonly page: Page) {}

  async abrir() {
    await this.page.goto("/categorias", { waitUntil: "networkidle" });
  }

  async criar(nome: string, bucket: Bucket) {
    await this.page.fill("#nome", nome);
    await this.page.selectOption("#bucket", bucket);
    await this.page.click('button:has-text("Adicionar categoria")');
  }

  categoria(nome: string) {
    return this.page.getByText(nome, { exact: true }).first();
  }

  get erro() {
    return this.page.locator("form p.text-alerta").first();
  }
}
