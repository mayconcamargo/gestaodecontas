import Link from "next/link";
import { Upload } from "lucide-react";
import { Cabecalho } from "@/components/layout/Cabecalho";
import { SeloBeta } from "@/components/layout/SeloBeta";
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
        descricao={`${lancamentos.length} no mês · ${brl(total)}${limite ? ` · ${limite}` : ""}`} mes={mes}
        acao={
          <Link href="/lancamentos/importar" className="btn btn-claro">
            <Upload size={16} /> Importar extrato <SeloBeta />
          </Link>
        } />
      <FormLancamentos categorias={categorias} bloquearPadrao={bloquearPadrao} />
      <TabelaLancamentos itens={lancamentos} categorias={categorias} bloquearPadrao={bloquearPadrao} />
    </div>
  );
}
