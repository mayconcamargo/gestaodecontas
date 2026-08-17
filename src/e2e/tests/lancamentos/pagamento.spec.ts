import { test, expect } from "../../fixtures/fixtures";
import { LancamentosPage } from "../../pages/LancamentosPage";
import { PatrimonioPage } from "../../pages/PatrimonioPage";

/**
 * Cobre a automação de saldo do diálogo "Marcar como pago" (débito/crédito) —
 * a parte mais sensível a bug real (mexe em dinheiro), por isso testada via
 * UI de ponta a ponta em vez de só unitária.
 */
test.describe("Diálogo de pagamento — débito/crédito atualiza o saldo em Patrimônio", () => {
  test("débito debita a conta de renda", async ({ contaNova, page }) => {
    const patrimonio = new PatrimonioPage(page);
    await patrimonio.abrir();
    await patrimonio.criarConta("Nubank");
    await patrimonio.criarSubconta("Nubank", { nome: "Conta corrente", saldo: "1.000,00" });
    await patrimonio.marcarContaRenda("Conta corrente");

    const lancamentos = new LancamentosPage(page);
    await lancamentos.abrir();
    await page.locator('button[aria-label="Situação"]').first().click(); // vira "A pagar"
    await lancamentos.preencherLinha({ descricao: "Mercado", valor: "150,00", categoriaNome: "Alimentação" });
    await lancamentos.salvar();

    await page.getByRole("button", { name: "A pagar" }).click();
    await expect(page.getByRole("heading", { name: "Marcar como pago" })).toBeVisible();
    await expect(page.getByText("Sai de Conta corrente.")).toBeVisible();
    await page.getByRole("button", { name: "Confirmar pagamento" }).click();
    await expect(page.getByRole("button", { name: "Pago" })).toBeVisible();

    await patrimonio.abrir();
    await expect(page.getByText("R$ 850,00").first()).toBeVisible();
  });

  test("crédito credita a conta escolhida (transferência/investimento)", async ({ contaNova, page }) => {
    const patrimonio = new PatrimonioPage(page);
    await patrimonio.abrir();
    await patrimonio.criarConta("Nubank");
    await patrimonio.criarSubconta("Nubank", { nome: "Conta corrente", saldo: "1.000,00" });
    await patrimonio.criarSubconta("Nubank", { nome: "Reserva CDB", tipo: "investimento", saldo: "0,00" });
    await patrimonio.marcarContaRenda("Conta corrente");

    const lancamentos = new LancamentosPage(page);
    await lancamentos.abrir();
    await page.locator('button[aria-label="Situação"]').first().click();
    await lancamentos.preencherLinha({ descricao: "Aplicação mensal", valor: "200,00", categoriaNome: "Investimentos" });
    await lancamentos.salvar();

    await page.getByRole("button", { name: "A pagar" }).click();
    await page.getByRole("radio", { name: /Crédito/ }).click();
    await page.locator('select[aria-label="Crédito"]').selectOption({ label: "Reserva CDB" });
    await page.getByRole("button", { name: "Confirmar pagamento" }).click();
    await expect(page.getByRole("button", { name: "Pago" })).toBeVisible();

    await patrimonio.abrir();
    await expect(page.getByText("R$ 800,00").first()).toBeVisible(); // 1.000 - 200
    await expect(page.getByText("R$ 200,00").first()).toBeVisible(); // 0 + 200
  });

  test("desmarcar como pago reverte o saldo debitado", async ({ contaNova, page }) => {
    const patrimonio = new PatrimonioPage(page);
    await patrimonio.abrir();
    await patrimonio.criarConta("Nubank");
    await patrimonio.criarSubconta("Nubank", { nome: "Conta corrente", saldo: "500,00" });
    await patrimonio.marcarContaRenda("Conta corrente");

    const lancamentos = new LancamentosPage(page);
    await lancamentos.abrir();
    await page.locator('button[aria-label="Situação"]').first().click();
    await lancamentos.preencherLinha({ descricao: "Farmácia", valor: "100,00", categoriaNome: "Saúde" });
    await lancamentos.salvar();

    await page.getByRole("button", { name: "A pagar" }).click();
    await page.getByRole("button", { name: "Confirmar pagamento" }).click();
    await expect(page.getByRole("button", { name: "Pago" })).toBeVisible();

    await patrimonio.abrir();
    await expect(page.getByText("R$ 400,00").first()).toBeVisible();

    await lancamentos.abrir();
    await page.getByRole("button", { name: "Pago" }).click(); // volta pra "a pagar" sem diálogo
    await expect(page.getByRole("button", { name: "A pagar" })).toBeVisible();

    await patrimonio.abrir();
    await expect(page.getByText("R$ 500,00").first()).toBeVisible();
  });

  test("sem conta de renda marcada, o diálogo cai no modo livre (dois seletores)", async ({ contaNova, page }) => {
    const patrimonio = new PatrimonioPage(page);
    await patrimonio.abrir();
    await patrimonio.criarConta("Nubank");
    await patrimonio.criarSubconta("Nubank", { nome: "Conta corrente", saldo: "300,00" });

    const lancamentos = new LancamentosPage(page);
    await lancamentos.abrir();
    await page.locator('button[aria-label="Situação"]').first().click();
    await lancamentos.preencherLinha({ descricao: "Uber", valor: "50,00", categoriaNome: "Transporte" });
    await lancamentos.salvar();

    await page.getByRole("button", { name: "A pagar" }).click();
    await expect(page.getByText(/ainda não marcou uma conta de renda/)).toBeVisible();
    await page.locator('select[aria-label="Débito"]').selectOption({ label: "Conta corrente" });
    await page.getByRole("button", { name: "Confirmar pagamento" }).click();
    await expect(page.getByRole("button", { name: "Pago" })).toBeVisible();

    await patrimonio.abrir();
    await expect(page.getByText("R$ 250,00").first()).toBeVisible();
  });
});
