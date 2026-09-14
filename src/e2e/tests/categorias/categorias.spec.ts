import { test, expect } from "../../fixtures/fixtures";
import { CategoriasPage } from "../../pages/CategoriasPage";

test.describe("Categorias", () => {
  test("clicar em Adicionar categoria sem nome destaca o campo em vermelho", async ({ contaNova, page }) => {
    const categorias = new CategoriasPage(page);
    await categorias.abrir();

    const nome = page.locator("#nome");
    await expect(nome).not.toHaveClass(/border-alerta/);

    await page.click('button:has-text("Adicionar categoria")');

    await expect(nome).toHaveClass(/border-alerta/);
    await expect(page.getByText("Campo obrigatório.")).toBeVisible();

    await nome.fill("Farmácia");
    await expect(nome).not.toHaveClass(/border-alerta/);
  });

  test("cadastra uma categoria nova no grupo escolhido", async ({ contaNova, page }) => {
    const categorias = new CategoriasPage(page);
    await categorias.abrir();
    await categorias.criar("Petshop", "desejo");

    await expect(categorias.categoria("Petshop")).toBeVisible();
  });
});
