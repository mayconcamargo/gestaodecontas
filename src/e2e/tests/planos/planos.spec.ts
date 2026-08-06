import { test, expect } from "../../fixtures/fixtures";

// Suíte específica pro paywall do plano grátis. Só faz sentido rodar com
// FORCAR_LIMITES_PLANO=true (ver playwright.planos.config.ts / npm run
// test:e2e:planos) — com os limites desligados (padrão em dev), nada aqui
// se aplica e os testes falhariam.
//
// getByText faz match por substring em QUALQUER ancestral que também
// "contenha" o texto (título + descrição costumam ficar num mesmo <div>
// aqui), o que gera "strict mode violation" (múltiplos elementos) em vez de
// simplesmente achar o elemento certo. Por isso: `.first()` nos textos
// parciais, e string completa com `exact: true` quando dá pra usar o texto
// inteiro do elemento (isso evita o falso-negativo real que já aconteceu
// aqui: um `.isVisible().catch(() => false)` engolindo esse erro).

test.describe("Plano grátis — categorias padrão bloqueadas", () => {
  test("as 15 categorias padrão aparecem com o selo Pro e não contam no limite de próprias", async ({ contaNova, page }) => {
    await page.goto("/categorias");

    await expect(page.getByText(
      "0/2 categorias próprias no plano grátis · as 15 categorias padrão exigem o Pro",
      { exact: true }
    )).toBeVisible();
    await expect(page.getByText("Pro", { exact: true })).toHaveCount(15);
  });

  test("categoria padrão vem desabilitada nos selects de lançamentos e contas fixas", async ({ contaNova, page }) => {
    await page.goto("/lancamentos");
    await expect(page.locator('select[aria-label="Categoria"] option[disabled]')).toHaveCount(15);

    await page.goto("/fixas");
    await expect(page.locator("#categoria option[disabled]")).toHaveCount(15);
  });
});

test.describe("Plano grátis — limite de categorias próprias", () => {
  test("cria até 2 categorias próprias, a 3ª é bloqueada com mensagem de upgrade", async ({ contaNova, page }) => {
    await page.goto("/categorias");

    for (const nome of ["Pet A", "Pet B"]) {
      await page.fill("#nome", nome);
      await page.click('button:has-text("Adicionar categoria")');
      await expect(page.getByText(nome, { exact: true }).first()).toBeVisible();
    }
    await expect(page.getByText(
      "2/2 categorias próprias no plano grátis · as 15 categorias padrão exigem o Pro",
      { exact: true }
    )).toBeVisible();

    await page.fill("#nome", "Pet C");
    await page.click('button:has-text("Adicionar categoria")');
    await expect(page.getByText(/permite até 2 categorias próprias/).first()).toBeVisible();
    await expect(page.getByText("Pet C", { exact: true })).toHaveCount(0);
  });
});

test.describe("Plano grátis — limite de lançamentos por mês", () => {
  test("salva até 10 lançamentos no mês, o 11º é bloqueado com mensagem de upgrade", async ({ contaNova, page }) => {
    await page.goto("/categorias");
    await page.fill("#nome", "Categoria própria");
    await page.click('button:has-text("Adicionar categoria")');
    await expect(page.getByText("Categoria própria", { exact: true }).first()).toBeVisible();

    await page.goto("/lancamentos");
    for (let i = 1; i <= 10; i++) {
      await page.fill('input[aria-label="Descrição"]', `Gasto ${i}`);
      await page.fill('input[aria-label="Valor"]', "10,00");
      await page.locator('select[aria-label="Categoria"]').selectOption({ label: "Categoria própria" });
      await page.click('button:has-text("Salvar")');
      await expect(page.getByText("lançamento(s) salvos").first()).toBeVisible();
    }
    await expect(page.locator("table tbody tr")).toHaveCount(10);

    await page.fill('input[aria-label="Descrição"]', "Gasto 11");
    await page.fill('input[aria-label="Valor"]', "10,00");
    await page.locator('select[aria-label="Categoria"]').selectOption({ label: "Categoria própria" });
    await page.click('button:has-text("Salvar")');
    await expect(page.getByText(/plano grátis permite até 10 lançamentos/).first()).toBeVisible();
    await expect(page.locator("table tbody tr")).toHaveCount(10);
  });
});

test.describe("Plano grátis — limite de fontes de renda", () => {
  test("cadastra 1 fonte de renda no mês, a 2ª é bloqueada com mensagem de upgrade", async ({ contaNova, page }) => {
    await page.goto("/renda");

    await page.fill("#descricao", "Salário");
    await page.fill("#valor", "3.000,00");
    await page.click('button:has-text("Adicionar renda")');
    await expect(page.getByText("Salário", { exact: true }).first()).toBeVisible();

    await page.fill("#descricao", "Freelance");
    await page.fill("#valor", "500,00");
    await page.click('button:has-text("Adicionar renda")');
    await expect(page.getByText(/plano grátis permite 1 fonte de renda/).first()).toBeVisible();
    await expect(page.getByText("Freelance", { exact: true })).toHaveCount(0);
  });
});

test.describe("Plano grátis — dashboard", () => {
  test("gráficos de evolução mensal e por categoria, e os de status/categoria por contagem, ficam bloqueados", async ({ contaNova, page }) => {
    await page.goto("/dashboard");

    // primeiro card usa "é um recurso" (singular), segundo usa "são um recurso" (plural) — regex pega os dois
    await expect(page.getByText(/(é|são) um recurso do plano Pro vitalício\./)).toHaveCount(2);
    await expect(page.getByRole("link", { name: "Fazer upgrade" })).toHaveCount(2);
  });
});

test.describe("Plano grátis — importar extrato", () => {
  test("link em Lançamentos leva à tela de importação, que mostra bloqueio Pro em vez do upload", async ({ contaNova, page }) => {
    await page.goto("/lancamentos");
    await page.getByRole("link", { name: /Importar extrato/ }).click();
    await expect(page).toHaveURL(/\/lancamentos\/importar$/);

    await expect(page.getByText("é um recurso do plano Pro vitalício.").first()).toBeVisible();
    await expect(page.locator("#arquivo-extrato")).toHaveCount(0);
  });
});

test.describe("Plano grátis — Configurações", () => {
  test("seção Plano mostra o card grátis, o card vitalício e o botão de upgrade", async ({ contaNova, page }) => {
    await page.goto("/configuracoes");

    await expect(page.getByText("Grátis · Ativa", { exact: true })).toBeVisible();
    await expect(page.getByText("Modo de experimentação", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Tudo liberado, para sempre", { exact: true }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Fazer upgrade" })).toBeVisible();
  });
});
