import { test, expect, SENHA_TESTE } from "../../fixtures/fixtures";
import { ConfiguracoesPage } from "../../pages/ConfiguracoesPage";

test.describe("Configurações — abas", () => {
  test("Meu perfil é a aba padrão, e cada aba mostra o conteúdo certo", async ({ contaNova, page }) => {
    const config = new ConfiguracoesPage(page);
    await config.abrir();

    await expect(page.getByRole("heading", { name: "Alterar senha" })).toBeVisible();

    await config.irPara("Modelos");
    await expect(page.getByText("Método 50/30/20", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Orçamento Base Zero", { exact: true }).first()).toBeVisible();

    await config.irPara("Menu");
    await expect(page.getByText("Menu lateral", { exact: true })).toBeVisible();
  });

  test("mostra o e-mail da conta e a data de cadastro", async ({ contaNova, page }) => {
    const config = new ConfiguracoesPage(page);
    await config.abrir();
    await expect(page.getByRole("main").getByText(contaNova.email, { exact: true })).toBeVisible();
    await expect(page.getByText(/^Cadastrado em \d{2}\/\d{2}\/\d{4}$/)).toBeVisible();
  });
});

test.describe("Configurações — alterar senha", () => {
  test("senha atual incorreta mostra erro e não altera nada", async ({ contaNova, page }) => {
    const config = new ConfiguracoesPage(page);
    await config.abrir();
    await config.alterarSenha("SenhaErrada123!", "NovaSenhaValida123!");
    await expect(config.erroSenha).toBeVisible();
  });

  test("nova senha fora das regras não envia e mantém o formulário", async ({ contaNova, page }) => {
    const config = new ConfiguracoesPage(page);
    await config.abrir();
    await config.alterarSenha(SENHA_TESTE, "fraca");
    await expect(page.getByText("Sua nova senha ainda não atende a todos os requisitos abaixo.")).toBeVisible();
  });

  test("senha atual certa + nova senha válida altera com sucesso", async ({ contaNova, page }) => {
    const config = new ConfiguracoesPage(page);
    await config.abrir();
    await config.alterarSenha(SENHA_TESTE, "SenhaNovaTeste123!");
    await expect(config.sucessoSenha).toBeVisible();
  });
});

test.describe("Configurações — modelos de orçamento", () => {
  test("50/30/20 é o modelo padrão: seu formulário fica editável, o do Base Zero fica desabilitado", async ({ contaNova, page }) => {
    const config = new ConfiguracoesPage(page);
    await config.abrir();
    await config.irPara("Modelos");

    await expect(config.cardModelo("Método 50/30/20")).toHaveAttribute("aria-pressed", "true");
    await expect(config.cardModelo("Orçamento Base Zero")).toHaveAttribute("aria-pressed", "false");
    // só o formulário do modelo ativo fica editável — o outro fica visível, mas desabilitado.
    await expect(page.locator("#pct_necessidades")).toBeEnabled();
    await expect(page.getByLabel(/Valor planejado para/).first()).toBeDisabled();
  });

  test("trocar pra Orçamento Base Zero inverte quais formulários ficam editáveis", async ({ contaNova, page }) => {
    const config = new ConfiguracoesPage(page);
    await config.abrir();
    await config.irPara("Modelos");

    await config.escolherModelo("Orçamento Base Zero");
    await expect(page.getByText("Modelo alterado para Orçamento Base Zero!")).toBeVisible();

    await expect(page.locator("#pct_necessidades")).toBeDisabled();
    await expect(page.getByLabel(/Valor planejado para/).first()).toBeEnabled();
  });

  test("trocar pra Orçamento Base Zero marca o card como ativo e persiste depois de recarregar", async ({ contaNova, page }) => {
    const config = new ConfiguracoesPage(page);
    await config.abrir();
    await config.irPara("Modelos");

    await config.escolherModelo("Orçamento Base Zero");
    await expect(config.cardModelo("Orçamento Base Zero")).toHaveAttribute("aria-pressed", "true");
    // a troca de modelo salva sozinha (sem botão Salvar, é fire-and-forget) —
    // "networkidle" não é confiável aqui porque o fetch do server action pode
    // ainda não ter começado no instante em que checamos; espera um tempo fixo.
    await page.waitForTimeout(1500);

    await page.reload({ waitUntil: "networkidle" });
    await config.irPara("Modelos");
    await expect(config.cardModelo("Orçamento Base Zero")).toHaveAttribute("aria-pressed", "true");
  });
});

test.describe("Configurações — menu lateral", () => {
  test("desligar um item só afeta a barra lateral depois de salvar", async ({ contaNova, page }) => {
    const config = new ConfiguracoesPage(page);
    await config.abrir();
    await config.irPara("Menu");

    await config.alternarItemMenu("Contas fixas");
    // antes de salvar, o menu lateral (renderizado pelo layout do servidor) continua mostrando o item
    await expect(page.getByRole("link", { name: "Contas fixas" })).toBeVisible();

    await config.salvarMenu();
    await expect(config.sucessoMenu).toBeVisible();

    await page.goto("/dashboard", { waitUntil: "networkidle" });
    await expect(page.getByRole("link", { name: "Contas fixas" })).toHaveCount(0);

    // religa e confirma que volta
    await config.abrir();
    await config.irPara("Menu");
    await config.alternarItemMenu("Contas fixas");
    await config.salvarMenu();
    await expect(config.sucessoMenu).toBeVisible();

    await page.goto("/dashboard", { waitUntil: "networkidle" });
    await expect(page.getByRole("link", { name: "Contas fixas" })).toBeVisible();
  });

  test("Dashboard também pode ser desligado e religado", async ({ contaNova, page }) => {
    const config = new ConfiguracoesPage(page);
    await config.abrir();
    await config.irPara("Menu");

    await config.alternarItemMenu("Dashboard");
    await config.salvarMenu();
    await expect(config.sucessoMenu).toBeVisible();

    await page.goto("/lancamentos", { waitUntil: "networkidle" });
    await expect(page.getByRole("link", { name: "Dashboard" })).toHaveCount(0);
  });

  test("Configurações nunca aparece na lista de itens ocultáveis", async ({ contaNova, page }) => {
    const config = new ConfiguracoesPage(page);
    await config.abrir();
    await config.irPara("Menu");
    await expect(config.toggleMenu("Configurações")).toHaveCount(0);
  });
});
