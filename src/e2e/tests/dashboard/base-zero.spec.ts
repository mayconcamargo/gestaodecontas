import { test, expect } from "../../fixtures/fixtures";
import { ConfiguracoesPage } from "../../pages/ConfiguracoesPage";
import { DashboardPage } from "../../pages/DashboardPage";
import { LancamentosPage } from "../../pages/LancamentosPage";
import { RendaPage } from "../../pages/RendaPage";

test.describe("Dashboard reage ao modelo de orçamento", () => {
  test("50/30/20 (padrão) mostra o Trilho normalmente", async ({ contaNova, page }) => {
    const dashboard = new DashboardPage(page);
    await dashboard.abrir();
    await expect(page.getByText("Trilho do mês")).toBeVisible();
    await expect(page.getByText("Orçamento Base Zero", { exact: true })).not.toBeVisible();
  });

  test("Base Zero mostra a visão por categoria em vez do Trilho, com o gasto e o planejado certos", async ({ contaNova, page }) => {
    const config = new ConfiguracoesPage(page);
    const dashboard = new DashboardPage(page);
    const lancamentos = new LancamentosPage(page);
    const renda = new RendaPage(page);

    await renda.abrir();
    await renda.adicionar("Salário", "1.000,00");

    await config.abrir();
    await config.irPara("Modelos");
    await config.escolherModelo("Orçamento Base Zero");
    await config.definirMetaCategoria("Alimentação", "300,00");
    await config.salvarAlocacao();

    await lancamentos.abrir();
    await lancamentos.preencherLinha({ descricao: "Mercado", valor: "80,00", categoriaNome: "Alimentação" });
    await lancamentos.salvar();

    await dashboard.abrir();
    await expect(page.getByText("Trilho do mês")).not.toBeVisible();
    await expect(page.getByText("Orçamento Base Zero", { exact: true })).toBeVisible();
    await expect(page.getByText("Não alocado")).toBeVisible();
    // "R$ 700,00" também aparece no texto do alerta de Diagnóstico ("Faltam R$ 700,00..."),
    // então escopa pro valor numérico do cartão em si, não pra qualquer texto na página.
    await expect(page.locator("p.num", { hasText: "R$ 700,00" })).toBeVisible(); // 1.000 planejados - 300 alocados
    await expect(page.getByText("R$ 80,00 de R$ 300,00")).toBeVisible();
  });
});
