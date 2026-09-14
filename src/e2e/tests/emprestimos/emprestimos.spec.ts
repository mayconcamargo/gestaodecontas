import { test, expect } from "../../fixtures/fixtures";
import { EmprestimosPage } from "../../pages/EmprestimosPage";

test.describe("Empréstimos", () => {
  test("clicar em Calcular Empréstimo sem preencher os campos mostra erro", async ({ contaNova, page }) => {
    const emprestimos = new EmprestimosPage(page);
    await emprestimos.abrir();

    await page.click('button:has-text("Calcular Empréstimo")');
    await expect(page.getByText("Preencha valor, data de início e prazo.")).toBeVisible();
  });

  test("simula por taxa de juros, mostra o resultado e salva na aba Empréstimos", async ({ contaNova, page }) => {
    const emprestimos = new EmprestimosPage(page);
    await emprestimos.abrir();
    await emprestimos.simularPorTaxa({
      tipo: "peguei_emprestado", nome: "Banco Exemplo", valor: "3.000,00", prazoMeses: "12", taxaMensalPct: "2",
    });

    await expect(page.getByText("Parcela mensal")).toBeVisible();
    await expect(page.getByText("Total de juros")).toBeVisible();

    await emprestimos.salvarSimulacao();

    await emprestimos.abrirAba("Empréstimos");
    const item = emprestimos.linhaEmprestimo("Banco Exemplo");
    await expect(item).toBeVisible();
    await expect(item).toContainText("Peguei emprestado");
    await expect(item).toContainText("12x");
    await expect(item).toContainText("Ativo");
    await expect(item).toContainText("0/12 parcelas pagas");
  });

  test("simula por valor de prestação desejado (calcula a taxa embutida)", async ({ contaNova, page }) => {
    const emprestimos = new EmprestimosPage(page);
    await emprestimos.abrir();

    await page.getByRole("radio", { name: "Emprestei" }).click();
    await page.fill("#emp-nome", "João");
    await page.fill("#emp-valor", "1.000,00");
    await page.fill("#emp-prazo", "10");
    await page.getByRole("radio", { name: "Definir Valor da Prestação" }).click();
    await page.fill("#emp-prestacao", "110,00");
    await page.click('button:has-text("Calcular Empréstimo")');

    await expect(page.getByText("Taxa mensal")).toBeVisible();
    await expect(page.getByText(/% ao mês/)).toBeVisible();
  });

  test("prestação baixa demais (nem sem juros fecha o prazo) mostra erro claro", async ({ contaNova, page }) => {
    const emprestimos = new EmprestimosPage(page);
    await emprestimos.abrir();

    await page.fill("#emp-nome", "Maria");
    await page.fill("#emp-valor", "1.000,00");
    await page.fill("#emp-prazo", "10");
    await page.getByRole("radio", { name: "Definir Valor da Prestação" }).click();
    await page.fill("#emp-prestacao", "50,00"); // 10x50 = 500, nem cobre o principal de 1.000
    await page.click('button:has-text("Calcular Empréstimo")');

    await expect(page.getByText(/nem sem juros/)).toBeVisible();
  });

  test("marcar uma parcela como paga em Gerenciar Pagamentos", async ({ contaNova, page }) => {
    const emprestimos = new EmprestimosPage(page);
    await emprestimos.abrir();
    await emprestimos.simularPorTaxa({
      tipo: "peguei_emprestado", nome: "Cartão Loja", valor: "500,00", prazoMeses: "3", taxaMensalPct: "1",
    });
    await emprestimos.salvarSimulacao();

    await emprestimos.abrirAba("Pagamentos");
    await emprestimos.selecionarNoGerenciarPagamentos("Cartão Loja");

    await expect(page.getByText("Parcela 1")).toBeVisible();
    await page.locator("li", { hasText: "Parcela 1" }).getByRole("button", { name: "A pagar" }).click();
    await expect(page.getByText("Parcela marcada como paga!")).toBeVisible();
    await expect(page.locator("li", { hasText: "Parcela 1" }).getByRole("button", { name: "Pago" })).toBeVisible();

    await emprestimos.abrirAba("Empréstimos");
    await expect(emprestimos.linhaEmprestimo("Cartão Loja")).toContainText("1/3 parcelas pagas");
  });

  test("encerrar e reativar um empréstimo muda o filtro em que ele aparece", async ({ contaNova, page }) => {
    const emprestimos = new EmprestimosPage(page);
    await emprestimos.abrir();
    await emprestimos.simularPorTaxa({
      tipo: "emprestei", nome: "Ana", valor: "200,00", prazoMeses: "2", taxaMensalPct: "0",
    });
    await emprestimos.salvarSimulacao();

    await emprestimos.abrirAba("Empréstimos");
    const item = emprestimos.linhaEmprestimo("Ana");
    await item.getByRole("button", { name: "Encerrar" }).click();
    await expect(page.getByText("Empréstimo encerrado.")).toBeVisible();
    await expect(emprestimos.linhaEmprestimo("Ana")).not.toBeVisible(); // saiu do filtro "Ativos" (padrão)

    await page.locator('button[aria-label="Filtrar empréstimos"]').click();
    await page.getByRole("option", { name: "Encerrados", exact: true }).click();
    await expect(emprestimos.linhaEmprestimo("Ana")).toContainText("Encerrado");

    await emprestimos.linhaEmprestimo("Ana").getByRole("button", { name: "Reativar" }).click();
    await expect(page.getByText("Empréstimo reativado!")).toBeVisible();
  });

  test("excluir um empréstimo remove ele da lista", async ({ contaNova, page }) => {
    const emprestimos = new EmprestimosPage(page);
    await emprestimos.abrir();
    await emprestimos.simularPorTaxa({
      tipo: "emprestei", nome: "Pedro", valor: "100,00", prazoMeses: "1", taxaMensalPct: "0",
    });
    await emprestimos.salvarSimulacao();

    await emprestimos.abrirAba("Empréstimos");
    await emprestimos.linhaEmprestimo("Pedro").getByRole("button", { name: "Excluir Pedro" }).click();
    await expect(page.getByText("Empréstimo excluído.")).toBeVisible();
    await expect(emprestimos.linhaEmprestimo("Pedro")).not.toBeVisible();
  });
});
