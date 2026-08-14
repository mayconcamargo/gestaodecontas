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

  await fecharDialogoNovidadesSeAberto(page);
  return email;
}

/**
 * Conta nova nunca viu nenhuma novidade — o diálogo "Últimas atualizações"
 * abre sozinho e o backdrop cobre a tela inteira, bloqueando clique em
 * qualquer coisa atrás dele. "Confirmar leitura" (em vez de só "Fechar")
 * marca como visto de verdade no banco, então o diálogo não some só por
 * agora e volta a aparecer num reload — some pro resto do teste inteiro.
 * Chamar de novo depois de qualquer `page.goto`/reload que possa remontar
 * o AppShell antes do primeiro `confirmarLeitura` ter sido persistido.
 */
export async function fecharDialogoNovidadesSeAberto(page: Page) {
  const confirmar = page.getByRole("button", { name: "Confirmar leitura" });
  try {
    await confirmar.waitFor({ state: "visible", timeout: 3_000 });
    await confirmar.click();
    await confirmar.waitFor({ state: "hidden", timeout: 3_000 });
  } catch {
    // não abriu (ex.: nada de novo pra essa conta) — segue sem fechar nada.
  }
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
