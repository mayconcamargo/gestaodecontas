// Extração "melhor esforço" de produtos a partir do texto de um PDF de nota
// fiscal (NFC-e/NF-e). Não existe um formato único entre emissores/estados —
// por isso o resultado é sempre revisado (editável) pelo usuário antes de
// salvar, nunca gravado direto, igual ao padrão já usado na importação de
// extrato bancário.
//
// A tabela "DADOS DO PRODUTO/SERVIÇO" do DANFE (NF-e completa) segue uma
// ordem de coluna fixa definida pela SEFAZ: ..., UNID., QUANT., VALOR
// UNITARIO, VALOR TOTAL, .... Depois que o PDF perde o alinhamento visual da
// tabela, o texto de cada produto sai como uma ou mais linhas de descrição
// seguidas por uma linha só de números/códigos — mas a sequência
// "<unidade> <quantidade> <valor unitário> <valor total>" continua junta,
// então é o marcador mais confiável pra achar onde cada produto começa
// (confirmado contra uma DANFE real, não só um exemplo sintético).

import { somarMesesData } from "./format";

export type ItemNota = {
  nome: string;
  quantidade: number;
  valorUnitario: number;
  valorTotal: number;
};

export type ResultadoParseNota = {
  estabelecimento: string | null;
  dataCompra: string | null; // YYYY-MM-DD
  valorTotal: number | null;
  itens: ItemNota[];
  erro?: string;
};

function paraNumero(raw: string): number {
  return Number(raw.replace(/\./g, "").replace(",", "."));
}

const UNIDADES = "UN|KG|CX|PC|LT|UND|G|ML|PCT|DUZIA|M2|M3|M|PAR";
const MARCADOR_ITEM = new RegExp(`(?:${UNIDADES})\\s+(\\d+(?:[.,]\\d{1,3})?)\\s+(\\d{1,6}[.,]\\d{2})\\s+(\\d{1,6}[.,]\\d{2})`, "i");

const TOLERANCIA_CONFERENCIA = 0.05; // 5% de folga pra arredondamento/promoção

// vocabulário de rótulos de coluna do cabeçalho da tabela — uma linha cujos
// tokens são TODOS desse vocabulário é ruído de cabeçalho, não descrição.
const PALAVRAS_CABECALHO = new Set([
  "COD.", "NCM", "SH", "CST", "CFOP", "UNID.", "QUANT.", "VALOR", "UNITARIO", "TOTAL",
  "B.CALC.", "ICMS", "IPI", "ALIQUOTAS", "PROD.", "IMPOSTOS", "DESCRIÇÃO", "DESCRICAO",
  "DO", "DA", "DE", "DOS", "DADOS", "PRODUTO/SERVIÇO", "PRODUTO/SERVICO", "PRODUTO", "SERVIÇO", "SERVICO",
]);

function ehLinhaCabecalho(linha: string): boolean {
  const tokens = linha.toUpperCase().split(/\s+/).filter(Boolean);
  if (!tokens.length) return true;
  return tokens.every((t) => PALAVRAS_CABECALHO.has(t.replace(/[,;]+$/, "")));
}

/** Isola a região do texto entre "descrição do produto" e "dados adicionais", se esses marcadores existirem. */
function isolarRegiaoProdutos(linhas: string[]): string[] {
  const inicio = linhas.findIndex((l) => /descri[çc][ãa]o\s+do\s+produto/i.test(l));
  if (inicio === -1) return linhas;
  const fim = linhas.findIndex((l, i) => i > inicio && /dados\s+adicionais/i.test(l));
  return linhas.slice(inicio + 1, fim === -1 ? undefined : fim);
}

function extrairItens(linhasCompletas: string[]): ItemNota[] {
  const linhas = isolarRegiaoProdutos(linhasCompletas);
  const itens: ItemNota[] = [];
  let bufferDescricao: string[] = [];

  for (const linhaBruta of linhas) {
    const linha = linhaBruta.trim();
    if (!linha) continue;
    if (ehLinhaCabecalho(linha)) continue;

    const m = linha.match(MARCADOR_ITEM);
    if (!m || m.index === undefined) {
      bufferDescricao.push(linha);
      continue;
    }

    const quantidade = paraNumero(m[1]);
    const valorUnitario = paraNumero(m[2]);
    const valorTotal = paraNumero(m[3]);

    // o texto antes do marcador na mesma linha só é parte do nome se tiver
    // letra de verdade — senão é código/CST/CFOP numérico da própria tabela
    const prefixo = linha.slice(0, m.index).trim();
    const partes = [...bufferDescricao];
    if (/[a-zA-ZÀ-ÿ]{2,}/.test(prefixo)) partes.push(prefixo);
    bufferDescricao = [];

    if (!(quantidade > 0) || !(valorUnitario >= 0) || !(valorTotal >= 0)) continue;
    const esperado = quantidade * valorUnitario;
    if (Math.abs(esperado - valorTotal) > Math.max(esperado, valorTotal) * TOLERANCIA_CONFERENCIA + 0.02) continue;

    const nome = [...new Set(partes)].join(" ").replace(/\s+/g, " ").trim();
    if (!nome) continue;

    itens.push({ nome, quantidade, valorUnitario, valorTotal });
  }

  return itens;
}

function extrairValorTotal(texto: string): number | null {
  // o rótulo "VALOR TOTAL..." às vezes fica numa linha e os valores da
  // "linha de números" correspondente saem fora de ordem — um match que
  // captura exatamente "0,00" quase certamente pegou a coluna errada
  // (nenhuma nota de verdade tem valor total zero), então pula esses.
  const regex = /valor\s*total\s*(?:dos?\s*produtos|da\s*nota|a\s*pagar)?\s*(?:r\$)?\s*:?\s*(\d{1,6}[.,]\d{2})/gi;
  for (const m of texto.matchAll(regex)) {
    const valor = paraNumero(m[1]);
    if (valor > 0) return valor;
  }
  return null;
}

function extrairData(texto: string): string | null {
  const m = texto.match(/(\d{2})\/(\d{2})\/(\d{4})/);
  if (!m) return null;
  const [, dia, mes, ano] = m;
  const d = new Date(Number(ano), Number(mes) - 1, Number(dia));
  if (d.getFullYear() !== Number(ano) || d.getMonth() !== Number(mes) - 1 || d.getDate() !== Number(dia)) return null;
  return `${ano}-${mes}-${dia}`;
}

const SUFIXOS_EMPRESA = /\b(LTDA|EIRELI|S\/?A|ME|EPP|MEI)\b\.?/i;

function extrairEstabelecimento(linhas: string[]): string | null {
  // prioridade 1: linha com sufixo de razão social (LTDA, EIRELI, S/A...) —
  // bem mais confiável que "primeira linha com letra", que costuma pegar
  // metadado do cabeçalho (data de autorização, protocolo etc.)
  for (const linha of linhas) {
    const l = linha.trim();
    if (SUFIXOS_EMPRESA.test(l) && l.length <= 80) return l;
  }
  for (const linha of linhas.slice(0, 8)) {
    const l = linha.trim();
    if (l.length >= 4 && /[a-zA-ZÀ-ÿ]{3,}/.test(l) && !/^(cnpj|nfc-?e|danfe|extrato|\d{4}-\d{2}-\d{2})/i.test(l)) return l;
  }
  return null;
}

export function parseNotaFiscal(textoPdf: string): ResultadoParseNota {
  const linhas = textoPdf.split(/\r?\n/).filter((l) => l.trim());
  if (!linhas.length) {
    return { estabelecimento: null, dataCompra: null, valorTotal: null, itens: [], erro: "Não conseguimos ler texto nesse PDF." };
  }

  const itens = extrairItens(linhas);
  const dataCompra = extrairData(textoPdf);
  const estabelecimento = extrairEstabelecimento(linhas);

  // "valor total" costuma sair de um jeito confiável só quando não tem
  // nenhum produto (não há tabela pra desalinhar) — quando já temos os
  // itens, a soma deles é uma fonte mais confiável que tentar casar o
  // rótulo "valor total" com o número certo numa linha desalinhada.
  const somaItens = itens.reduce((s, i) => s + i.valorTotal, 0);
  const valorTotal = itens.length ? Math.round(somaItens * 100) / 100 : extrairValorTotal(textoPdf);

  if (!itens.length) {
    return {
      estabelecimento, dataCompra, valorTotal, itens: [],
      erro: "Não conseguimos identificar produtos automaticamente nesse PDF. Adicione manualmente na revisão abaixo.",
    };
  }

  return { estabelecimento, dataCompra, valorTotal, itens };
}

// ---------- Gerar lançamento(s) a partir da nota importada ----------

export type FormaPagamento = "vista" | "parcelado";

export type LancamentoGerado = { data: string; descricao: string; valor: number };

/**
 * À vista: 1 lançamento com o valor total, na data da compra.
 * Parcelado: N lançamentos de valor igual (a última absorve o resto do
 * arredondamento), um por mês a partir da data da compra — mesmo espírito
 * da tabela de amortização do simulador de empréstimo, só que sem juros.
 */
export function gerarLancamentosDaNota(
  valorTotal: number, dataCompra: string, descricaoBase: string,
  formaPagamento: FormaPagamento, numeroParcelas: number
): LancamentoGerado[] {
  const valor = Math.round(valorTotal * 100) / 100;

  if (formaPagamento === "vista" || numeroParcelas <= 1) {
    return [{ data: dataCompra, descricao: descricaoBase, valor }];
  }

  const valorParcela = Math.round((valor / numeroParcelas) * 100) / 100;
  const lancamentos: LancamentoGerado[] = [];
  let somaAcumulada = 0;

  for (let i = 1; i <= numeroParcelas; i++) {
    const valorDaVez = i === numeroParcelas ? Math.round((valor - somaAcumulada) * 100) / 100 : valorParcela;
    somaAcumulada += valorDaVez;
    lancamentos.push({
      data: somarMesesData(dataCompra, i - 1),
      descricao: `${descricaoBase} (parcela ${i}/${numeroParcelas})`,
      valor: valorDaVez,
    });
  }

  return lancamentos;
}
