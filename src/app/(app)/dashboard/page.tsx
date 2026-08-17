import { Cabecalho } from "@/components/layout/Cabecalho";
import { Trilho } from "@/components/dashboard/Trilho";
import { CardsBuckets } from "@/components/dashboard/CardsBuckets";
import { CardPatrimonio } from "@/components/dashboard/CardPatrimonio";
import { Diagnostico } from "@/components/dashboard/Diagnostico";
import { EvolucaoMensal, PizzaCategorias, LancamentosPorStatus, LancamentosPorCategoria } from "@/components/dashboard/Graficos";
import { carregarMes, serieMeses, mediaGastoPorCategoria } from "@/lib/dados";
import { calcularResumo, gerarDiagnostico } from "@/lib/calculos";
import { competenciaAtual, brl } from "@/lib/format";
import { criarClienteServidor } from "@/lib/supabase/server";
import type { ContaExterna, SubcontaExterna } from "@/lib/types";

export default async function Dashboard({
  searchParams,
}: { searchParams: Promise<{ mes?: string }> }) {
  const { mes = competenciaAtual() } = await searchParams;
  const supabase = await criarClienteServidor();

  const [{ lancamentos, renda, config }, serie, medias, { data: contasData }, { data: subcontasData }] = await Promise.all([
    carregarMes(mes),
    serieMeses(mes),
    mediaGastoPorCategoria(mes),
    supabase.from("contas_externas").select("*"),
    supabase.from("subcontas_externas").select("saldo"),
  ]);

  const contasExternas = (contasData ?? []) as ContaExterna[];
  const totalPatrimonio = ((subcontasData ?? []) as Pick<SubcontaExterna, "saldo">[])
    .reduce((soma, s) => soma + Number(s.saldo), 0);

  const resumo = calcularResumo(lancamentos, renda, config);
  const alertas = gerarDiagnostico(resumo, lancamentos, medias);

  const porCategoria = new Map<string, { nome: string; valor: number; cor: string }>();
  for (const l of lancamentos) {
    const c = l.categorias;
    if (!c) continue;
    const atual = porCategoria.get(c.id) ?? { nome: c.nome, valor: 0, cor: c.cor };
    atual.valor += Number(l.valor);
    porCategoria.set(c.id, atual);
  }
  const fatias = [...porCategoria.values()].sort((a, b) => b.valor - a.valor);

  const contagemStatus = { Pago: 0, "A pagar": 0 };
  for (const l of lancamentos) contagemStatus[l.pago ? "Pago" : "A pagar"] += 1;
  const porStatus = [
    { nome: "Pago", valor: contagemStatus.Pago, cor: "#2F9E5E" },
    { nome: "A pagar", valor: contagemStatus["A pagar"], cor: "#F08A24" },
  ].filter((s) => s.valor > 0);

  const contagemPorCategoria = new Map<string, { nome: string; cor: string; quantidade: number }>();
  for (const l of lancamentos) {
    const c = l.categorias;
    if (!c) continue;
    const atual = contagemPorCategoria.get(c.id) ?? { nome: c.nome, cor: c.cor, quantidade: 0 };
    atual.quantidade += 1;
    contagemPorCategoria.set(c.id, atual);
  }
  const porCategoriaContagem = [...contagemPorCategoria.values()].sort((a, b) => b.quantidade - a.quantidade);

  return (
    <div className="space-y-6">
      <Cabecalho
        titulo="Dashboard"
        descricao={`Gasto no mês: ${brl(resumo.totalGasto)} · Sobra: ${brl(resumo.sobra)}`}
        mes={mes}
        ajuda="dashboard"
      />
      <Trilho resumo={resumo} />
      <CardsBuckets resumo={resumo} />
      <CardPatrimonio total={totalPatrimonio} qtdContas={contasExternas.length} />
      <div className="grid lg:grid-cols-2 gap-4">
        <EvolucaoMensal dados={serie} />
        <PizzaCategorias dados={fatias} />
      </div>
      <div className="grid lg:grid-cols-2 gap-4">
        <LancamentosPorStatus dados={porStatus} />
        <LancamentosPorCategoria dados={porCategoriaContagem} />
      </div>
      <Diagnostico alertas={alertas} mes={mes} />
    </div>
  );
}
