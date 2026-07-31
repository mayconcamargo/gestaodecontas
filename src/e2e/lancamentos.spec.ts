import { test, expect } from "./fixtures";

test.describe("Lançamentos e renda — parser de valores em formato brasileiro", () => {
  test("aceita milhar com ponto e decimal com vírgula (1.500,00)", async ({ contaNova, page }) => {
    await page.goto("/renda");
    await page.fill("#descricao", "Salário");
    await page.fill("#valor", "3.500,00");
    await page.click('button:has-text("Adicionar renda")');
    await expect(page.getByText("R$ 3.500,00 disponíveis")).toBeVisible();

    await page.goto("/lancamentos");
    await page.fill('input[aria-label="Descrição"]', "Aluguel");
    await page.fill('input[aria-label="Valor"]', "1.500,00");
    await page.locator('select[aria-label="Categoria"]').selectOption({ index: 1 });
    await page.click('button:has-text("Salvar 1 lançamento")');

    await expect(page.getByText("lançamento(s) salvos")).toBeVisible();
    await expect(page.locator("table tbody tr").first()).toContainText("R$ 1.500,00");

    await page.goto("/dashboard");
    await expect(page.getByText("Gasto no mês: R$ 1.500,00")).toBeVisible();
    await expect(page.getByText("Sobra: R$ 2.000,00")).toBeVisible();
  });

  test("lançar em lote soma o total da remessa corretamente", async ({ contaNova, page }) => {
    await page.goto("/lancamentos");

    await page.fill('input[aria-label="Descrição"]', "Mercado");
    await page.fill('input[aria-label="Valor"]', "250,50");
    await page.locator('select[aria-label="Categoria"]').first().selectOption({ index: 1 });

    await page.click('button:has-text("Adicionar linha")');
    const linhas = page.locator('input[aria-label="Descrição"]');
    await linhas.nth(1).fill("Farmácia");
    await page.locator('input[aria-label="Valor"]').nth(1).fill("89,90");
    await page.locator('select[aria-label="Categoria"]').nth(1).selectOption({ index: 1 });

    await expect(page.getByText("R$ 340,40")).toBeVisible();

    await page.click('button:has-text("Salvar 2 lançamentos")');
    await expect(page.getByText("2 lançamento(s) salvos")).toBeVisible();
  });
});
