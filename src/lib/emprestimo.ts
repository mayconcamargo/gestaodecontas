/** Tabela Price (parcela fixa, juros compostos) — o sistema de amortização padrão no Brasil. */

import { somarMesesData } from "./format";

export type ParcelaCalculada = {
  numero: number;
  dataVencimento: string; // YYYY-MM-DD
  valorParcela: number;
  valorJuros: number;
  valorPrincipal: number;
  saldoDevedor: number;
};

const ARREDONDAR = (v: number) => Math.round(v * 100) / 100;

/** Prestação fixa da tabela Price, dado o principal, a taxa mensal (fração, ex.: 0.02 = 2%) e o prazo. */
export function calcularPrestacao(principal: number, taxaMensal: number, prazoMeses: number): number {
  if (taxaMensal === 0) return ARREDONDAR(principal / prazoMeses);
  const fator = Math.pow(1 + taxaMensal, prazoMeses);
  return ARREDONDAR((principal * taxaMensal * fator) / (fator - 1));
}

/**
 * Taxa mensal implícita (fração) dado principal, prazo e a prestação desejada — sem fórmula fechada,
 * resolvida por bisseção (a função prestação(taxa) é estritamente crescente em taxa, então bisseção converge).
 * Retorna null se a prestação informada for baixa demais pra pagar o principal no prazo (nem a 0% de juros fecha).
 */
export function calcularTaxaPelaPrestacao(principal: number, prestacao: number, prazoMeses: number): number | null {
  // prestação < principal/prazo: nem a 0% de juros paga o principal no prazo — impossível.
  // prestação == principal/prazo é o próprio caso de 0% de juros, então deixa a bisseção resolver.
  if (prestacao * prazoMeses < principal) return null;

  let baixo = 0;
  let alto = 1; // 100% ao mês — teto bem generoso
  for (let i = 0; i < 100; i++) {
    const meio = (baixo + alto) / 2;
    const prestacaoTeste = calcularPrestacaoExata(principal, meio, prazoMeses);
    if (prestacaoTeste > prestacao) alto = meio; else baixo = meio;
  }
  return (baixo + alto) / 2;
}

/** Igual a calcularPrestacao, mas sem arredondar — uso interno da bisseção (arredondar cedo demais trava a convergência). */
function calcularPrestacaoExata(principal: number, taxaMensal: number, prazoMeses: number): number {
  if (taxaMensal === 0) return principal / prazoMeses;
  const fator = Math.pow(1 + taxaMensal, prazoMeses);
  return (principal * taxaMensal * fator) / (fator - 1);
}

/** Gera a tabela de amortização completa (uma linha por parcela). */
export function gerarTabelaAmortizacao(
  principal: number, taxaMensal: number, prazoMeses: number, dataInicio: string
): ParcelaCalculada[] {
  const prestacao = calcularPrestacao(principal, taxaMensal, prazoMeses);
  const parcelas: ParcelaCalculada[] = [];
  let saldo = principal;

  for (let numero = 1; numero <= prazoMeses; numero++) {
    const juros = ARREDONDAR(saldo * taxaMensal);
    // a última parcela absorve a diferença de arredondamento, pro saldo fechar exatamente em zero
    const principalPago = numero === prazoMeses ? ARREDONDAR(saldo) : ARREDONDAR(prestacao - juros);
    const valorParcela = numero === prazoMeses ? ARREDONDAR(principalPago + juros) : prestacao;
    saldo = ARREDONDAR(saldo - principalPago);

    parcelas.push({
      numero,
      dataVencimento: somarMesesData(dataInicio, numero),
      valorParcela,
      valorJuros: juros,
      valorPrincipal: principalPago,
      saldoDevedor: Math.max(saldo, 0),
    });
  }

  return parcelas;
}
