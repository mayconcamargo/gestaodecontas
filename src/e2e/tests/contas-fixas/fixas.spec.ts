import { test, expect } from "../../fixtures/fixtures";
import { LancamentosPage } from "../../pages/LancamentosPage";
import { competenciaAtual, somarMeses } from "@/lib/format";

test.describe("Contas fixas", () => {
  test("clicar em Adicionar conta fixa sem preencher os campos obrigatórios destaca em vermelho", async ({ contaNova, page }) => {
    await page.goto("/fixas");

    const descricao = page.locator("#descricao");
    const valor = page.locator("#valor");
    const categoria = page.locator("#categoria");

    await page.click('button:has-text("Adicionar conta fixa")');

    await expect(descricao).toHaveClass(/border-alerta/);
    await expect(valor).toHaveClass(/border-alerta/);
    await expect(categoria).toHaveClass(/border-alerta/);
    await expect(page.getByText("Campo obrigatório.")).toHaveCount(3);

    await descricao.fill("Aluguel");
    await valor.fill("1.200,00");
    await categoria.click();
    await page.getByRole("option", { name: "Moradia", exact: true }).click();
    await expect(descricao).not.toHaveClass(/border-alerta/);
    await expect(valor).not.toHaveClass(/border-alerta/);
    await expect(categoria).not.toHaveClass(/border-alerta/);
  });

  test("permite selecionar uma categoria e cadastrar a conta fixa", async ({ contaNova, page }) => {
    await page.goto("/fixas");

    await page.fill("#descricao", "Aluguel");
    await page.fill("#valor", "1.200,00");
    await page.fill("#dia", "10");
    await page.locator("#categoria").click();
    await page.getByRole("option", { name: "Moradia", exact: true }).click();

    await expect(page.locator("#categoria")).toContainText("Moradia");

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
    await page.locator("#categoria").click();
    await page.getByRole("option", { name: "Contas de casa", exact: true }).click();
    await page.click('button:has-text("Adicionar conta fixa")');
    await expect(page.locator("li", { hasText: "Internet" })).toBeVisible();

    await page.click('button:has-text("Gerar contas do mês")');
    await page.waitForLoadState("networkidle");

    await page.goto("/lancamentos");
    await expect(page.locator("table tbody tr")).toHaveCount(1);
    await expect(page.locator("table tbody tr").getByText("A pagar")).toBeVisible();

    await page.goto("/fixas");
    await page.click('button:has-text("Gerar contas do mês")');
    await page.waitForLoadState("networkidle");

    await page.goto("/lancamentos");
    await expect(page.locator("table tbody tr")).toHaveCount(1);
  });

  test("conta fixa parcelada gera todas as parcelas de uma vez, uma por mês, e não duplica ao rodar de novo", async ({ contaNova, page }) => {
    await page.goto("/fixas");
    await page.fill("#descricao", "Notebook financiado");
    await page.fill("#valor", "300,00");
    await page.fill("#dia", "15");
    await page.locator("#categoria").click();
    await page.getByRole("option", { name: "Contas de casa", exact: true }).click();

    await page.getByLabel("Parcelado (ex.: Compra financiada em várias vezes)").check();
    await page.fill("#parcelas-total", "3");

    await page.click('button:has-text("Adicionar conta fixa")');
    const item = page.locator("li", { hasText: "Notebook financiado" });
    await expect(item).toBeVisible();
    await expect(item).toContainText("Parcela 1/3");

    await page.click('button:has-text("Gerar contas do mês")');
    await page.waitForLoadState("networkidle");

    const mes0 = competenciaAtual();
    const mes1 = somarMeses(mes0, 1);
    const mes2 = somarMeses(mes0, 2);
    const mes3 = somarMeses(mes0, 3);

    const lancamentos = new LancamentosPage(page);

    await lancamentos.abrir(mes0);
    await expect(lancamentos.linhasTabela).toHaveCount(1);
    await expect(lancamentos.linhasTabela).toContainText("1 de 3");

    await lancamentos.abrir(mes1);
    await expect(lancamentos.linhasTabela).toHaveCount(1);
    await expect(lancamentos.linhasTabela).toContainText("2 de 3");

    await lancamentos.abrir(mes2);
    await expect(lancamentos.linhasTabela).toHaveCount(1);
    await expect(lancamentos.linhasTabela).toContainText("3 de 3");

    await lancamentos.abrir(mes3);
    await expect(page.getByText("Nenhum lançamento neste mês.")).toBeVisible();

    // Rodar de novo (em qualquer mês) não duplica as parcelas já geradas.
    await page.goto("/fixas");
    await page.click('button:has-text("Gerar contas do mês")');
    await page.waitForLoadState("networkidle");

    await lancamentos.abrir(mes0);
    await expect(lancamentos.linhasTabela).toHaveCount(1);
    await lancamentos.abrir(mes2);
    await expect(lancamentos.linhasTabela).toHaveCount(1);
  });
});
