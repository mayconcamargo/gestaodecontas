import { test, expect } from "@playwright/test";
import { calcularPrestacao, calcularTaxaPelaPrestacao, gerarTabelaAmortizacao } from "@/lib/emprestimo";

// Teste de lógica pura (tabela Price) — não usa `page`, roda instantâneo.

test.describe("calcularPrestacao — tabela de decisão", () => {
  test("taxa 0% divide o principal igualmente pelo prazo", () => {
    expect(calcularPrestacao(1200, 0, 12)).toBe(100);
  });

  test("taxa positiva gera prestação maior que principal/prazo (tem juros embutido)", () => {
    const prestacao = calcularPrestacao(1000, 0.02, 10);
    expect(prestacao).toBeGreaterThan(100);
  });

  test("caso conhecido: R$ 1.000, 2% a.m., 12 meses ≈ R$ 94,56", () => {
    // valor de referência calculado pela fórmula Price padrão (PMT), conferido independentemente
    expect(calcularPrestacao(1000, 0.02, 12)).toBeCloseTo(94.56, 1);
  });
});

test.describe("calcularTaxaPelaPrestacao — tabela de decisão", () => {
  test("prestação exatamente igual ao principal/prazo (0% de juros) retorna taxa ~0", () => {
    const taxa = calcularTaxaPelaPrestacao(1200, 100, 12);
    expect(taxa).not.toBeNull();
    expect(taxa!).toBeCloseTo(0, 4);
  });

  test("prestação abaixo de principal/prazo é impossível (nem 0% de juros fecha) — retorna null", () => {
    expect(calcularTaxaPelaPrestacao(1200, 99, 12)).toBeNull();
    expect(calcularTaxaPelaPrestacao(1200, 50, 12)).toBeNull();
  });

  test("taxa encontrada por bisseção bate com a fórmula direta (ida e volta)", () => {
    const prestacaoOriginal = calcularPrestacao(5000, 0.015, 24);
    const taxaEncontrada = calcularTaxaPelaPrestacao(5000, prestacaoOriginal, 24);
    expect(taxaEncontrada).not.toBeNull();
    expect(taxaEncontrada! * 100).toBeCloseTo(1.5, 2);
  });
});

test.describe("gerarTabelaAmortizacao — tabela de decisão", () => {
  test("gera exatamente `prazoMeses` parcelas, numeradas em sequência", () => {
    const tabela = gerarTabelaAmortizacao(1000, 0.02, 6, "2026-01-15");
    expect(tabela).toHaveLength(6);
    expect(tabela.map((p) => p.numero)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  test("cada vencimento é um mês depois do anterior, mantendo o dia", () => {
    const tabela = gerarTabelaAmortizacao(1000, 0.02, 3, "2026-01-15");
    expect(tabela.map((p) => p.dataVencimento)).toEqual(["2026-02-15", "2026-03-15", "2026-04-15"]);
  });

  test("saldo devedor da última parcela fecha em zero (sem sobra por arredondamento)", () => {
    const tabela = gerarTabelaAmortizacao(1000, 0.0237, 17, "2026-01-01"); // taxa "feia" de propósito
    expect(tabela[tabela.length - 1].saldoDevedor).toBe(0);
  });

  test("soma da amortização (principal) de todas as parcelas fecha com o valor emprestado", () => {
    const principal = 3000;
    const tabela = gerarTabelaAmortizacao(principal, 0.018, 10, "2026-01-01");
    const somaPrincipal = tabela.reduce((s, p) => s + p.valorPrincipal, 0);
    expect(somaPrincipal).toBeCloseTo(principal, 1);
  });

  test("taxa 0% gera juros zero em toda parcela", () => {
    const tabela = gerarTabelaAmortizacao(1200, 0, 12, "2026-01-01");
    expect(tabela.every((p) => p.valorJuros === 0)).toBe(true);
    expect(tabela.every((p) => p.valorParcela === 100)).toBe(true);
  });
});
