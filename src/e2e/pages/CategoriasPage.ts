import type { Page } from "@playwright/test";
import { ROTULO_BUCKET, type Bucket } from "@/lib/types";

export class CategoriasPage {
  constructor(private readonly page: Page) {}

  async abrir() {
    await this.page.goto("/categorias", { waitUntil: "networkidle" });
  }

  async criar(nome: string, bucket: Bucket) {
    await this.page.fill("#nome", nome);
    await this.page.locator("#bucket").click();
    await this.page.getByRole("option", { name: ROTULO_BUCKET[bucket], exact: true }).click();
    await this.page.click('button:has-text("Adicionar categoria")');
    await this.page.getByText("Categoria criada!").waitFor({ state: "visible" });
  }

  categoria(nome: string) {
    return this.page.getByText(nome, { exact: true }).first();
  }

  get erro() {
    return this.page.locator("form p.text-alerta").first();
  }
}
