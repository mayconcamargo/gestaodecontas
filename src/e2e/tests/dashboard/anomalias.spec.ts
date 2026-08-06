import { test, expect } from "../../fixtures/fixtures";
import { DashboardPage } from "../../pages/DashboardPage";
import { LancamentosPage } from "../../pages/LancamentosPage";
import { RendaPage } from "../../pages/RendaPage";
import { intervaloMes, somarMeses, competenciaAtual } from "@/lib/format";

test.describe("Detecção de anomalia no dashboard (integração real, via UI)", () => {
  test("sem histórico nenhum, um gasto grande no primeiro mês não gera anomalia", async ({ contaNova, page }) => {
    const lancamentos = new LancamentosPage(page);
    const dashboard = new DashboardPage(page);

    await lancamentos.abrir();
    await lancamentos.preencherLinha({ descricao: "Assinatura cara", valor: "500,00", categoriaNome: "Streaming" });
    await lancamentos.salvar();

    await dashboard.abrir();
    await expect(dashboard.alertaAnomalia("Streaming")).not.toBeVisible();
  });

  test("gasto muito acima da média histórica da categoria aparece como anomalia (com renda cadastrada)", async ({ contaNova, page }) => {
    const lancamentos = new LancamentosPage(page);
    const dashboard = new DashboardPage(page);
    const renda = new RendaPage(page);
    const mesPassado = somarMeses(competenciaAtual(), -2);
    const dataPassada = intervaloMes(mesPassado).inicio;

    await renda.abrir();
    await renda.adicionar("Salário", "5.000,00");

    // histórico: um gasto pequeno 2 meses atrás
    await lancamentos.abrir();
    await lancamentos.preencherLinha({
      descricao: "Streaming normal", valor: "20,00", categoriaNome: "Streaming", data: dataPassada,
    });
    await lancamentos.salvar();

    // mês atual: gasto muito acima do histórico na mesma categoria
    await lancamentos.abrir();
    await lancamentos.preencherLinha({ descricao: "Streaming disparado", valor: "300,00", categoriaNome: "Streaming" });
    await lancamentos.salvar();

    await dashboard.abrir();
    await expect(dashboard.alertaAnomalia("Streaming")).toBeVisible();
  });

  test("anomalia aparece mesmo sem renda cadastrada", async ({ contaNova, page }) => {
    const lancamentos = new LancamentosPage(page);
    const dashboard = new DashboardPage(page);
    const mesPassado = somarMeses(competenciaAtual(), -2);
    const dataPassada = intervaloMes(mesPassado).inicio;

    // sem passar pela página Renda de propósito
    await lancamentos.abrir();
    await lancamentos.preencherLinha({
      descricao: "Streaming normal", valor: "20,00", categoriaNome: "Streaming", data: dataPassada,
    });
    await lancamentos.salvar();

    await lancamentos.abrir();
    await lancamentos.preencherLinha({ descricao: "Streaming disparado", valor: "300,00", categoriaNome: "Streaming" });
    await lancamentos.salvar();

    await dashboard.abrir();
    await expect(dashboard.alertaAnomalia("Streaming")).toBeVisible();
    await expect(dashboard.tituloAlerta("Cadastre sua renda do mês")).toBeVisible();
  });
});
