export type TransacaoExtrato = {
  data: string; // YYYY-MM-DD
  descricao: string;
  valor: number; // sempre positivo — só importamos débitos (gastos saem daqui, renda é lançada à parte)
  fitid: string | null;
};

export type ResultadoParse = {
  transacoes: TransacaoExtrato[];
  erro?: string;
};

// ---------- OFX ----------
// OFX 1.x (SGML) frequentemente não fecha as tags — <STMTTRN> pode não ter
// </STMTTRN> correspondente. Por isso: split pela tag de abertura em vez de
// tentar casar abertura+fechamento com regex (mais simples e robusto contra
// SGML malformado do que parsear como XML estrito).

function extrairTag(bloco: string, tag: string): string | null {
  const m = bloco.match(new RegExp(`<${tag}>([^<\r\n]*)`, "i"));
  return m ? m[1].trim() : null;
}

function parseDataOfx(bruta: string): string | null {
  const m = bruta.match(/^(\d{4})(\d{2})(\d{2})/);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
}

export function parseOfx(conteudo: string): ResultadoParse {
  const blocos = conteudo.split(/<STMTTRN>/i).slice(1);
  if (!blocos.length) {
    return { transacoes: [], erro: "Não encontramos transações nesse arquivo OFX. Confira se o arquivo não está corrompido." };
  }

  const transacoes: TransacaoExtrato[] = [];
  for (const bloco of blocos) {
    const dataRaw = extrairTag(bloco, "DTPOSTED");
    const valorRaw = extrairTag(bloco, "TRNAMT");
    const memo = extrairTag(bloco, "MEMO") ?? extrairTag(bloco, "NAME");
    const fitid = extrairTag(bloco, "FITID");
    if (!dataRaw || !valorRaw) continue;

    const data = parseDataOfx(dataRaw);
    const valorNum = Number(valorRaw.replace(",", "."));
    if (!data || !Number.isFinite(valorNum) || valorNum >= 0) continue; // só débitos (negativo no extrato)

    transacoes.push({ data, descricao: memo || "Transação importada", valor: Math.abs(valorNum), fitid: fitid || null });
  }

  if (!transacoes.length) {
    return { transacoes: [], erro: "Nenhuma transação de saída (débito) encontrada nesse arquivo." };
  }
  return { transacoes };
}

/**
 * Saldo declarado no próprio extrato OFX (tag <LEDGERBAL>, padrão em todo
 * banco) — usado pra pré-preencher o saldo de uma subconta em Patrimônio
 * sem o usuário precisar digitar/consultar o valor à mão.
 */
export function extrairSaldoOfx(conteudo: string): { saldo: number; dataEm: string | null } | null {
  const inicio = conteudo.search(/<LEDGERBAL>/i);
  if (inicio === -1) return null;
  const bloco = conteudo.slice(inicio, inicio + 300); // BALAMT/DTASOF sempre logo em seguida

  const balRaw = extrairTag(bloco, "BALAMT");
  if (!balRaw) return null;
  const saldo = Number(balRaw.replace(",", "."));
  if (!Number.isFinite(saldo)) return null;

  const dataRaw = extrairTag(bloco, "DTASOF");
  return { saldo, dataEm: dataRaw ? parseDataOfx(dataRaw) : null };
}

// ---------- CSV ----------
// Sem padrão entre bancos — detecta delimitador e casa o cabeçalho por
// palavras-chave conhecidas em português. Se não reconhecer as 3 colunas
// necessárias, falha com uma mensagem clara (sugerindo OFX) em vez de
// adivinhar errado.

const ALIASES_DATA = ["data", "date"];
const ALIASES_DESCRICAO = ["descrição", "descricao", "histórico", "historico", "lançamento", "lancamento", "detalhes", "título", "titulo"];
const ALIASES_VALOR = ["valor", "montante", "amount"];

function detectarDelimitador(linha: string): "," | ";" {
  const virgulas = (linha.match(/,/g) ?? []).length;
  const pontoVirgulas = (linha.match(/;/g) ?? []).length;
  return pontoVirgulas > virgulas ? ";" : ",";
}

function normalizarCabecalho(s: string) {
  return s.trim().toLowerCase().replace(/^"|"$/g, "");
}

function parseLinhaCsv(linha: string, delim: string): string[] {
  const campos: string[] = [];
  let atual = "";
  let dentroAspas = false;
  for (const c of linha) {
    if (c === '"') { dentroAspas = !dentroAspas; continue; }
    if (c === delim && !dentroAspas) { campos.push(atual); atual = ""; continue; }
    atual += c;
  }
  campos.push(atual);
  return campos;
}

/** Confere que a data existe de verdade (não só o formato) — "31/02" ou mês 13 não passam. */
function dataValida(ano: number, mes: number, dia: number): boolean {
  if (mes < 1 || mes > 12 || dia < 1 || dia > 31) return false;
  const d = new Date(ano, mes - 1, dia);
  return d.getFullYear() === ano && d.getMonth() === mes - 1 && d.getDate() === dia;
}

function parseDataCsv(raw: string): string | null {
  const s = raw.trim();
  let m = s.match(/^(\d{2})[/-](\d{2})[/-](\d{4})$/);
  if (m) {
    const [, dia, mes, ano] = m;
    return dataValida(Number(ano), Number(mes), Number(dia)) ? `${ano}-${mes}-${dia}` : null;
  }
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) {
    const [, ano, mes, dia] = m;
    return dataValida(Number(ano), Number(mes), Number(dia)) ? s : null;
  }
  return null;
}

function parseValorCsv(raw: string): number | null {
  const limpo = raw.trim().replace(/[R$\s]/g, "");
  if (!limpo) return null;
  const normalizado = limpo.includes(",") ? limpo.replace(/\./g, "").replace(",", ".") : limpo;
  const n = Number(normalizado);
  return Number.isFinite(n) ? n : null;
}

// CSV não tem um ID único de transação como o FITID do OFX. Pra ainda assim
// detectar reimportação do mesmo arquivo (mesma dedupe já usada pro OFX, via
// índice único (user_id, fitid)), geramos um fitid sintético a partir do
// nome do arquivo + data + descrição + valor de cada linha — determinístico,
// então reimportar o mesmo arquivo produz os mesmos fitids.
function hashSimples(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = (h * 33) ^ s.charCodeAt(i);
  return (h >>> 0).toString(36);
}

function fitidSinteticoCsv(nomeArquivo: string, data: string, descricao: string, valor: number): string {
  const chave = `${nomeArquivo}|${data}|${descricao.trim().toLowerCase()}|${valor.toFixed(2)}`;
  return `csv:${hashSimples(chave)}`;
}

export function parseCsv(conteudo: string, nomeArquivo = "extrato.csv"): ResultadoParse {
  const linhas = conteudo.split(/\r?\n/).filter((l) => l.trim());
  if (linhas.length < 2) {
    return { transacoes: [], erro: "Arquivo CSV vazio ou sem linhas suficientes." };
  }

  const delim = detectarDelimitador(linhas[0]);
  const cabecalho = parseLinhaCsv(linhas[0], delim).map(normalizarCabecalho);
  const idxData = cabecalho.findIndex((c) => ALIASES_DATA.some((a) => c.includes(a)));
  const idxDescricao = cabecalho.findIndex((c) => ALIASES_DESCRICAO.some((a) => c.includes(a)));
  const idxValor = cabecalho.findIndex((c) => ALIASES_VALOR.some((a) => c.includes(a)));

  if (idxData === -1 || idxDescricao === -1 || idxValor === -1) {
    return { transacoes: [], erro: "Não reconhecemos as colunas desse CSV (esperamos data, descrição e valor). Tente exportar em OFX." };
  }

  const transacoes: TransacaoExtrato[] = [];
  for (const linha of linhas.slice(1)) {
    const campos = parseLinhaCsv(linha, delim);
    const data = parseDataCsv(campos[idxData] ?? "");
    const valorNum = parseValorCsv(campos[idxValor] ?? "");
    const descricao = campos[idxDescricao]?.trim();
    if (!data || valorNum === null || !descricao || valorNum >= 0) continue;
    const valorAbs = Math.abs(valorNum);
    transacoes.push({ data, descricao, valor: valorAbs, fitid: fitidSinteticoCsv(nomeArquivo, data, descricao, valorAbs) });
  }

  if (!transacoes.length) {
    return { transacoes: [], erro: "Nenhuma transação de saída (valor negativo) encontrada nesse arquivo." };
  }
  return { transacoes };
}

// ---------- Ponto de entrada ----------

export function parseExtrato(nomeArquivo: string, conteudo: string): ResultadoParse {
  const nome = nomeArquivo.toLowerCase();
  if (nome.endsWith(".ofx")) return parseOfx(conteudo);
  if (nome.endsWith(".csv")) return parseCsv(conteudo, nomeArquivo);
  if (/<ofx>|<stmttrn>/i.test(conteudo)) return parseOfx(conteudo);
  return parseCsv(conteudo, nomeArquivo);
}
