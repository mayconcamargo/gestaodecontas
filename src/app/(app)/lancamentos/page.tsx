import Link from "next/link";
import { Upload } from "lucide-react";
import { Cabecalho } from "@/components/layout/Cabecalho";
import { SeloBeta } from "@/components/layout/SeloBeta";
import { FormLancamentos } from "@/components/lancamentos/FormLancamentos";
import { TabelaLancamentos } from "@/components/lancamentos/TabelaLancamentos";
import { carregarMes } from "@/lib/dados";
import { competenciaAtual, brl } from "@/lib/format";

export default async function Lancamentos({
  searchParams,
}: { searchParams: Promise<{ mes?: string }> }) {
  const { mes = competenciaAtual() } = await searchParams;
  const { lancamentos, categorias } = await carregarMes(mes);
  const total = lancamentos.reduce((s, l) => s + Number(l.valor), 0);

  return (
    <div className="space-y-6">
      <Cabecalho titulo="Lançamentos"
        descricao={`${lancamentos.length} no mês · ${brl(total)}`} mes={mes}
        acao={
          <Link href="/lancamentos/importar" className="btn btn-claro">
            <Upload size={16} /> Importar extrato <SeloBeta />
          </Link>
        } />
      <FormLancamentos categorias={categorias} bloquearPadrao={false} />
      <TabelaLancamentos itens={lancamentos} categorias={categorias} bloquearPadrao={false} />
    </div>
  );
}
