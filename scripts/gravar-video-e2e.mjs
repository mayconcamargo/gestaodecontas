// Grava UM vídeo único percorrendo os mesmos cenários cobertos pela suíte
// e2e (src/e2e/*.spec.ts), incluindo a Fase 2 (Configurações em abas,
// Simulador de Empréstimo, Notas Fiscais), Patrimônio (contas/subcontas/conta
// de renda), o diálogo de pagamento por débito e crédito, integração
// Renda<->Patrimônio, Suporte, Manual e feedback por tela, o dropdown
// customizado (Categoria, Tipo de subconta, Débito/Crédito), e a leva mais
// recente: CamFinx 100% grátis, Contas fixas parceladas e Contrato com prazo.
// Não substitui os testes automatizados — é só para gerar material de
// demonstração (ex.: vídeo para divulgação).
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
const pastaVideos = path.join(raiz, "src/e2e/videos");
fs.mkdirSync(pastaVideos, { recursive: true });

const BASE_URL = "http://localhost:3000";
const SENHA = "Senha123456!";

const emailUnico = (prefixo) =>
  `demo.${prefixo}.${Date.now()}.${Math.floor(Math.random() * 1e6)}@example.com`;

const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

// Conta nova nunca viu nenhuma novidade — o diálogo "Últimas atualizações" abre
// sozinho e o backdrop cobre a tela inteira, bloqueando clique em qualquer coisa
// atrás dele (mesmo problema já visto nos testes e2e, ver fixtures.ts).
async function fecharDialogoNovidadesSeAberto(page) {
  const confirmar = page.getByRole("button", { name: "Confirmar leitura" });
  try {
    await confirmar.waitFor({ state: "visible", timeout: 3_000 });
    await confirmar.click();
    await confirmar.waitFor({ state: "hidden", timeout: 3_000 });
  } catch {
    // não abriu — segue sem fechar nada.
  }
}

// O dropdown customizado (src/components/ui/Select.tsx) é um botão
// role="combobox" que abre um painel role="listbox" via portal — clique no
// gatilho, depois na opção pelo texto.
async function escolherOpcao(page, gatilho, textoOpcao) {
  await gatilho.click();
  await page.getByRole("option", { name: textoOpcao, exact: true }).click();
}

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
    await fecharDialogoNovidadesSeAberto(page);
    await pausa(1000);

    await passo("Conferindo categorias padrão já cadastradas");
    await page.goto(`${BASE_URL}/categorias`, { waitUntil: "networkidle" });
    await pausa(1200);

    await passo("Tentando adicionar categoria sem nome — destaque em vermelho");
    await page.click('button:has-text("Adicionar categoria")');
    await pausa(900);

    await passo("Preenchendo e escolhendo o grupo no novo seletor customizado");
    await page.fill("#nome", "Petshop");
    await escolherOpcao(page, page.locator("#bucket"), "Desejos");
    await pausa(700);
    await page.click('button:has-text("Adicionar categoria")');
    await pausa(900);

    // ---------- 3. Patrimônio (contas, subcontas, conta de renda) ----------
    await passo("Indo para Patrimônio (Beta) — cadastrando um banco e suas contas");
    await page.goto(`${BASE_URL}/patrimonio`, { waitUntil: "networkidle" });
    await page.fill("#nome-conta", "Nubank");
    await page.click('button:has-text("Adicionar conta")');
    await pausa(900);

    await passo("Adicionando a subconta 'Conta corrente' com saldo inicial");
    const cartaoNubank = page.locator("section", { has: page.getByRole("heading", { name: "Nubank" }) });
    await cartaoNubank.getByRole("button", { name: "Nova subconta" }).click();
    const formSubconta = cartaoNubank.locator("form");
    await formSubconta.locator("input.campo").first().fill("Conta corrente");
    await formSubconta.locator('input[inputmode="decimal"]').fill("1.000,00");
    await formSubconta.getByRole("button", { name: "Criar subconta" }).click();
    await pausa(900);

    await passo("Marcando 'Conta corrente' como conta de renda (usada nos pagamentos por débito)");
    await page.locator("li", { hasText: "Conta corrente" }).first()
      .getByRole("button", { name: /Marcar Conta corrente como conta de renda/ }).click();
    await pausa(1000);

    await passo("Adicionando uma segunda subconta (investimento), escolhendo o tipo no seletor");
    await cartaoNubank.getByRole("button", { name: "Nova subconta" }).click();
    const formSubconta2 = cartaoNubank.locator("form");
    await formSubconta2.locator("input.campo").first().fill("Reserva CDB");
    await escolherOpcao(page, formSubconta2.getByRole("combobox"), "Investimento");
    await formSubconta2.locator('input[inputmode="decimal"]').fill("0,00");
    await formSubconta2.getByRole("button", { name: "Criar subconta" }).click();
    await pausa(1000);

    // ---------- 4. Renda ----------
    await passo("Indo para Renda e testando validação obrigatória");
    await page.goto(`${BASE_URL}/renda`, { waitUntil: "networkidle" });
    await page.click('button:has-text("Adicionar renda")');
    await pausa(900);

    await passo("Cadastrando renda com valor no formato brasileiro (milhar)");
    await page.fill("#descricao", "Salário");
    await page.fill("#valor", "5.000,00");
    await page.click('button:has-text("Adicionar renda")');
    await pausa(1000);

    await passo("Usando o saldo de uma conta do Patrimônio como renda, em vez de digitar");
    await escolherOpcao(page, page.locator("#subconta-renda"), "Conta corrente");
    await pausa(1000);
    await page.click('button:has-text("Adicionar renda")');
    await pausa(900);

    await passo("Ligando 'Usar saldo do Patrimônio como minha renda' (renda sempre igual ao saldo total)");
    await page.getByRole("switch", { name: "Usar saldo do Patrimônio como renda" }).click();
    await pausa(1200);
    await passo("Desligando de novo — volta a somar as entradas cadastradas");
    await page.getByRole("switch", { name: "Usar saldo do Patrimônio como renda" }).click();
    await pausa(900);

    // ---------- 5. Contas fixas ----------
    await passo("Indo para Contas fixas e testando validação obrigatória");
    await page.goto(`${BASE_URL}/fixas`, { waitUntil: "networkidle" });
    await page.click('button:has-text("Adicionar conta fixa")');
    await pausa(900);

    await passo("Cadastrando uma conta fixa comum (Aluguel)");
    await page.fill("#descricao", "Aluguel");
    await page.fill("#valor", "1.200,00");
    await page.fill("#dia", "10");
    await escolherOpcao(page, page.locator("#categoria"), "Moradia");
    await page.click('button:has-text("Adicionar conta fixa")');
    await pausa(900);

    // ---------- 5a. Contas fixas parceladas (novidade) ----------
    await passo("Cadastrando uma compra parcelada como conta fixa (Notebook em 3x)");
    await page.fill("#descricao", "Notebook financiado");
    await page.fill("#valor", "300,00");
    await page.fill("#dia", "15");
    await escolherOpcao(page, page.locator("#categoria"), "Contas de casa");
    await page.getByLabel("Parcelado (ex.: Compra financiada em várias vezes)").check();
    await pausa(700);
    await page.fill("#parcelas-total", "3");
    await pausa(700);
    await page.click('button:has-text("Adicionar conta fixa")');
    await pausa(1000);

    // ---------- 5b. Contrato com prazo (novidade) ----------
    await passo("Cadastrando uma conta com contrato de prazo definido (Internet, 12 meses)");
    await page.fill("#descricao", "Internet");
    await page.fill("#valor", "120,00");
    await escolherOpcao(page, page.locator("#categoria"), "Contas de casa");
    await page.getByLabel("Contrato com prazo (ex.: Aluguel de 12 meses)").check();
    await pausa(700);
    await page.fill("#limite-ocorrencias", "12");
    await pausa(700);
    await page.click('button:has-text("Adicionar conta fixa")');
    await pausa(1200);

    await passo("Gerando as contas do mês — a parcelada já cria todas as parcelas de uma vez, cada uma no mês certo");
    await page.click('button:has-text("Gerar contas do mês")');
    await page.waitForLoadState("networkidle");
    await pausa(1200);

    await passo("Conferindo a coluna Parcela em Lançamentos deste mês (1 de 3)");
    await page.goto(`${BASE_URL}/lancamentos`, { waitUntil: "networkidle" });
    await pausa(1400);

    // ---------- 6. Lançamentos ----------
    await passo("Testando os campos obrigatórios do lançamento manual");
    await page.click('button:has-text("Salvar")');
    await pausa(1000);

    await passo("Marcando a conta fixa gerada (Aluguel) como paga — abre o diálogo de débito/crédito");
    await page.locator("table tbody tr").getByRole("button", { name: "A pagar" }).first().click();
    await pausa(900);
    await passo("Débito é o padrão: debita direto da conta marcada como renda (Conta corrente)");
    await page.click('button:has-text("Confirmar pagamento")');
    await pausa(1000);

    await passo("Lançando um gasto com milhar (1.500,00), escolhendo a categoria no novo seletor");
    await page.fill('input[aria-label="Descrição"]', "Aluguel avulso");
    await page.fill('input[aria-label="Valor"]', "1.500,00");
    await escolherOpcao(page, page.locator('button[aria-label="Categoria"]').first(), "Moradia");
    await page.click('button:has-text("Salvar")');
    await pausa(1000);

    await passo("Lançando dois gastos em lote e somando o total da remessa");
    await page.fill('input[aria-label="Descrição"]', "Mercado");
    await page.fill('input[aria-label="Valor"]', "250,50");
    await escolherOpcao(page, page.locator('button[aria-label="Categoria"]').first(), "Alimentação");
    await page.click('button:has-text("Adicionar linha")');
    const linhas = page.locator('input[aria-label="Descrição"]');
    await linhas.nth(1).fill("Farmácia");
    await page.locator('input[aria-label="Valor"]').nth(1).fill("89,90");
    await escolherOpcao(page, page.locator('button[aria-label="Categoria"]').nth(1), "Saúde");
    await pausa(900);
    await page.click('button:has-text("Salvar")');
    await pausa(1000);

    // ---------- 6a. Diálogo de pagamento: Crédito (transferência/investimento pra outra conta) ----------
    await passo("Lançando uma aplicação mensal (novos lançamentos já nascem como 'A pagar')");
    await page.fill('input[aria-label="Descrição"]', "Aplicação mensal");
    await page.fill('input[aria-label="Valor"]', "200,00");
    await escolherOpcao(page, page.locator('button[aria-label="Categoria"]').first(), "Investimentos");
    await page.click('button:has-text("Salvar")');
    await pausa(1000);

    await passo("Marcando como paga e escolhendo Crédito — sai da conta de renda, entra na Reserva CDB");
    await page.locator("table tbody tr").getByRole("button", { name: "A pagar" }).first().click();
    await pausa(700);
    await page.getByRole("radio", { name: /Crédito/ }).click();
    await escolherOpcao(page, page.locator('button[aria-label="Crédito"]'), "Reserva CDB");
    await pausa(700);
    await page.click('button:has-text("Confirmar pagamento")');
    await pausa(1000);

    // ---------- 6b. Detecção de anomalia: histórico pequeno + gasto disparado na mesma categoria ----------
    const hoje = new Date();
    const doisMesesAtras = new Date(hoje.getFullYear(), hoje.getMonth() - 2, 1);
    const dataAntiga = `${doisMesesAtras.getFullYear()}-${String(doisMesesAtras.getMonth() + 1).padStart(2, "0")}-01`;

    await passo("Lançando um gasto pequeno em Petshop há 2 meses (vira a média histórica)");
    await page.goto(`${BASE_URL}/lancamentos`, { waitUntil: "networkidle" });
    await page.fill('input[aria-label="Data"]', dataAntiga);
    await page.fill('input[aria-label="Descrição"]', "Ração");
    await page.fill('input[aria-label="Valor"]', "30,00");
    await escolherOpcao(page, page.locator('button[aria-label="Categoria"]').first(), "Petshop");
    await page.click('button:has-text("Salvar")');
    await pausa(1000);

    await passo("Agora um gasto bem maior em Petshop, no mês atual — deve virar alerta no dashboard");
    await page.goto(`${BASE_URL}/lancamentos`, { waitUntil: "networkidle" });
    await page.fill('input[aria-label="Descrição"]', "Banho, tosa e ração premium");
    await page.fill('input[aria-label="Valor"]', "300,00");
    await escolherOpcao(page, page.locator('button[aria-label="Categoria"]').first(), "Petshop");
    await page.click('button:has-text("Salvar")');
    await pausa(1000);

    // ---------- 6c. Importar extrato (OFX/CSV) ----------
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

    await passo("Escolhendo a categoria da transação importada no novo seletor");
    await escolherOpcao(page, page.locator('button[aria-label="Categoria"]').first(), "Alimentação");
    await pausa(700);

    await passo("Confirmando a importação");
    await page.click('button:has-text("Confirmar importação")');
    await pausa(1200);

    // ---------- 6d. Simulador de Empréstimo ----------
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

    // ---------- 6e. Notas Fiscais ----------
    await passo("Indo para Notas Fiscais e abrindo o modal de importação");
    await page.goto(`${BASE_URL}/notas-fiscais`, { waitUntil: "networkidle" });
    await pausa(900);
    await page.click('button:has-text("Importar Nota Fiscal")');
    await pausa(1200);
    await page.keyboard.press("Escape").catch(() => {});
    await pausa(500);

    // ---------- 6f. Configurações (abas — CamFinx é grátis, sem trial nem plano) ----------
    await passo("Indo para Configurações — aba Meu perfil (CamFinx é 100% grátis, sem trial nem plano)");
    await page.goto(`${BASE_URL}/configuracoes`, { waitUntil: "networkidle" });
    await pausa(1400);

    await passo("Abrindo a aba Modelos — Orçamento Base Zero (Beta) ao lado do 50/30/20");
    await page.click('button:has-text("Modelos")');
    await pausa(1400);

    await passo("Abrindo a aba Menu — customização dos itens do menu lateral");
    await page.click('button:has-text("Menu")');
    await pausa(1400);

    await passo("Abrindo a aba Suporte — reportar problema/sugestão por e-mail, com anexos");
    await page.click('button:has-text("Suporte")');
    await pausa(1400);

    // ---------- 6g. Manual e feedback por tela ----------
    await passo("Abrindo o Manual do CamFinx — passo a passo e prints de cada tela");
    await page.goto(`${BASE_URL}/ajuda`, { waitUntil: "networkidle" });
    await pausa(1400);
    await page.mouse.wheel(0, 600);
    await pausa(900);

    await passo("Dando feedback numa seção do Manual (escala de 1 a 5 carinhas)");
    const botaoFeedback = page.getByRole("button", { name: "Dar feedback sobre essa tela" }).first();
    await botaoFeedback.scrollIntoViewIfNeeded();
    await botaoFeedback.hover();
    await pausa(700);
    await page.getByRole("button", { name: "Ótimo" }).first().click();
    await pausa(1000);

    await passo("No Dashboard, abrindo a ajuda contextual da tela (ícone '?')");
    await page.goto(`${BASE_URL}/dashboard`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /Ajuda sobre a tela/ }).click();
    await pausa(1400);
    await page.getByRole("button", { name: "Fechar" }).click();
    await pausa(500);

    // ---------- 7. Dashboard ----------
    await passo("Voltando ao Dashboard — trilho, gráficos e o alerta de gasto fora do padrão em Petshop");
    await page.goto(`${BASE_URL}/dashboard`, { waitUntil: "networkidle" });
    await pausa(1600);

    await passo("Isolando uma categoria no gráfico 'Para onde foi' (clique na legenda)");
    await page.getByText("Petshop", { exact: true }).first().click().catch(() => {});
    await pausa(1200);
    await page.getByText("Mostrar todas").click().catch(() => {});
    await pausa(700);

    // ---------- 8. Responsividade ----------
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

    // ---------- 9. Logout e proteção de rotas ----------
    await passo("Abrindo o menu de conta e saindo");
    await page.getByRole("button", { name: "Opções da conta" }).click();
    await pausa(600);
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

    // ---------- 10. Esqueci minha senha ----------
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
