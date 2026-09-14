import { test, expect } from "../../fixtures/fixtures";
import { ImportarExtratoPage } from "../../pages/ImportarExtratoPage";
import { LancamentosPage } from "../../pages/LancamentosPage";
import { competenciaAtual, dataBR } from "@/lib/format";

// Datas relativas a "hoje" (não fixas em agosto de 2026) — os lançamentos
// importados caem sempre na competência atual, então lancamentos.abrir(mes)
// os encontra em qualquer dia que o teste rodar, não só naquele mês específico.
const HOJE_ISO = new Date().toISOString().slice(0, 10);
const HOJE_BR = dataBR(HOJE_ISO); // DD/MM/AAAA, formato do CSV
const HOJE_OFX = HOJE_ISO.replace(/-/g, ""); // AAAAMMDD, formato do OFX
const MES_ATUAL = competenciaAtual();

function ofx(transacoes: { data: string; valor: string; fitid: string; memo: string }[]) {
  const blocos = transacoes.map((t) => [
    "<STMTTRN>",
    `<DTPOSTED>${t.data}`,
    `<TRNAMT>${t.valor}`,
    `<FITID>${t.fitid}`,
    `<MEMO>${t.memo}`,
    "</STMTTRN>",
  ].join("\n"));
  return `OFXHEADER:100\nDATA:OFXSGML\n\n<OFX><BANKMSGSRSV1><STMTTRNRS><STMTRS><BANKTRANLIST>\n${blocos.join("\n")}\n</BANKTRANLIST></STMTRS></STMTTRNRS></BANKMSGSRSV1></OFX>`;
}

test.describe("Importar extrato (OFX/CSV)", () => {
  test("CSV com um débito e um crédito: só o débito aparece pra revisão e é importado", async ({ contaNova, page }) => {
    const importar = new ImportarExtratoPage(page);
    const lancamentos = new LancamentosPage(page);

    // ponto e vírgula, não vírgula — os valores usam vírgula como decimal ("-89,90"),
    // então vírgula não pode ser o delimitador de coluna também (ambiguidade real,
    // é por isso que bancos brasileiros exportam CSV com ; em vez de ,).
    const csv = `Data;Descrição;Valor\n${HOJE_BR};Mercado Central;-89,90\n${HOJE_BR};Salário (crédito);1500,00\n`;

    await importar.abrir();
    await importar.selecionarArquivo("extrato.csv", csv, "text/csv");
    await importar.analisar();

    await expect(importar.linhasRevisao).toHaveCount(1);
    await importar.selecionarCategoria(0, "Streaming");
    await importar.confirmar();

    await expect(importar.mensagemConcluido).toBeVisible();

    await lancamentos.abrir(MES_ATUAL);
    await expect(lancamentos.linhasTabela).toHaveCount(1);
    await expect(lancamentos.linhasTabela.first()).toContainText("Mercado Central");
    await expect(lancamentos.linhasTabela.first()).toContainText("R$ 89,90");
  });

  test("OFX importado duas vezes: a segunda vez vem tudo marcado como já importado, nada duplica", async ({ contaNova, page }) => {
    const importar = new ImportarExtratoPage(page);
    const lancamentos = new LancamentosPage(page);
    const arquivo = ofx([
      { data: HOJE_OFX, valor: "-45.00", fitid: "DEDUPE1", memo: "Farmacia" },
      { data: HOJE_OFX, valor: "-60.00", fitid: "DEDUPE2", memo: "Posto" },
    ]);

    // primeira importação
    await importar.abrir();
    await importar.selecionarArquivo("extrato1.ofx", arquivo, "application/x-ofx");
    await importar.analisar();
    await expect(importar.linhasRevisao).toHaveCount(2);
    await importar.selecionarCategoria(0, "Streaming");
    await importar.selecionarCategoria(1, "Streaming");
    await importar.confirmar();
    await expect(importar.mensagemConcluido).toBeVisible();

    await lancamentos.abrir(MES_ATUAL);
    await expect(lancamentos.linhasTabela).toHaveCount(2);

    // reimportar o mesmo arquivo
    await importar.abrir();
    await importar.selecionarArquivo("extrato1.ofx", arquivo, "application/x-ofx");
    await importar.analisar();
    await expect(importar.linhasRevisao).toHaveCount(2);
    await expect(page.getByText("Já importado antes")).toHaveCount(2);
    for (let i = 0; i < 2; i++) await expect(importar.linhasRevisao.nth(i)).toBeDisabled();
    await expect(importar.linhasRevisao.nth(0)).not.toBeChecked();

    // nada novo foi criado
    await lancamentos.abrir(MES_ATUAL);
    await expect(lancamentos.linhasTabela).toHaveCount(2);
  });

  test("CSV importado duas vezes: a segunda vez vem tudo marcado como já importado, nada duplica", async ({ contaNova, page }) => {
    const importar = new ImportarExtratoPage(page);
    const lancamentos = new LancamentosPage(page);
    const csv = `Data;Descrição;Valor\n${HOJE_BR};Farmacia;-45,00\n${HOJE_BR};Posto;-60,00\n`;

    // primeira importação
    await importar.abrir();
    await importar.selecionarArquivo("extrato-dedupe.csv", csv, "text/csv");
    await importar.analisar();
    await expect(importar.linhasRevisao).toHaveCount(2);
    await importar.selecionarCategoria(0, "Streaming");
    await importar.selecionarCategoria(1, "Streaming");
    await importar.confirmar();
    await expect(importar.mensagemConcluido).toBeVisible();

    await lancamentos.abrir(MES_ATUAL);
    await expect(lancamentos.linhasTabela).toHaveCount(2);

    // reimportar o mesmo arquivo (mesmo nome e conteúdo) — CSV não tem FITID
    // de banco, mas o fitid sintético (nome+data+descrição+valor) detecta
    // que essas duas linhas já foram importadas antes.
    await importar.abrir();
    await importar.selecionarArquivo("extrato-dedupe.csv", csv, "text/csv");
    await importar.analisar();
    await expect(importar.linhasRevisao).toHaveCount(2);
    await expect(page.getByText("Já importado antes")).toHaveCount(2);
    for (let i = 0; i < 2; i++) await expect(importar.linhasRevisao.nth(i)).toBeDisabled();
    await expect(importar.linhasRevisao.nth(0)).not.toBeChecked();

    // nada novo foi criado
    await lancamentos.abrir(MES_ATUAL);
    await expect(lancamentos.linhasTabela).toHaveCount(2);
  });

  test("arquivo sem transações de saída reconhecíveis mostra mensagem de erro clara", async ({ contaNova, page }) => {
    const importar = new ImportarExtratoPage(page);
    await importar.abrir();
    await importar.selecionarArquivo("vazio.csv", "col_a,col_b\nx,y\n", "text/csv");
    await importar.analisar();
    await expect(importar.erro).toBeVisible();
  });
});
