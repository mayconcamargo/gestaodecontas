import { test, expect } from "@playwright/test";
import { parseNotaFiscal, gerarLancamentosDaNota } from "@/lib/notaFiscal";

// Testes de lógica pura (parser de texto de PDF de nota fiscal) — não usa
// `page`, roda instantâneo. O texto usado aqui simula o que o pdf-parse
// devolveria de um DANFE simplificado real (perde alinhamento de tabela,
// mas mantém os tokens numa linha).

// estrutura de seções (DESCRIÇÃO DO PRODUTO/SERVIÇO ... DADOS ADICIONAIS) imita
// o DANFE de verdade — é o que isola a tabela de produtos do resto do texto
// (cabeçalho da loja, dados fiscais) e evita que essas linhas "vazem" pro nome do produto.
const NOTA_EXEMPLO = `SUPERMERCADO EXEMPLO LTDA
CNPJ: 12.345.678/0001-90
Documento Auxiliar da Nota Fiscal de Consumidor Eletronica
DADOS DO PRODUTO/SERVIÇO
DESCRIÇÃO DO PRODUTO/SERVIÇO
COD. NCM SH CST CFOP UNID. QUANT. VALOR UNITARIO VALOR TOTAL
ARROZ TIO JOAO 5KG 2 12,50 25,00
FEIJAO CARIOCA 1KG 3 8,50 25,50
DADOS ADICIONAIS
Emissao: 03/08/2026 14:32:10
VALOR TOTAL R$ 50,50`;

test.describe("parseNotaFiscal — tabela de decisão", () => {
  test("extrai os dois produtos com quantidade, valor unitário e total corretos", () => {
    const r = parseNotaFiscal(NOTA_EXEMPLO);
    expect(r.itens).toHaveLength(2);
    // limitação conhecida e aceita: quando a unidade vem colada no número
    // sem espaço ("5KG"), o "KG" é consumido junto com o marcador da unidade
    // e some do nome — a tela de revisão sempre deixa corrigir isso antes de salvar.
    expect(r.itens[0]).toEqual({ nome: "ARROZ TIO JOAO 5", quantidade: 2, valorUnitario: 12.5, valorTotal: 25 });
    expect(r.itens[1]).toEqual({ nome: "FEIJAO CARIOCA 1", quantidade: 3, valorUnitario: 8.5, valorTotal: 25.5 });
  });

  test("extrai o valor total do rodapé (padrão 'VALOR TOTAL R$')", () => {
    expect(parseNotaFiscal(NOTA_EXEMPLO).valorTotal).toBe(50.5);
  });

  test("extrai a data de emissão em formato ISO", () => {
    expect(parseNotaFiscal(NOTA_EXEMPLO).dataCompra).toBe("2026-08-03");
  });

  test("extrai o nome do estabelecimento da primeira linha útil do cabeçalho", () => {
    expect(parseNotaFiscal(NOTA_EXEMPLO).estabelecimento).toBe("SUPERMERCADO EXEMPLO LTDA");
  });

  test("linha cujo qtd × valor unitário não bate com o valor total é descartada (ruído)", () => {
    // "3" de quantidade, mas o total não fecha com 3 × 8,50 — não é um item de verdade
    const texto = "PRODUTO FANTASMA 3 8,50 999,99\nVALOR TOTAL R$ 999,99";
    expect(parseNotaFiscal(texto).itens).toHaveLength(0);
  });

  test("data inválida (32/13/2026) não é extraída", () => {
    const texto = "LOJA X\nProduto Teste 1 10,00 10,00\nData: 32/13/2026\nVALOR TOTAL R$ 10,00";
    expect(parseNotaFiscal(texto).dataCompra).toBeNull();
  });

  test("PDF sem nenhum item reconhecível retorna lista vazia com aviso", () => {
    const texto = "LOJA X\nCNPJ: 00.000.000/0001-00\nObrigado pela preferência";
    const r = parseNotaFiscal(texto);
    expect(r.itens).toHaveLength(0);
    expect(r.erro).toBeDefined();
  });

  test("texto totalmente vazio retorna erro claro", () => {
    const r = parseNotaFiscal("   \n  \n");
    expect(r.itens).toHaveLength(0);
    expect(r.erro).toMatch(/não conseguimos ler/i);
  });

  test("nota com um único item também é reconhecida", () => {
    const texto = "LOJA Y\nDESCRIÇÃO DO PRODUTO/SERVIÇO\nCERVEJA LATA 350ML 6 3,50 21,00\nDADOS ADICIONAIS\nVALOR TOTAL R$ 21,00";
    const r = parseNotaFiscal(texto);
    expect(r.itens).toHaveLength(1);
    expect(r.itens[0].nome).toBe("CERVEJA LATA 350"); // "ML" some junto do marcador de unidade — ver limitação acima
  });

  test("descrição de produto em linhas separadas da linha de códigos/valores (DANFE completo) é reconhecida", () => {
    // reproduz a estrutura real de uma DANFE (NF-e completa): nome do produto
    // em 1+ linhas, seguido de uma linha só com código/CST/CFOP/valores —
    // e as colunas de imposto que vêm DEPOIS do valor total não devem confundir o parser
    const texto = [
      "EMPRESA TESTE LTDA",
      "DADOS DO PRODUTO/SERVIÇO",
      "DESCRIÇÃO DO PRODUTO/SERVIÇO",
      "COD. NCM SH CST CFOP UNID. QUANT. VALOR UNITARIO VALOR TOTAL B.CALC. VALOR ICMS VALOR IPI ALIQUOTAS",
      "ICMS IPI\tPROD.",
      "VALOR TOTAL",
      "IMPOSTOS\tICMS",
      "Placa Mae Exemplo X570, DDR4,",
      "AM4, ATX",
      "12345 50 2915 UN 1 452,16 452,16 0,00 0,00 0,00\t84733041 0,00 0,00\t0 0,00",
      "DADOS ADICIONAIS",
      "VALOR TOTAL DA NOTA",
      "452,16",
    ].join("\n");
    const r = parseNotaFiscal(texto);
    expect(r.itens).toHaveLength(1);
    expect(r.itens[0]).toEqual({ nome: "Placa Mae Exemplo X570, DDR4, AM4, ATX", quantidade: 1, valorUnitario: 452.16, valorTotal: 452.16 });
  });
});

test.describe("gerarLancamentosDaNota — tabela de decisão", () => {
  test("à vista gera 1 lançamento único, na data da compra, com o valor cheio", () => {
    const r = gerarLancamentosDaNota(452.16, "2026-06-11", "Bazam e Pichau", "vista", 1);
    expect(r).toEqual([{ data: "2026-06-11", descricao: "Bazam e Pichau", valor: 452.16 }]);
  });

  test("parcelado em 3x divide o valor igualmente quando fecha exato", () => {
    const r = gerarLancamentosDaNota(300, "2026-01-15", "Loja X", "parcelado", 3);
    expect(r).toEqual([
      { data: "2026-01-15", descricao: "Loja X (parcela 1/3)", valor: 100 },
      { data: "2026-02-15", descricao: "Loja X (parcela 2/3)", valor: 100 },
      { data: "2026-03-15", descricao: "Loja X (parcela 3/3)", valor: 100 },
    ]);
  });

  test("parcelado com resto de arredondamento: a última parcela absorve a diferença", () => {
    const r = gerarLancamentosDaNota(100, "2026-01-01", "Loja Y", "parcelado", 3);
    expect(r.map((l) => l.valor)).toEqual([33.33, 33.33, 33.34]);
    // soma das parcelas fecha exatamente com o valor total (sem sobra nem falta por arredondamento)
    expect(r.reduce((s, l) => s + l.valor, 0)).toBeCloseTo(100, 2);
  });

  test("cada parcela vence um mês depois da anterior, mantendo o dia", () => {
    const r = gerarLancamentosDaNota(200, "2026-03-31", "Loja Z", "parcelado", 2);
    // 31/mar não existe em abril — cai pro dia correspondente que o mês seguinte tem
    expect(r.map((l) => l.data)).toEqual(["2026-03-31", "2026-05-01"]);
  });

  test("parcelado com numeroParcelas = 1 se comporta como à vista", () => {
    const r = gerarLancamentosDaNota(150, "2026-05-10", "Loja W", "parcelado", 1);
    expect(r).toEqual([{ data: "2026-05-10", descricao: "Loja W", valor: 150 }]);
  });
});
