import { test, expect } from "../../fixtures/fixtures";

test.describe("Autenticação", () => {
  test("criar conta nova loga direto no dashboard e já vem com as categorias padrão", async ({ contaNova, page }) => {
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();

    await page.goto("/categorias");
    await expect(page.getByText("Alimentação")).toBeVisible();
    await expect(page.getByText("Moradia")).toBeVisible();
    await expect(page.getByText("Investimentos")).toBeVisible();
  });

  test("sair redireciona para a tela de entrar e bloqueia rotas internas", async ({ contaNova, page }) => {
    await page.getByRole("button", { name: "Opções da conta" }).click();
    await page.getByRole("button", { name: "Sair" }).click();
    await page.waitForURL("**/entrar");

    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/entrar/);
  });

  test("login com senha errada mostra mensagem amigável", async ({ page }) => {
    await page.goto("/entrar");
    await page.fill("#email", "naoexiste@example.com");
    await page.fill("#senha", "senhaerrada123");
    await page.click('button[type="submit"]');
    await expect(page.getByText("E-mail ou senha não conferem.")).toBeVisible();
  });
});
