import { test as base, expect, type Page } from "@playwright/test";

// Precisa satisfazer as regras de senha: 8-70 caracteres, 1 maiúscula, 1 minúscula, 1 número, 1 símbolo.
export const SENHA_TESTE = "Senha123456!";

export function emailTeste(prefixo: string) {
  return `e2e.${prefixo}.${Date.now()}.${Math.floor(Math.random() * 1e6)}@example.com`;
}

/** Cria uma conta nova e garante que ficou logado no dashboard. */
export async function criarContaEEntrar(page: Page, prefixo: string) {
  const email = emailTeste(prefixo);
  await page.goto("/criar-conta");
  await page.fill("#email", email);
  await page.fill("#senha", SENHA_TESTE);
  await page.fill("#confirmar-senha", SENHA_TESTE);
  await page.click('button[type="submit"]');
  await page.waitForURL("**/dashboard", { timeout: 15_000 });
  return email;
}

type Fixtures = {
  contaNova: { email: string };
};

/** Test com uma conta nova já autenticada antes de cada teste. */
export const test = base.extend<Fixtures>({
  contaNova: async ({ page }, use, testInfo) => {
    const email = await criarContaEEntrar(page, testInfo.title.replace(/\W+/g, "-").toLowerCase());
    await use({ email });
  },
});

export { expect };
