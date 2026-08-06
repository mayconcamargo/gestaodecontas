import { test, expect } from "@playwright/test";
import { emailTeste } from "../../fixtures/fixtures";

// O envio de e-mail de fato (e o código gerado) não são verificáveis por aqui —
// esses testes cobrem só a navegação entre etapas e a validação de cada uma.
test.describe("Esqueci minha senha", () => {
  test("link na tela de entrar leva ao fluxo de recuperação", async ({ page }) => {
    await page.goto("/entrar");
    await page.getByRole("link", { name: "Esqueci minha senha" }).click();
    await expect(page).toHaveURL(/\/esqueci-senha/);
    await expect(page.getByRole("heading", { name: "Esqueci minha senha" })).toBeVisible();
  });

  test("informar o e-mail avança para a etapa de código", async ({ page }) => {
    await page.goto("/esqueci-senha");
    await page.fill("#email", emailTeste("recuperar"));
    await page.click('button[type="submit"]');
    await expect(page.getByText("Enviamos um código para")).toBeVisible();
    await expect(page.locator("#codigo")).toBeVisible();
  });

  test("código inválido mostra erro e não avança para a troca de senha", async ({ page }) => {
    await page.goto("/esqueci-senha");
    await page.fill("#email", emailTeste("codigo-invalido"));
    await page.click('button[type="submit"]');
    await expect(page.locator("#codigo")).toBeVisible();

    await page.fill("#codigo", "000000");
    await page.click('button:has-text("Confirmar código")');

    await expect(page.locator("p.text-alerta")).toBeVisible();
    await expect(page.locator("#nova-senha")).toHaveCount(0);
  });
});
