import Link from "next/link";
import { Lock } from "lucide-react";
import { Cabecalho } from "@/components/layout/Cabecalho";
import { Trilho } from "@/components/dashboard/Trilho";
import { CardsBuckets } from "@/components/dashboard/CardsBuckets";
import { Diagnostico } from "@/components/dashboard/Diagnostico";
import { EvolucaoMensal, PizzaCategorias, LancamentosPorStatus, LancamentosPorCategoria } from "@/components/dashboard/Graficos";
import { carregarMes, serieMeses, mediaGastoPorCategoria } from "@/lib/dados";
import { calcularResumo, gerarDiagnostico } from "@/lib/calculos";
import { obterAssinatura, LIMITES_ATIVOS } from "@/lib/planos";
import { competenciaAtual, brl } from "@/lib/format";

export default async function Dashboard({
  searchParams,
}: { searchParams: Promise<{ mes?: string }> }) {
  const { mes = competenciaAtual() } = await searchParams;

  const [{ lancamentos, renda, config }, assinatura, medias] = await Promise.all([
    carregarMes(mes),
    obterAssinatura(),
    mediaGastoPorCategoria(mes),
  ]);
  const graficosBloqueados = LIMITES_ATIVOS && assinatura.plano !== "pro";
  const serie = graficosBloqueados ? [] : await serieMeses(mes);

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
      />
      <Trilho resumo={resumo} />
      <CardsBuckets resumo={resumo} />
      {graficosBloqueados ? (
        <section className="card flex flex-col items-center justify-center text-center gap-2 py-12">
          <Lock size={18} className="text-fraco" />
          <p className="text-sm">
            <span className="font-medium">Evolução mensal e por categoria</span> é um recurso do plano Pro vitalício.
          </p>
          <Link href="/configuracoes" className="btn-pro mt-2">Fazer upgrade</Link>
        </section>
      ) : (
        <div className="grid lg:grid-cols-2 gap-4">
          <EvolucaoMensal dados={serie} />
          <PizzaCategorias dados={fatias} />
        </div>
      )}
      {graficosBloqueados ? (
        <section className="card flex flex-col items-center justify-center text-center gap-2 py-12">
          <Lock size={18} className="text-fraco" />
          <p className="text-sm">
            <span className="font-medium">Lançamentos por status e por categoria</span> são um recurso do plano Pro vitalício.
          </p>
          <Link href="/configuracoes" className="btn-pro mt-2">Fazer upgrade</Link>
        </section>
      ) : (
        <div className="grid lg:grid-cols-2 gap-4">
          <LancamentosPorStatus dados={porStatus} />
          <LancamentosPorCategoria dados={porCategoriaContagem} />
        </div>
      )}
      <Diagnostico alertas={alertas} />
    </div>
  );
}
