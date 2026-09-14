import { test, expect } from "../../fixtures/fixtures";

// O diálogo "Últimas atualizações" (abre sozinho numa conta nova e é
// confirmado por fecharDialogoNovidadesSeAberto em toda `contaNova`) já é
// exercitado implicitamente por toda a suíte — se "Confirmar leitura"
// quebrasse, praticamente todo teste falharia (o backdrop bloqueia clique
// em qualquer coisa atrás dele). Aqui cobrimos só o que não tem essa rede
// de segurança: o histórico completo aberto pelo sino, o Manual e a ajuda
// contextual por tela.
test.describe("Manual, ajuda contextual e histórico de novidades", () => {
  test("o sino no topo abre o histórico completo de atualizações", async ({ contaNova, page }) => {
    await page.goto("/dashboard");
    await page.getByRole("button", { name: "Ver atualizações do sistema" }).click();

    await expect(page.getByRole("heading", { name: "Todas as atualizações" })).toBeVisible();
    await expect(page.getByText("CamFinx é grátis")).toBeVisible();

    await page.getByRole("button", { name: "Fechar" }).click();
    await expect(page.getByRole("heading", { name: "Todas as atualizações" })).not.toBeVisible();
  });

  test("Manual lista as seções e permite avaliar uma tela com as carinhas", async ({ contaNova, page }) => {
    await page.goto("/ajuda", { waitUntil: "networkidle" });

    await expect(page.locator("#dashboard").getByRole("heading", { name: "Dashboard" })).toBeVisible();
    await expect(page.locator("#lancamentos").getByRole("heading", { name: "Lançamentos" })).toBeVisible();

    const feedback = page.locator("#dashboard").getByRole("button", { name: "Dar feedback sobre essa tela" });
    await feedback.click();
    await page.getByRole("button", { name: "Ótimo", exact: true }).click();
    await expect(feedback).toHaveAttribute("aria-expanded", "false");
  });

  test("ícone de ajuda contextual (?) abre o mesmo conteúdo do Manual sem sair da tela", async ({ contaNova, page }) => {
    await page.goto("/dashboard", { waitUntil: "networkidle" });

    const fechar = page.getByRole("button", { name: "Fechar" });
    await expect(fechar).not.toBeVisible();

    await page.getByRole("button", { name: /Ajuda sobre a tela/ }).click();
    await expect(fechar).toBeVisible();
    await expect(page.getByRole("button", { name: "Dar feedback sobre essa tela" })).toBeVisible();

    await fechar.click();
    await expect(fechar).not.toBeVisible();
    await expect(page).toHaveURL(/\/dashboard/);
  });
});
