export const brl = (v: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })
    .format(Number.isFinite(v) ? v : 0);

export const pct = (v: number, casas = 0) =>
  `${(Number.isFinite(v) ? v : 0).toFixed(casas).replace(".", ",")}%`;

/**
 * Converte texto digitado em formato brasileiro para número.
 * Se houver vírgula, ela é o separador decimal e pontos são de milhar
 * ("1.500,00" -> 1500). Sem vírgula, o ponto (se houver) é o decimal.
 */
export function parseValor(v: string): number {
  const s = v.trim();
  if (!s) return NaN;
  if (s.includes(",")) return Number(s.replace(/\./g, "").replace(",", "."));
  return Number(s);
}

/** "2026-07" -> "julho de 2026" */
export function nomeMes(competencia: string) {
  const [ano, mes] = competencia.split("-").map(Number);
  return new Date(ano, mes - 1, 1)
    .toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
}

/** "2026-07" -> { inicio: "2026-07-01", fim: "2026-07-31" } */
export function intervaloMes(competencia: string) {
  const [ano, mes] = competencia.split("-").map(Number);
  const ultimo = new Date(ano, mes, 0).getDate();
  const p = (n: number) => String(n).padStart(2, "0");
  return { inicio: `${ano}-${p(mes)}-01`, fim: `${ano}-${p(mes)}-${p(ultimo)}` };
}

/** Qual parcela cai num mês, dado o plano de parcelamento de uma conta fixa — null se fora do intervalo (não gera/já quitou). */
export function parcelaDoMes(
  mes: string, parcelasMesInicio: string, parcelasInicial: number, parcelasTotal: number
): number | null {
  const [anoI, mesI] = parcelasMesInicio.slice(0, 7).split("-").map(Number);
  const [ano, m] = mes.split("-").map(Number);
  const decorridos = (ano - anoI) * 12 + (m - mesI);
  const parcela = parcelasInicial + decorridos;
  return parcela >= 1 && parcela <= parcelasTotal ? parcela : null;
}

/** Já passou da última parcela na competência dada? Pra mostrar o badge "Quitado" — diferente de parcelaDoMes(), não confunde "ainda não começou" com "já terminou". */
export function excedeuUltimaParcela(mes: string, parcelasMesInicio: string, parcelasInicial: number, parcelasTotal: number): boolean {
  const [anoI, mesI] = parcelasMesInicio.slice(0, 7).split("-").map(Number);
  const [ano, m] = mes.split("-").map(Number);
  const decorridos = (ano - anoI) * 12 + (m - mesI);
  return parcelasInicial + decorridos > parcelasTotal;
}

export function competenciaAtual() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function somarMeses(competencia: string, delta: number) {
  const [ano, mes] = competencia.split("-").map(Number);
  const d = new Date(ano, mes - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export const dataBR = (iso: string) => {
  const [a, m, d] = iso.split("-");
  return `${d}/${m}/${a}`;
};

/** Soma N meses a uma data "YYYY-MM-DD" (não "YYYY-MM"), mantendo o dia (ou o último dia do mês, se não existir). */
export function somarMesesData(dataIso: string, meses: number): string {
  const [ano, mes, dia] = dataIso.split("-").map(Number);
  const d = new Date(ano, mes - 1 + meses, dia);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
