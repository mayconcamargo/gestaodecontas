import { test, expect } from "./fixtures";

test.describe("Contas fixas", () => {
  test("permite selecionar uma categoria e cadastrar a conta fixa", async ({ contaNova, page }) => {
    await page.goto("/fixas");

    await page.fill("#descricao", "Aluguel");
    await page.fill("#valor", "1.200,00");
    await page.fill("#dia", "10");
    await page.selectOption("#categoria", { label: "Moradia" });

    await expect(page.locator("#categoria")).toHaveValue(/.+/);

    await page.click('button:has-text("Adicionar conta fixa")');

    const item = page.locator("li", { hasText: "Aluguel" });
    await expect(item).toBeVisible();
    await expect(item).toContainText("Dia 10");
    await expect(item).toContainText("R$ 1.200,00");
  });

  test("gerar contas do mês cria o lançamento como 'A pagar' e não duplica ao rodar de novo", async ({ contaNova, page }) => {
    await page.goto("/fixas");
    await page.fill("#descricao", "Internet");
    await page.fill("#valor", "120,00");
    await page.fill("#dia", "5");
    await page.selectOption("#categoria", { label: "Contas de casa" });
    await page.click('button:has-text("Adicionar conta fixa")');
    await expect(page.locator("li", { hasText: "Internet" })).toBeVisible();

    await page.click('button:has-text("Gerar contas do mês")');
    await page.waitForLoadState("networkidle");

    await page.goto("/lancamentos");
    await expect(page.locator("table tbody tr")).toHaveCount(1);
    await expect(page.getByText("A pagar")).toBeVisible();

    await page.goto("/fixas");
    await page.click('button:has-text("Gerar contas do mês")');
    await page.waitForLoadState("networkidle");

    await page.goto("/lancamentos");
    await expect(page.locator("table tbody tr")).toHaveCount(1);
  });
});
