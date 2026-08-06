import { test, expect } from "@playwright/test";
import { emailTeste } from "../../fixtures/fixtures";

test.describe("Regras de senha no cadastro", () => {
  test("recusa senha com menos de 8 caracteres", async ({ page }) => {
    await page.goto("/criar-conta");
    await page.fill("#email", emailTeste("senha-curta"));
    await page.fill("#senha", "Ab1!");
    await page.fill("#confirmar-senha", "Ab1!");
    await page.click('button[type="submit"]');
    await expect(page.getByText("A senha deve ter mínimo 8 e máximo 70 caracteres.")).toBeVisible();
  });

  test("recusa senha sem letra maiúscula", async ({ page }) => {
    await page.goto("/criar-conta");
    await page.fill("#email", emailTeste("senha-fraca"));
    await page.fill("#senha", "senha123!");
    await page.fill("#confirmar-senha", "senha123!");
    await page.click('button[type="submit"]');
    await expect(page.getByText("A senha deve ter pelo menos uma letra maiúscula.")).toBeVisible();
  });

  test("recusa senha sem símbolo", async ({ page }) => {
    await page.goto("/criar-conta");
    await page.fill("#email", emailTeste("senha-sem-simbolo"));
    await page.fill("#senha", "Senha123456");
    await page.fill("#confirmar-senha", "Senha123456");
    await page.click('button[type="submit"]');
    await expect(page.getByText(/A senha deve ter pelo menos um símbolo/)).toBeVisible();
  });

  test("recusa senha sem número", async ({ page }) => {
    await page.goto("/criar-conta");
    await page.fill("#email", emailTeste("senha-sem-numero"));
    await page.fill("#senha", "SenhaSemNumero!");
    await page.fill("#confirmar-senha", "SenhaSemNumero!");
    await page.click('button[type="submit"]');
    await expect(page.getByText("A senha deve ter pelo menos um número.")).toBeVisible();
  });

  test("acusa quando confirmar senha não bate", async ({ page }) => {
    await page.goto("/criar-conta");
    await page.fill("#email", emailTeste("senha-diferente"));
    await page.fill("#senha", "Senha123456!");
    await page.fill("#confirmar-senha", "Senha999999!");
    await page.click('button[type="submit"]');
    await expect(page.getByText("As senhas devem ser iguais")).toBeVisible();
  });

  test("checklist ao vivo marca os requisitos conforme a senha é digitada", async ({ page }) => {
    await page.goto("/criar-conta");
    const item = page.getByText("A senha deve ter pelo menos um número.");
    await expect(item).toHaveClass(/text-fraco/);

    await page.fill("#senha", "Senha123456!");
    await expect(item).toHaveClass(/text-prioridade/);
  });

  test("confirmar senha mostra feedback ao vivo de igual/diferente", async ({ page }) => {
    await page.goto("/criar-conta");
    await page.fill("#senha", "Senha123456!");
    await page.fill("#confirmar-senha", "Senha999999!");
    await expect(page.getByText("As senhas devem ser iguais")).toBeVisible();

    await page.fill("#confirmar-senha", "Senha123456!");
    await expect(page.getByText("As senhas são iguais")).toBeVisible();
  });

  test("botão de mostrar/ocultar alterna o tipo do campo", async ({ page }) => {
    await page.goto("/entrar");
    const campo = page.locator("#senha");
    await campo.fill("MinhaSenha123");
    await expect(campo).toHaveAttribute("type", "password");

    await page.getByRole("button", { name: "Mostrar senha" }).click();
    await expect(campo).toHaveAttribute("type", "text");
    await expect(campo).toHaveValue("MinhaSenha123");

    await page.getByRole("button", { name: "Esconder senha" }).click();
    await expect(campo).toHaveAttribute("type", "password");
  });
});
