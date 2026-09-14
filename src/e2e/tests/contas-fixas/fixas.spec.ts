import { test, expect } from "../../fixtures/fixtures";
import { FixasPage } from "../../pages/FixasPage";
import { LancamentosPage } from "../../pages/LancamentosPage";
import { competenciaAtual, somarMeses } from "@/lib/format";

test.describe("Contas fixas", () => {
  test("clicar em Adicionar conta fixa sem preencher os campos obrigatórios destaca em vermelho", async ({ contaNova, page }) => {
    const fixas = new FixasPage(page);
    await fixas.abrir();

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
    const fixas = new FixasPage(page);
    await fixas.abrir();
    await fixas.criarFixa({ descricao: "Aluguel", valor: "1.200,00", dia: "10", categoria: "Moradia" });

    const item = fixas.linhaFixa("Aluguel");
    await expect(item).toBeVisible();
    await expect(item).toContainText("Dia 10");
    await expect(item).toContainText("R$ 1.200,00");
  });

  test("gerar contas do mês cria o lançamento como 'A pagar' e não duplica ao rodar de novo", async ({ contaNova, page }) => {
    const fixas = new FixasPage(page);
    const lancamentos = new LancamentosPage(page);
    const mes = competenciaAtual();

    await fixas.abrir(mes);
    await fixas.criarFixa({ descricao: "Internet", valor: "120,00", dia: "5", categoria: "Contas de casa" });
    await expect(fixas.linhaFixa("Internet")).toBeVisible();

    await fixas.gerarContasDoMes();

    await lancamentos.abrir(mes);
    await expect(lancamentos.linhasTabela).toHaveCount(1);
    await expect(lancamentos.linhasTabela.getByText("A pagar")).toBeVisible();

    await fixas.abrir(mes);
    await fixas.gerarContasDoMes();

    await lancamentos.abrir(mes);
    await expect(lancamentos.linhasTabela).toHaveCount(1);
  });

  test("marcar Parcelado desmarca Contrato com prazo, e vice-versa", async ({ contaNova, page }) => {
    const fixas = new FixasPage(page);
    await fixas.abrir();

    const parcelado = page.getByLabel("Parcelado (ex.: Compra financiada em várias vezes)");
    const contrato = page.getByLabel("Contrato com prazo (ex.: Aluguel de 12 meses)");

    await parcelado.check();
    await expect(parcelado).toBeChecked();
    await expect(contrato).toBeDisabled();

    await parcelado.uncheck();
    await contrato.check();
    await expect(contrato).toBeChecked();
    await expect(parcelado).toBeDisabled();
  });

  test("conta fixa parcelada gera todas as parcelas de uma vez, uma por mês, e não duplica ao rodar de novo", async ({ contaNova, page }) => {
    const fixas = new FixasPage(page);
    const lancamentos = new LancamentosPage(page);

    await fixas.abrir();
    await fixas.criarFixa({
      descricao: "Notebook financiado", valor: "300,00", dia: "15", categoria: "Contas de casa",
      parcelado: { total: "3" },
    });

    const item = fixas.linhaFixa("Notebook financiado");
    await expect(item).toBeVisible();
    await expect(item).toContainText("Parcela 1/3");

    await fixas.gerarContasDoMes();

    const mes0 = competenciaAtual();
    const mes1 = somarMeses(mes0, 1);
    const mes2 = somarMeses(mes0, 2);
    const mes3 = somarMeses(mes0, 3);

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
    await fixas.abrir();
    await fixas.gerarContasDoMes();

    await lancamentos.abrir(mes0);
    await expect(lancamentos.linhasTabela).toHaveCount(1);
    await lancamentos.abrir(mes2);
    await expect(lancamentos.linhasTabela).toHaveCount(1);
  });

  test("contrato com prazo para de gerar sozinho depois do limite de meses, e mostra Encerrado", async ({ contaNova, page }) => {
    const fixas = new FixasPage(page);
    const lancamentos = new LancamentosPage(page);
    const mes0 = competenciaAtual();
    const mes1 = somarMeses(mes0, 1);
    const mes2 = somarMeses(mes0, 2);

    await fixas.abrir(mes0);
    await fixas.criarFixa({
      descricao: "Internet com contrato", valor: "100,00", dia: "10", categoria: "Contas de casa",
      limitado: { ocorrencias: "2" },
    });
    await expect(fixas.linhaFixa("Internet com contrato")).toContainText("Contrato: 0/2");

    await fixas.gerarContasDoMes();
    await expect(fixas.linhaFixa("Internet com contrato")).toContainText("Contrato: 1/2");
    await expect(fixas.linhaFixa("Internet com contrato")).not.toContainText("Encerrado");

    await lancamentos.abrir(mes0);
    await expect(lancamentos.linhasTabela).toHaveCount(1);

    // Rodar de novo no mesmo mês não duplica.
    await fixas.abrir(mes0);
    await fixas.gerarContasDoMes();
    await lancamentos.abrir(mes0);
    await expect(lancamentos.linhasTabela).toHaveCount(1);

    // Mês seguinte: atinge o limite (2/2) e mostra "Encerrado".
    await fixas.abrir(mes1);
    await fixas.gerarContasDoMes();
    await expect(fixas.linhaFixa("Internet com contrato")).toContainText("Contrato: 2/2");
    await expect(fixas.linhaFixa("Internet com contrato")).toContainText("Encerrado");

    await lancamentos.abrir(mes1);
    await expect(lancamentos.linhasTabela).toHaveCount(1);

    // Um terceiro mês, depois do limite: não gera mais nada.
    await fixas.abrir(mes2);
    await fixas.gerarContasDoMes();
    await lancamentos.abrir(mes2);
    await expect(page.getByText("Nenhum lançamento neste mês.")).toBeVisible();
  });
});
