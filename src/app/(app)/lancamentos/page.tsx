import { Cabecalho } from "@/components/layout/Cabecalho";
import { FormLancamentos } from "@/components/lancamentos/FormLancamentos";
import { TabelaLancamentos } from "@/components/lancamentos/TabelaLancamentos";
import { carregarMes } from "@/lib/dados";
import { competenciaAtual, brl } from "@/lib/format";
import { obterAssinatura, LIMITE_GRATIS, LIMITES_ATIVOS } from "@/lib/planos";

export default async function Lancamentos({
  searchParams,
}: { searchParams: Promise<{ mes?: string }> }) {
  const { mes = competenciaAtual() } = await searchParams;
  const [{ lancamentos, categorias }, assinatura] = await Promise.all([
    carregarMes(mes),
    obterAssinatura(),
  ]);
  const total = lancamentos.reduce((s, l) => s + Number(l.valor), 0);

  const bloquearPadrao = LIMITES_ATIVOS && assinatura.plano !== "pro";
  const limite = !LIMITES_ATIVOS || assinatura.plano === "pro"
    ? null
    : `${lancamentos.length}/${LIMITE_GRATIS.lancamentosPorMes} lançamentos no plano grátis`;

  return (
    <div className="space-y-6">
      <Cabecalho titulo="Lançamentos"
        descricao={`${lancamentos.length} no mês · ${brl(total)}${limite ? ` · ${limite}` : ""}`} mes={mes} />
      <FormLancamentos categorias={categorias} bloquearPadrao={bloquearPadrao} />
      <TabelaLancamentos itens={lancamentos} categorias={categorias} bloquearPadrao={bloquearPadrao} />
    </div>
  );
}
