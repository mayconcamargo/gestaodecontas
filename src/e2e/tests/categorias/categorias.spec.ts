import { test, expect } from "../../fixtures/fixtures";

test.describe("Categorias", () => {
  test("clicar em Adicionar categoria sem nome destaca o campo em vermelho", async ({ contaNova, page }) => {
    await page.goto("/categorias");

    const nome = page.locator("#nome");
    await expect(nome).not.toHaveClass(/border-alerta/);

    await page.click('button:has-text("Adicionar categoria")');

    await expect(nome).toHaveClass(/border-alerta/);
    await expect(page.getByText("Campo obrigatório.")).toBeVisible();

    await nome.fill("Farmácia");
    await expect(nome).not.toHaveClass(/border-alerta/);
  });

  test("cadastra uma categoria nova no grupo escolhido", async ({ contaNova, page }) => {
    await page.goto("/categorias");

    await page.fill("#nome", "Petshop");
    await page.locator("#bucket").click();
    await page.getByRole("option", { name: "Desejos", exact: true }).click();
    await page.click('button:has-text("Adicionar categoria")');

    await expect(page.getByText("Petshop")).toBeVisible();
  });
});
