import { test, expect } from "../../fixtures/fixtures";
import { RendaPage } from "../../pages/RendaPage";
import { PatrimonioPage } from "../../pages/PatrimonioPage";

test.describe("Renda", () => {
  test("editar uma renda atualiza descrição, valor e recorrência", async ({ contaNova, page }) => {
    const renda = new RendaPage(page);
    await renda.abrir();
    await renda.adicionar("Salário", "3.000,00");
    await expect(renda.linhaReceita("Salário")).toContainText("Todo mês");

    await renda.editarReceita("Salário", { descricao: "Salário CLT", valor: "3.200,00", recorrente: false });

    const item = renda.linhaReceita("Salário CLT");
    await expect(item).toContainText("R$ 3.200,00");
    await expect(item).toContainText("Só neste mês");
  });

  test("excluir uma renda remove ela e desconta do total disponível", async ({ contaNova, page }) => {
    const renda = new RendaPage(page);
    await renda.abrir();
    await renda.adicionar("Freelance", "500,00");
    await expect(page.getByText("R$ 500,00 disponíveis")).toBeVisible();

    await renda.excluirReceita("Freelance");
    await expect(renda.linhaReceita("Freelance")).not.toBeVisible();
    await expect(page.getByText("R$ 0,00 disponíveis")).toBeVisible();
  });

  test("usar o saldo de uma conta do Patrimônio preenche descrição e valor automaticamente", async ({ contaNova, page }) => {
    const patrimonio = new PatrimonioPage(page);
    await patrimonio.abrir();
    await patrimonio.criarConta("Nubank");
    await patrimonio.criarSubconta("Nubank", { nome: "Conta corrente", saldo: "1.234,56" });

    const renda = new RendaPage(page);
    await renda.abrir();
    await renda.usarSaldoDaConta("Conta corrente");

    await expect(page.locator("#descricao")).toHaveValue("Conta corrente");
    await expect(page.locator("#valor")).toHaveValue("1234,56");
  });

  test("ligar 'usar saldo do Patrimônio como renda' passa a mostrar o saldo total, e desligar volta pra soma das entradas", async ({ contaNova, page }) => {
    const patrimonio = new PatrimonioPage(page);
    await patrimonio.abrir();
    await patrimonio.criarConta("Nubank");
    await patrimonio.criarSubconta("Nubank", { nome: "Conta corrente", saldo: "2.000,00" });

    const renda = new RendaPage(page);
    await renda.abrir();
    await renda.adicionar("Salário", "3.000,00");
    await expect(page.getByText("R$ 3.000,00 disponíveis")).toBeVisible();

    await renda.alternadorPatrimonioComoRenda.click();
    await expect(page.getByText("Agora sua renda é o saldo do Patrimônio.")).toBeVisible();
    await expect(page.getByText("R$ 2.000,00 disponíveis")).toBeVisible();

    await renda.alternadorPatrimonioComoRenda.click();
    await expect(page.getByText("Renda voltou a ser a soma das entradas cadastradas.")).toBeVisible();
    await expect(page.getByText("R$ 3.000,00 disponíveis")).toBeVisible();
  });
});
