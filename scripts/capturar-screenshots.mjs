// Cria uma conta de demonstração com dados de exemplo e tira um print de
// tela cheia de cada aba principal do app — pra material de divulgação
// (LinkedIn/Instagram). Cobre a Fase 2 inteira: Configurações em abas
// (Meu perfil/Modelos/Menu), Simulador de Empréstimo e Notas Fiscais.
// Não sobrescreve capturas anteriores: cada rodada salva numa subpasta
// com timestamp.
//
// Uso: node scripts/capturar-screenshots.mjs
// Pré-requisito: o app rodando em http://localhost:3000 (npm run start)

import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const raiz = path.resolve(__dirname, "..", "..", "marketing", "screenshots");
const carimbo = new Date().toISOString().replace(/[:.]/g, "-");
const pastaSaida = path.join(raiz, carimbo);
fs.mkdirSync(pastaSaida, { recursive: true });

const BASE_URL = "http://localhost:3000";
const SENHA = "Senha123456!";
const email = `screenshots.${Date.now()}@example.com`;

const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  await fetch(BASE_URL).catch(() => {
    throw new Error(`App não respondeu em ${BASE_URL}. Rode "npm run start" antes.`);
  });

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  const capturar = async (nome) => {
    await pausa(400);
    const destino = path.join(pastaSaida, `${nome}.png`);
    await page.screenshot({ path: destino, fullPage: true });
    console.log("✔ Capturado:", nome);
  };

  // ---------- tela de login (antes de logar) ----------
  await page.goto(`${BASE_URL}/entrar`, { waitUntil: "networkidle" });
  await capturar("00-login");

  // ---------- cadastro + dados de exemplo ----------
  await page.goto(`${BASE_URL}/criar-conta`, { waitUntil: "networkidle" });
  await page.fill("#email", email);
  await page.fill("#senha", SENHA);
  await page.fill("#confirmar-senha", SENHA);
  await page.click('button[type="submit"]');
  await page.waitForURL("**/dashboard", { timeout: 20_000 });

  // conta nova abre sozinha o diálogo de "Últimas atualizações", cujo backdrop
  // cobre a tela inteira e bloqueia qualquer clique atrás dele — fecha antes
  // de seguir (mesmo problema já visto na suíte e2e, ver fixtures.ts).
  try {
    const confirmarLeitura = page.getByRole("button", { name: "Confirmar leitura" });
    await confirmarLeitura.waitFor({ state: "visible", timeout: 5_000 });
    await confirmarLeitura.click();
    // espera o botão sumir de verdade — só aí a chamada ao servidor (que
    // persiste atualizacoes_vistas_em) terminou; sem isso, um goto()
    // logo em seguida corta a chamada pela metade e o diálogo volta.
    await confirmarLeitura.waitFor({ state: "hidden", timeout: 5_000 });
  } catch {
    // não abriu — segue.
  }

  // categorias próprias
  await page.goto(`${BASE_URL}/categorias`, { waitUntil: "networkidle" });
  for (const [nome, bucket] of [["Petshop", "desejo"], ["Assinaturas", "desejo"]]) {
    await page.fill("#nome", nome);
    await page.selectOption("#bucket", bucket);
    await page.click('button:has-text("Adicionar categoria")');
    await pausa(400);
  }
  await capturar("categorias");

  // renda
  await page.goto(`${BASE_URL}/renda`, { waitUntil: "networkidle" });
  await page.fill("#descricao", "Salário");
  await page.fill("#valor", "6.500,00");
  await page.click('button:has-text("Adicionar renda")');
  await pausa(400);
  await capturar("renda");

  // contas fixas
  await page.goto(`${BASE_URL}/fixas`, { waitUntil: "networkidle" });
  const fixas = [
    ["Aluguel", "1.800,00", "5", "Moradia"],
    ["Internet", "120,00", "10", "Contas de casa"],
    ["Streaming", "55,90", "15", "Assinaturas"],
  ];
  for (const [descricao, valor, dia, categoria] of fixas) {
    await page.fill("#descricao", descricao);
    await page.fill("#valor", valor);
    await page.fill("#dia", dia);
    await page.selectOption("#categoria", { label: categoria });
    await page.click('button:has-text("Adicionar conta fixa")');
    await pausa(400);
  }
  await page.click('button:has-text("Gerar contas do mês")');
  await page.waitForLoadState("networkidle");
  await capturar("contas-fixas");

  // patrimônio — uma conta (banco) com duas subcontas, pra mostrar o agrupamento
  await page.goto(`${BASE_URL}/patrimonio`, { waitUntil: "networkidle" });
  await page.fill("#nome-conta", "Nubank");
  await page.click('button:has-text("Adicionar conta")');
  await pausa(500);

  await page.click('button:has-text("Nova subconta")');
  const formSubconta1 = page.locator("form").last();
  await formSubconta1.locator("input.campo").first().fill("Conta corrente");
  await formSubconta1.locator("select.campo").selectOption("conta_corrente");
  await formSubconta1.locator('input[inputmode="decimal"]').fill("3.200,00");
  await formSubconta1.getByRole("button", { name: "Criar subconta" }).click();
  await pausa(500);

  await page.click('button:has-text("Nova subconta")');
  const formSubconta2 = page.locator("form").last();
  await formSubconta2.locator("input.campo").first().fill("Reserva CDB");
  await formSubconta2.locator("select.campo").selectOption("investimento");
  await formSubconta2.locator('input[inputmode="decimal"]').fill("12.000,00");
  await formSubconta2.getByRole("button", { name: "Criar subconta" }).click();
  await pausa(500);
  await capturar("patrimonio");

  // lançamentos variados (deixa os gráficos do dashboard bonitos)
  await page.goto(`${BASE_URL}/lancamentos`, { waitUntil: "networkidle" });
  const lancamentos = [
    ["Mercado da semana", "480,00", "Alimentação"],
    ["Uber", "62,50", "Transporte"],
    ["Farmácia", "89,90", "Saúde"],
    ["Restaurante", "145,00", "Restaurantes"],
    ["Ração e banho", "180,00", "Petshop"],
    ["Investimento mensal", "500,00", "Investimentos"],
  ];
  for (const [descricao, valor, categoria] of lancamentos) {
    await page.fill('input[aria-label="Descrição"]', descricao);
    await page.fill('input[aria-label="Valor"]', valor);
    await page.locator('select[aria-label="Categoria"]').selectOption({ label: categoria });
    await page.click('button:has-text("Salvar")');
    await pausa(500);
  }
  await capturar("lancamentos");

  // importar extrato — mostra a tela de revisão (mais ilustrativo que a de sucesso)
  await page.goto(`${BASE_URL}/lancamentos/importar`, { waitUntil: "networkidle" });
  const csvDemo = "Data;Descrição;Valor\n03/08/2026;Supermercado Beta;-97,30\n04/08/2026;Posto de combustível;-150,00\n";
  await page.locator("#arquivo-extrato").setInputFiles({
    name: "extrato-exemplo.csv", mimeType: "text/csv", buffer: Buffer.from(csvDemo, "utf-8"),
  });
  await page.click('button:has-text("Analisar arquivo")');
  await pausa(800);
  await capturar("importar-extrato");

  // simulador de empréstimo — simula e salva um empréstimo pra mostrar a lista com dado real
  await page.goto(`${BASE_URL}/emprestimos`, { waitUntil: "networkidle" });
  await page.fill("#emp-nome", "João");
  await page.fill("#emp-valor", "3.000,00");
  await page.fill("#emp-prazo", "12");
  await page.fill("#emp-taxa", "2");
  await page.click('button:has-text("Calcular Empréstimo")');
  await pausa(500);
  await page.click('button:has-text("Salvar empréstimo")');
  await pausa(700);
  await page.click('button:has-text("Empréstimos")');
  await pausa(500);
  await capturar("emprestimos");

  // notas fiscais — painel principal (sem depender de um PDF real pro print)
  await page.goto(`${BASE_URL}/notas-fiscais`, { waitUntil: "networkidle" });
  await capturar("notas-fiscais");

  // dashboard (por último nos dados, primeiro na tela pra tirar o print bonito)
  await page.goto(`${BASE_URL}/dashboard`, { waitUntil: "networkidle" });
  await pausa(600);
  await capturar("dashboard");

  // configurações — as três abas (Meu perfil mostra o card de plano/trial)
  await page.goto(`${BASE_URL}/configuracoes`, { waitUntil: "networkidle" });
  await capturar("configuracoes");
  await page.click('button:has-text("Modelos")');
  await pausa(500);
  await capturar("configuracoes-modelos");
  await page.click('button:has-text("Menu")');
  await pausa(500);
  await capturar("configuracoes-menu");
  await page.click('button:has-text("Suporte")');
  await pausa(500);
  await capturar("configuracoes-suporte");

  await browser.close();
  console.log("\nCapturas salvas em:", pastaSaida);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
