import { Cabecalho } from "@/components/layout/Cabecalho";
import { Trilho } from "@/components/dashboard/Trilho";
import { CardsBuckets } from "@/components/dashboard/CardsBuckets";
import { ResumoBaseZero } from "@/components/dashboard/ResumoBaseZero";
import { Diagnostico } from "@/components/dashboard/Diagnostico";
import { EvolucaoMensal, PizzaCategorias, LancamentosPorStatus, LancamentosPorCategoria } from "@/components/dashboard/Graficos";
import { carregarMes, serieMeses, mediaGastoPorCategoria } from "@/lib/dados";
import { calcularResumo, calcularResumoBaseZero, gerarDiagnostico, gerarDiagnosticoBaseZero } from "@/lib/calculos";
import { criarClienteServidor } from "@/lib/supabase/server";
import { competenciaAtual, brl } from "@/lib/format";
import type { Categoria, MetaCategoria } from "@/lib/types";

export default async function Dashboard({
  searchParams,
}: { searchParams: Promise<{ mes?: string }> }) {
  const { mes = competenciaAtual() } = await searchParams;

  const [{ lancamentos, renda, config }, serie, medias] = await Promise.all([
    carregarMes(mes),
    serieMeses(mes),
    mediaGastoPorCategoria(mes),
  ]);

  const ehBaseZero = config.modelo_orcamento === "base-zero";

  // Só busca o que o modelo 50/30/20 não precisa (categorias completas +
  // metas por categoria) quando o usuário de fato está no Base Zero — não
  // vale pagar essa query extra pra quem está no modelo padrão.
  let categorias: Categoria[] = [];
  let metas: MetaCategoria[] = [];
  if (ehBaseZero) {
    const supabase = await criarClienteServidor();
    const [{ data: catsData }, { data: metasData }] = await Promise.all([
      supabase.from("categorias").select("*").order("bucket").order("nome"),
      supabase.from("metas_categoria").select("*"),
    ]);
    categorias = (catsData ?? []) as Categoria[];
    metas = (metasData ?? []) as MetaCategoria[];
  }

  const resumo = ehBaseZero ? null : calcularResumo(lancamentos, renda, config);
  const resumoBaseZero = ehBaseZero ? calcularResumoBaseZero(lancamentos, renda, categorias, metas) : null;
  const alertas = resumo
    ? gerarDiagnostico(resumo, lancamentos, medias)
    : gerarDiagnosticoBaseZero(resumoBaseZero!, lancamentos, medias);

  const totalGasto = resumo ? resumo.totalGasto : resumoBaseZero!.totalGasto;
  const sobra = resumo ? resumo.sobra : resumoBaseZero!.sobra;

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
        descricao={`Gasto no mês: ${brl(totalGasto)} · Sobra: ${brl(sobra)}`}
        mes={mes}
        ajuda="dashboard"
      />
      {resumo ? (
        <>
          <Trilho resumo={resumo} />
          <CardsBuckets resumo={resumo} />
        </>
      ) : (
        <ResumoBaseZero resumo={resumoBaseZero!} />
      )}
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
