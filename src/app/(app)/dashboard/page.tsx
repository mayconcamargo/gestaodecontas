import { Cabecalho } from "@/components/layout/Cabecalho";
import { Trilho } from "@/components/dashboard/Trilho";
import { CardsBuckets } from "@/components/dashboard/CardsBuckets";
import { Diagnostico } from "@/components/dashboard/Diagnostico";
import { EvolucaoMensal, PizzaCategorias } from "@/components/dashboard/Graficos";
import { carregarMes, serieMeses } from "@/lib/dados";
import { calcularResumo, gerarDiagnostico } from "@/lib/calculos";
import { competenciaAtual, brl } from "@/lib/format";

export default async function Dashboard({
  searchParams,
}: { searchParams: Promise<{ mes?: string }> }) {
  const { mes = competenciaAtual() } = await searchParams;

  const { lancamentos, renda, config } = await carregarMes(mes);
  const serie = await serieMeses(mes);

  const resumo = calcularResumo(lancamentos, renda, config);
  const alertas = gerarDiagnostico(resumo, lancamentos);

  const porCategoria = new Map<string, { nome: string; valor: number; cor: string }>();
  for (const l of lancamentos) {
    const c = l.categorias;
    if (!c) continue;
    const atual = porCategoria.get(c.id) ?? { nome: c.nome, valor: 0, cor: c.cor };
    atual.valor += Number(l.valor);
    porCategoria.set(c.id, atual);
  }
  const fatias = [...porCategoria.values()].sort((a, b) => b.valor - a.valor);

  return (
    <div className="space-y-6">
      <Cabecalho
        titulo="Dashboard"
        descricao={`Gasto no mês: ${brl(resumo.totalGasto)} · Sobra: ${brl(resumo.sobra)}`}
        mes={mes}
      />
      <Trilho resumo={resumo} />
      <CardsBuckets resumo={resumo} />
      <div className="grid lg:grid-cols-2 gap-4">
        <EvolucaoMensal dados={serie} />
        <PizzaCategorias dados={fatias} />
      </div>
      <Diagnostico alertas={alertas} />
    </div>
  );
}
