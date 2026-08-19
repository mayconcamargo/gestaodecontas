import { test, expect } from "../../fixtures/fixtures";

test.describe("Lançamentos e renda — parser de valores em formato brasileiro", () => {
  test("em Renda, clicar em Adicionar sem preencher destaca descrição e valor em vermelho", async ({ contaNova, page }) => {
    await page.goto("/renda");

    const descricao = page.locator("#descricao");
    const valor = page.locator("#valor");

    await page.click('button:has-text("Adicionar renda")');

    await expect(descricao).toHaveClass(/border-alerta/);
    await expect(valor).toHaveClass(/border-alerta/);
    await expect(page.getByText("Campo obrigatório.")).toHaveCount(2);

    await descricao.fill("Salário");
    await valor.fill("3.500,00");
    await expect(descricao).not.toHaveClass(/border-alerta/);
    await expect(valor).not.toHaveClass(/border-alerta/);
  });

  test("aceita milhar com ponto e decimal com vírgula (1.500,00)", async ({ contaNova, page }) => {
    await page.goto("/renda");
    await page.fill("#descricao", "Salário");
    await page.fill("#valor", "3.500,00");
    await page.click('button:has-text("Adicionar renda")');
    await expect(page.getByText("R$ 3.500,00 disponíveis")).toBeVisible();

    await page.goto("/lancamentos");
    await page.fill('input[aria-label="Descrição"]', "Aluguel");
    await page.fill('input[aria-label="Valor"]', "1.500,00");
    await page.locator('button[aria-label="Categoria"]').click();
    await page.getByRole("option", { name: "Moradia", exact: true }).click();
    await page.click('button:has-text("Salvar")');

    await expect(page.getByText("lançamento(s) criado(s)")).toBeVisible();
    await expect(page.locator("table tbody tr").first()).toContainText("R$ 1.500,00");

    await page.goto("/dashboard");
    await expect(page.getByText("Gasto no mês: R$ 1.500,00")).toBeVisible();
    await expect(page.getByText("Sobra: R$ 2.000,00")).toBeVisible();
  });

  test("lançar em lote soma o total da remessa corretamente", async ({ contaNova, page }) => {
    await page.goto("/lancamentos");

    await page.fill('input[aria-label="Descrição"]', "Mercado");
    await page.fill('input[aria-label="Valor"]', "250,50");
    await page.locator('button[aria-label="Categoria"]').first().click();
    await page.getByRole("option", { name: "Moradia", exact: true }).click();

    await page.click('button:has-text("Adicionar linha")');
    const linhas = page.locator('input[aria-label="Descrição"]');
    await linhas.nth(1).fill("Farmácia");
    await page.locator('input[aria-label="Valor"]').nth(1).fill("89,90");
    await page.locator('button[aria-label="Categoria"]').nth(1).click();
    await page.getByRole("option", { name: "Moradia", exact: true }).click();

    await expect(page.getByText("R$ 340,40")).toBeVisible();

    await page.click('button:has-text("Salvar")');
    await expect(page.getByText("2 lançamento(s) criado(s)")).toBeVisible();
  });

  test("clicar em Salvar sem preencher descrição, valor e categoria destaca os campos em vermelho", async ({ contaNova, page }) => {
    await page.goto("/lancamentos");

    const descricao = page.locator('input[aria-label="Descrição"]');
    const valor = page.locator('input[aria-label="Valor"]');
    const categoria = page.locator('button[aria-label="Categoria"]');

    await expect(descricao).not.toHaveClass(/border-alerta/);
    await expect(valor).not.toHaveClass(/border-alerta/);
    await expect(categoria).not.toHaveClass(/border-alerta/);

    await page.click('button:has-text("Salvar")');

    await expect(descricao).toHaveClass(/border-alerta/);
    await expect(valor).toHaveClass(/border-alerta/);
    await expect(categoria).toHaveClass(/border-alerta/);
    await expect(page.getByText("Campo obrigatório.")).toHaveCount(3);

    await descricao.fill("Aluguel");
    await valor.fill("100,00");
    await categoria.click();
    await page.getByRole("option", { name: "Moradia", exact: true }).click();
    await expect(descricao).not.toHaveClass(/border-alerta/);
    await expect(valor).not.toHaveClass(/border-alerta/);
    await expect(categoria).not.toHaveClass(/border-alerta/);
  });
});
