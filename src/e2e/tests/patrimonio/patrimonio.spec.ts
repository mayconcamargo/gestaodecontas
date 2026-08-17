import { test, expect } from "../../fixtures/fixtures";
import { PatrimonioPage } from "../../pages/PatrimonioPage";

test.describe("Patrimônio — contas, subcontas e conta de renda", () => {
  test("cria uma conta com uma subconta e soma o saldo total", async ({ contaNova, page }) => {
    const patrimonio = new PatrimonioPage(page);
    await patrimonio.abrir();

    await patrimonio.criarConta("Nubank");
    await patrimonio.criarSubconta("Nubank", { nome: "Conta corrente", tipo: "conta_corrente", saldo: "1.500,00" });

    await expect(page.getByText("R$ 1.500,00").first()).toBeVisible();
  });

  test("editar o saldo de uma subconta atualiza o total", async ({ contaNova, page }) => {
    const patrimonio = new PatrimonioPage(page);
    await patrimonio.abrir();
    await patrimonio.criarConta("Mercado Pago");
    await patrimonio.criarSubconta("Mercado Pago", { nome: "Conta corrente", saldo: "1.000,00" });

    await patrimonio.linhaSubconta("Conta corrente").getByRole("button", { name: "Editar Conta corrente" }).click();
    const saldoInput = page.getByLabel("Saldo de Conta corrente");
    await saldoInput.fill("2.500,00");
    await page.getByRole("button", { name: "Salvar" }).click();

    await expect(page.getByText("Subconta atualizada!")).toBeVisible();
    await expect(page.getByText("R$ 2.500,00").first()).toBeVisible();
  });

  test("marcar e desmarcar uma subconta como conta de renda", async ({ contaNova, page }) => {
    const patrimonio = new PatrimonioPage(page);
    await patrimonio.abrir();
    await patrimonio.criarConta("Nubank");
    await patrimonio.criarSubconta("Nubank", { nome: "Conta corrente", saldo: "500,00" });

    await patrimonio.marcarContaRenda("Conta corrente");
    await expect(patrimonio.linhaSubconta("Conta corrente").getByText("Conta de renda", { exact: true })).toBeVisible();

    await patrimonio.linhaSubconta("Conta corrente")
      .getByRole("button", { name: "Desmarcar Conta corrente como conta de renda" }).click();
    await expect(page.getByText("Não é mais a conta de renda.")).toBeVisible();
    await expect(patrimonio.linhaSubconta("Conta corrente").getByText("Conta de renda", { exact: true })).not.toBeVisible();
  });

  test("excluir uma subconta remove ela e desconta do total", async ({ contaNova, page }) => {
    const patrimonio = new PatrimonioPage(page);
    await patrimonio.abrir();
    await patrimonio.criarConta("Nubank");
    await patrimonio.criarSubconta("Nubank", { nome: "Cofrinho", tipo: "cofrinho", saldo: "300,00" });

    await patrimonio.linhaSubconta("Cofrinho").getByRole("button", { name: "Excluir Cofrinho" }).click();
    await expect(page.getByText("Subconta excluída.")).toBeVisible();
    await expect(patrimonio.linhaSubconta("Cofrinho")).not.toBeVisible();
  });
});
