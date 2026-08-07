import { createClient } from "@supabase/supabase-js";
import { test, expect } from "../../fixtures/fixtures";

// Suíte específica pro gate de acesso (trial de 30 dias + assinatura
// mensal/anual). Só faz sentido rodar com FORCAR_LIMITES_PLANO=true (ver
// playwright.planos.config.ts / npm run test:e2e:planos) — com o bloqueio
// desligado (padrão em dev), nada aqui se aplica e os testes falhariam.
//
// O cliente RLS normal não deixa nem o próprio usuário alterar
// `trial_termina_em` (só o gatilho/webhook, via service role, escrevem
// nessa coluna) — então pra simular "trial vencido" em teste, usamos a
// service role diretamente aqui, do mesmo jeito que o webhook de pagamento
// faz em produção. Isso testa o auto-flip real de `perfis.status` (ver
// sincronizarStatusConta em src/lib/planos.ts), não um mock.

function clienteAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !chave) throw new Error("SUPABASE_SERVICE_ROLE_KEY não configurada no ambiente de teste.");
  return createClient(url, chave, { auth: { persistSession: false } });
}

async function expirarTrial(email: string) {
  const admin = clienteAdmin();
  const { data, error } = await admin.auth.admin.listUsers();
  if (error) throw error;
  const usuario = data.users.find((u) => u.email === email);
  if (!usuario) throw new Error(`Usuário de teste não encontrado: ${email}`);

  const { error: erroUpdate } = await admin.from("assinaturas")
    .update({ trial_termina_em: new Date(Date.now() - 60_000).toISOString() })
    .eq("user_id", usuario.id);
  if (erroUpdate) throw erroUpdate;
}

async function simularWebhookPendingIncorreto(email: string) {
  // reproduz exatamente o bug corrigido: uma PreApproval "pending" (criada
  // ao clicar em "Assinar", antes do pagador terminar o checkout) fazia o
  // webhook trocar o plano pra mensal/anual "pendente" e marcar
  // perfis.status = inativo — mesmo com o trial ainda válido.
  const admin = clienteAdmin();
  const { data, error } = await admin.auth.admin.listUsers();
  if (error) throw error;
  const usuario = data.users.find((u) => u.email === email);
  if (!usuario) throw new Error(`Usuário de teste não encontrado: ${email}`);

  await admin.from("assinaturas").update({ plano: "mensal", status: "pendente" }).eq("user_id", usuario.id);
  await admin.from("perfis").update({ status: "inativo" }).eq("user_id", usuario.id);
}

test.describe("Trial ativo — acesso liberado", () => {
  test("mesmo se plano/perfis forem corrompidos por engano (ex.: webhook de assinatura pending), o acesso continua liberado enquanto o trial não vencer", async ({ contaNova, page }) => {
    await simularWebhookPendingIncorreto(contaNova.email);
    await page.goto("/dashboard");

    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Assine o CamFinx" })).toHaveCount(0);
  });


  test("conta nova entra direto no dashboard, sem nenhum bloqueio", async ({ contaNova, page }) => {
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Assine o CamFinx" })).toHaveCount(0);
  });

  test("Configurações mostra o card de trial com os dois planos pra assinar", async ({ contaNova, page }) => {
    await page.goto("/configuracoes");
    await expect(page.getByText(/Trial · \d+ dias restantes/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Assinar mensal" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Assinar anual" })).toBeVisible();
  });
});

test.describe("Trial vencido — acesso bloqueado", () => {
  test("o dashboard mostra a tela de assinar plano em vez do conteúdo normal", async ({ contaNova, page }) => {
    await expirarTrial(contaNova.email);
    await page.goto("/dashboard");

    await expect(page.getByRole("heading", { name: "Assine o CamFinx" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Dashboard" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Assinar mensal" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Assinar anual" })).toBeVisible();
  });

  test("o bloqueio vale pra qualquer rota do app, não só o dashboard", async ({ contaNova, page }) => {
    await expirarTrial(contaNova.email);

    await page.goto("/lancamentos");
    await expect(page.getByRole("heading", { name: "Assine o CamFinx" })).toBeVisible();

    await page.goto("/categorias");
    await expect(page.getByRole("heading", { name: "Assine o CamFinx" })).toBeVisible();
  });

  test("o botão Sair na tela de bloqueio encerra a sessão", async ({ contaNova, page }) => {
    await expirarTrial(contaNova.email);
    await page.goto("/dashboard");

    await page.getByRole("button", { name: "Sair" }).click();
    await page.waitForURL("**/entrar");
  });
});
