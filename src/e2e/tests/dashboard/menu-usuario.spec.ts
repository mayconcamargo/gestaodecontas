import { test, expect } from "../../fixtures/fixtures";

test.describe("Menu de usuário (canto superior direito)", () => {
  test("abre o menu, mostra o e-mail e as opções, e fecha ao clicar fora", async ({ contaNova, page }) => {
    await page.goto("/dashboard");

    await page.getByRole("button", { name: "Opções da conta" }).click();
    await expect(page.getByText(contaNova.email, { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Alterar senha" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Sair" })).toBeVisible();

    await page.mouse.click(10, 10);
    await expect(page.getByRole("button", { name: "Sair" })).toBeHidden();
  });

  test("Alterar senha abre um modal com o formulário, sem sair da página atual", async ({ contaNova, page }) => {
    await page.goto("/lancamentos");

    await page.getByRole("button", { name: "Opções da conta" }).click();
    await page.getByRole("button", { name: "Alterar senha" }).click();

    await expect(page.getByRole("heading", { name: "Alterar senha" })).toBeVisible();
    await expect(page).toHaveURL(/\/lancamentos$/);

    await page.getByRole("button", { name: "Fechar" }).click();
    await expect(page.getByRole("heading", { name: "Alterar senha" })).toHaveCount(0);
  });
});
