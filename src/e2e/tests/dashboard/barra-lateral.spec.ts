import { test, expect } from "../../fixtures/fixtures";

test.describe("Barra lateral — recolher/expandir", () => {
  test("recolhe, some o texto dos itens, e o estado se mantém ao navegar", async ({ contaNova, page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/dashboard");

    const aside = page.locator("aside");
    const larguraAntes = (await aside.boundingBox())!.width;

    await page.getByRole("button", { name: "Recolher barra lateral" }).click();
    await expect(page.getByText("Lançamentos", { exact: true })).toBeHidden();

    await expect(async () => {
      const larguraDepois = (await aside.boundingBox())!.width;
      expect(larguraDepois).toBeLessThan(larguraAntes);
    }).toPass({ timeout: 2000 });

    // navega pra outra página — o estado recolhido deve continuar
    await page.getByRole("link", { name: "Configurações" }).click();
    await expect(page).toHaveURL(/\/configuracoes$/);
    await expect(page.getByRole("button", { name: "Expandir barra lateral" })).toBeVisible();

    // expande de volta
    await page.getByRole("button", { name: "Expandir barra lateral" }).click();
    await expect(page.getByText("Lançamentos", { exact: true })).toBeVisible();
  });

  test("o botão de recolher não colide com a aba \"Menu\" de Configurações", async ({ contaNova, page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/configuracoes");
    await page.getByRole("button", { name: "Menu", exact: true }).click();
    await expect(page.getByText("Menu lateral", { exact: true })).toBeVisible();
  });
});
