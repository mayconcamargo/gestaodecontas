// Grava UM vídeo único percorrendo os mesmos cenários cobertos pela suíte
// e2e (src/e2e/*.spec.ts), incluindo a Fase 2 (Configurações em abas,
// Simulador de Empréstimo, Notas Fiscais). Não substitui os testes
// automatizados — é só para gerar material de demonstração (ex.: vídeo
// para divulgação).
//
// Uso: node scripts/gravar-video-e2e.mjs
// Pré-requisito: o app precisa estar rodando em http://localhost:3000
// (ex.: `npm run build && npm run start` em outro terminal).

import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const raiz = path.resolve(__dirname, "..");
const pastaVideos = path.join(raiz, "videos");
fs.mkdirSync(pastaVideos, { recursive: true });

const BASE_URL = "http://localhost:3000";
const SENHA = "Senha123456!";

const emailUnico = (prefixo) =>
  `demo.${prefixo}.${Date.now()}.${Math.floor(Math.random() * 1e6)}@example.com`;

const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  console.log("Verificando se o app está no ar em", BASE_URL, "...");
  await fetch(BASE_URL).catch(() => {
    throw new Error(`App não respondeu em ${BASE_URL}. Rode "npm run start" antes.`);
  });

  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    recordVideo: { dir: pastaVideos, size: { width: 1280, height: 800 } },
  });
  const page = await context.newPage();

  const passo = async (texto) => {
    console.log("→", texto);
    await pausa(500);
  };

  try {
    // ---------- 1. Regras de senha (na tela de criar conta, sem enviar ainda) ----------
    await passo("Abrindo /criar-conta para mostrar as regras de senha");
    await page.goto(`${BASE_URL}/criar-conta`, { waitUntil: "networkidle" });

    const emailDemo = emailUnico("principal");
    await page.fill("#email", emailDemo);

    await passo("Digitando senha fraca (sem maiúscula/símbolo) — checklist ao vivo");
    await page.fill("#senha", "senha123");
    await pausa(900);

    await passo("Completando a senha até atender todos os requisitos");
    await page.fill("#senha", SENHA);
    await pausa(900);

    await passo("Mostrando o botão de olho (mostrar/ocultar senha)");
    await page.getByRole("button", { name: "Mostrar senha" }).first().click();
    await pausa(700);
    await page.getByRole("button", { name: "Esconder senha" }).first().click();

    await passo("Confirmando com senha diferente — feedback ao vivo de divergência");
    await page.fill("#confirmar-senha", "OutraSenha999!");
    await pausa(900);

    await passo("Corrigindo a confirmação — feedback de senhas iguais");
    await page.fill("#confirmar-senha", SENHA);
    await pausa(900);

    // ---------- 2. Cadastro efetivo ----------
    await passo("Enviando o cadastro");
    await page.click('button[type="submit"]');
    await page.waitForURL("**/dashboard", { timeout: 20_000 });
    await pausa(1000);

    await passo("Conferindo categorias padrão já cadastradas");
    await page.goto(`${BASE_URL}/categorias`, { waitUntil: "networkidle" });
    await pausa(1200);

    await passo("Tentando adicionar categoria sem nome — destaque em vermelho");
    await page.click('button:has-text("Adicionar categoria")');
    await pausa(900);

    await passo("Preenchendo e cadastrando uma categoria nova");
    await page.fill("#nome", "Petshop");
    await page.selectOption("#bucket", "desejo");
    await page.click('button:has-text("Adicionar categoria")');
    await pausa(900);

    // ---------- 3. Renda ----------
    await passo("Indo para Renda e testando validação obrigatória");
    await page.goto(`${BASE_URL}/renda`, { waitUntil: "networkidle" });
    await page.click('button:has-text("Adicionar renda")');
    await pausa(900);

    await passo("Cadastrando renda com valor no formato brasileiro (milhar)");
    await page.fill("#descricao", "Salário");
    await page.fill("#valor", "5.000,00");
    await page.click('button:has-text("Adicionar renda")');
    await pausa(1000);

    // ---------- 4. Contas fixas ----------
    await passo("Indo para Contas fixas e testando validação obrigatória");
    await page.goto(`${BASE_URL}/fixas`, { waitUntil: "networkidle" });
    await page.click('button:has-text("Adicionar conta fixa")');
    await pausa(900);

    await passo("Cadastrando uma conta fixa (Aluguel)");
    await page.fill("#descricao", "Aluguel");
    await page.fill("#valor", "1.200,00");
    await page.fill("#dia", "10");
    await page.selectOption("#categoria", { label: "Moradia" });
    await page.click('button:has-text("Adicionar conta fixa")');
    await pausa(900);

    await passo("Gerando as contas do mês (cria o lançamento como 'A pagar')");
    await page.click('button:has-text("Gerar contas do mês")');
    await page.waitForLoadState("networkidle");
    await pausa(900);

    // ---------- 5. Lançamentos ----------
    await passo("Indo para Lançamentos e testando os campos obrigatórios");
    await page.goto(`${BASE_URL}/lancamentos`, { waitUntil: "networkidle" });
    await page.click('button:has-text("Salvar")');
    await pausa(1000);

    await passo("Lançando um gasto com milhar (1.500,00)");
    await page.fill('input[aria-label="Descrição"]', "Aluguel avulso");
    await page.fill('input[aria-label="Valor"]', "1.500,00");
    await page.locator('select[aria-label="Categoria"]').selectOption({ index: 1 });
    await page.click('button:has-text("Salvar")');
    await pausa(1000);

    await passo("Lançando dois gastos em lote e somando o total da remessa");
    await page.fill('input[aria-label="Descrição"]', "Mercado");
    await page.fill('input[aria-label="Valor"]', "250,50");
    await page.locator('select[aria-label="Categoria"]').first().selectOption({ index: 1 });
    await page.click('button:has-text("Adicionar linha")');
    const linhas = page.locator('input[aria-label="Descrição"]');
    await linhas.nth(1).fill("Farmácia");
    await page.locator('input[aria-label="Valor"]').nth(1).fill("89,90");
    await page.locator('select[aria-label="Categoria"]').nth(1).selectOption({ index: 1 });
    await pausa(900);
    await page.click('button:has-text("Salvar")');
    await pausa(1000);

    // ---------- 5b. Detecção de anomalia: histórico pequeno + gasto disparado na mesma categoria ----------
    const hoje = new Date();
    const doisMesesAtras = new Date(hoje.getFullYear(), hoje.getMonth() - 2, 1);
    const dataAntiga = `${doisMesesAtras.getFullYear()}-${String(doisMesesAtras.getMonth() + 1).padStart(2, "0")}-01`;

    await passo("Lançando um gasto pequeno em Petshop há 2 meses (vira a média histórica)");
    await page.goto(`${BASE_URL}/lancamentos`, { waitUntil: "networkidle" });
    await page.fill('input[aria-label="Data"]', dataAntiga);
    await page.fill('input[aria-label="Descrição"]', "Ração");
    await page.fill('input[aria-label="Valor"]', "30,00");
    await page.locator('select[aria-label="Categoria"]').selectOption({ label: "Petshop" });
    await page.click('button:has-text("Salvar")');
    await pausa(1000);

    await passo("Agora um gasto bem maior em Petshop, no mês atual — deve virar alerta no dashboard");
    await page.goto(`${BASE_URL}/lancamentos`, { waitUntil: "networkidle" });
    await page.fill('input[aria-label="Descrição"]', "Banho, tosa e ração premium");
    await page.fill('input[aria-label="Valor"]', "300,00");
    await page.locator('select[aria-label="Categoria"]').selectOption({ label: "Petshop" });
    await page.click('button:has-text("Salvar")');
    await pausa(1000);

    // ---------- 5c. Importar extrato (OFX/CSV) ----------
    await passo("Indo para Importar extrato");
    await page.goto(`${BASE_URL}/lancamentos/importar`, { waitUntil: "networkidle" });
    await pausa(900);

    await passo("Selecionando um arquivo CSV de exemplo");
    const csvDemo = "Data;Descrição;Valor\n05/08/2026;Supermercado Beta;-64,50\n";
    await page.locator("#arquivo-extrato").setInputFiles({
      name: "extrato-demo.csv", mimeType: "text/csv", buffer: Buffer.from(csvDemo, "utf-8"),
    });
    await page.click('button:has-text("Analisar arquivo")');
    await pausa(1200);

    await passo("Escolhendo a categoria da transação importada");
    await page.locator('select[aria-label="Categoria"]').first().selectOption({ index: 1 });
    await pausa(700);

    await passo("Confirmando a importação");
    await page.click('button:has-text("Confirmar importação")');
    await pausa(1200);

    // ---------- 5d. Simulador de Empréstimo ----------
    await passo("Indo para o Simulador de Empréstimo");
    await page.goto(`${BASE_URL}/emprestimos`, { waitUntil: "networkidle" });
    await pausa(900);

    await passo("Escolhendo o tipo 'Peguei emprestado' e preenchendo os dados");
    await page.click('input[name="tipo"] >> nth=1');
    await page.fill("#emp-nome", "Banco Exemplo");
    await page.fill("#emp-valor", "3.000,00");
    await page.fill("#emp-prazo", "12");
    await page.fill("#emp-taxa", "2");
    await pausa(700);

    await passo("Calculando a parcela pela tabela Price");
    await page.click('button:has-text("Calcular Empréstimo")');
    await pausa(1200);

    await passo("Salvando o empréstimo e conferindo na lista");
    await page.click('button:has-text("Salvar empréstimo")');
    await pausa(900);
    await page.click('button:has-text("Empréstimos")');
    await pausa(1200);

    // ---------- 5e. Notas Fiscais ----------
    await passo("Indo para Notas Fiscais e abrindo o modal de importação");
    await page.goto(`${BASE_URL}/notas-fiscais`, { waitUntil: "networkidle" });
    await pausa(900);
    await page.click('button:has-text("Importar Nota Fiscal")');
    await pausa(1200);
    await page.keyboard.press("Escape").catch(() => {});
    await pausa(500);

    // ---------- 5f. Configurações (Fase 2: abas, trial, Base Zero) ----------
    await passo("Indo para Configurações — aba Meu perfil (troca de senha + plano/trial)");
    await page.goto(`${BASE_URL}/configuracoes`, { waitUntil: "networkidle" });
    await pausa(1400);

    await passo("Abrindo a aba Modelos — Orçamento Base Zero (Beta) ao lado do 50/30/20");
    await page.click('button:has-text("Modelos")');
    await pausa(1400);

    await passo("Abrindo a aba Menu — customização dos itens do menu lateral");
    await page.click('button:has-text("Menu")');
    await pausa(1400);

    // ---------- 6. Dashboard ----------
    await passo("Voltando ao Dashboard — trilho, gráficos e o alerta de gasto fora do padrão em Petshop");
    await page.goto(`${BASE_URL}/dashboard`, { waitUntil: "networkidle" });
    await pausa(1600);

    await passo("Isolando uma categoria no gráfico 'Para onde foi' (clique na legenda)");
    await page.getByText("Petshop", { exact: true }).first().click().catch(() => {});
    await pausa(1200);
    await page.getByText("Mostrar todas").click().catch(() => {});
    await pausa(700);

    // ---------- 7. Responsividade ----------
    const tamanhos = [
      ["celular", 375, 812],
      ["tablet", 768, 1024],
      ["laptop", 1280, 800],
      ["monitor 27\"/32\" (1440p)", 2560, 1440],
      ["monitor 4K", 3840, 2160],
    ];
    for (const [nome, w, h] of tamanhos) {
      await passo(`Testando responsividade: ${nome} (${w}x${h})`);
      await page.setViewportSize({ width: w, height: h });
      await pausa(1000);
    }
    await page.setViewportSize({ width: 1280, height: 800 });
    await pausa(500);

    // ---------- 8. Logout e proteção de rotas ----------
    await passo("Saindo da conta");
    await page.getByRole("button", { name: "Sair" }).click();
    await page.waitForURL("**/entrar");
    await pausa(700);

    await passo("Tentando acessar /dashboard sem sessão — bloqueado e redirecionado");
    await page.goto(`${BASE_URL}/dashboard`, { waitUntil: "networkidle" });
    await pausa(900);

    await passo("Testando login com senha errada");
    await page.fill("#email", "naoexiste@example.com");
    await page.fill("#senha", "SenhaErrada123!");
    await page.click('button[type="submit"]');
    await pausa(1200);

    // ---------- 9. Esqueci minha senha ----------
    await passo("Abrindo o fluxo Esqueci minha senha");
    await page.goto(`${BASE_URL}/entrar`, { waitUntil: "networkidle" });
    await page.getByRole("link", { name: "Esqueci minha senha" }).click();
    await pausa(700);

    await passo("Informando e-mail e avançando para a etapa de código");
    await page.fill("#email", emailDemo);
    await page.click('button[type="submit"]');

    try {
      await page.locator("#codigo").waitFor({ state: "visible", timeout: 8000 });
      await pausa(500);
      await passo("Testando código inválido");
      await page.fill("#codigo", "00000000");
      await page.click('button:has-text("Confirmar código")');
      await pausa(1200);
    } catch {
      console.log("  (não avançou a tempo — provável limite de envio de e-mail do Supabase; seguindo em frente)");
    }

    await passo("Fim do roteiro.");
  } finally {
    const video = page.video();
    await context.close();
    await browser.close();

    if (video) {
      const origem = await video.path();
      const carimbo = new Date().toISOString().replace(/[:.]/g, "-");
      const destino = path.join(pastaVideos, `demo-e2e-${carimbo}.webm`);
      fs.renameSync(origem, destino);
      console.log("\nVídeo salvo em:", destino);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
