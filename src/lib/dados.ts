import { criarClienteServidor } from "./supabase/server";
import { intervaloMes, somarMeses, nomeMes } from "./format";
import type { Bucket, Categoria, Config, Lancamento, Receita } from "./types";

const CONFIG_PADRAO: Config = {
  pct_necessidades: 50, pct_desejos: 30, pct_prioridades: 20,
  modelo_orcamento: "50-30-20", menu_itens_ocultos: [], usar_patrimonio_como_renda: false,
  subconta_renda_id: null,
};

export async function carregarMes(mes: string) {
  const supabase = await criarClienteServidor();
  const { inicio, fim } = intervaloMes(mes);

  const [lanc, rec, cfg, cats, subcontas] = await Promise.all([
    supabase.from("lancamentos")
      .select("*, categorias(id, nome, bucket, cor)")
      .gte("data", inicio).lte("data", fim)
      .order("data", { ascending: false }),
    supabase.from("receitas").select("*").lte("competencia", inicio),
    supabase.from("configuracoes")
      .select("pct_necessidades, pct_desejos, pct_prioridades, modelo_orcamento, menu_itens_ocultos, usar_patrimonio_como_renda, subconta_renda_id")
      .maybeSingle(),
    supabase.from("categorias").select("*").order("bucket").order("nome"),
    supabase.from("subcontas_externas").select("saldo"),
  ]);

  const receitas = ((rec.data ?? []) as Receita[])
    .filter((r) => r.recorrente || r.competencia === inicio);

  const config = (cfg.data ?? CONFIG_PADRAO) as Config;

  // "não tenho renda fixa que cai todo mês" — quando ligado, a renda usada
  // no método inteiro (Trilho, metas, Diagnóstico) é sempre o saldo atual
  // do Patrimônio, recalculado na hora, em vez da soma das entradas de
  // Renda daquele mês (que ainda ficam registradas, só não contam pro cálculo).
  const renda = config.usar_patrimonio_como_renda
    ? (subcontas.data ?? []).reduce((s, sc) => s + Number(sc.saldo), 0)
    : receitas.reduce((s, r) => s + Number(r.valor), 0);

  return {
    lancamentos: (lanc.data ?? []) as Lancamento[],
    categorias: (cats.data ?? []) as Categoria[],
    receitas,
    renda,
    config,
  };
}

/** Série dos últimos N meses para o gráfico de evolução. */
export async function serieMeses(mesFinal: string, quantidade = 6) {
  const supabase = await criarClienteServidor();
  const primeiro = somarMeses(mesFinal, -(quantidade - 1));
  const { inicio } = intervaloMes(primeiro);
  const { fim } = intervaloMes(mesFinal);

  const { data } = await supabase.from("lancamentos")
    .select("data, valor, categorias(bucket)")
    .gte("data", inicio).lte("data", fim);

  const mapa = new Map<string, Record<Bucket, number>>();
  for (let i = 0; i < quantidade; i++) {
    mapa.set(somarMeses(primeiro, i), { necessidade: 0, desejo: 0, prioridade: 0 });
  }

  type LinhaSerie = {
    data: string; valor: number;
    categorias: { bucket: Bucket } | { bucket: Bucket }[] | null;
  };

  for (const l of (data ?? []) as unknown as LinhaSerie[]) {
    const chave = l.data.slice(0, 7);
    const cat = Array.isArray(l.categorias) ? l.categorias[0] : l.categorias;
    const alvo = mapa.get(chave);
    if (alvo && cat?.bucket) alvo[cat.bucket] += Number(l.valor);
  }

  return [...mapa.entries()].map(([mes, v]) => ({
    mes,
    rotulo: nomeMes(mes).split(" de ")[0].slice(0, 3),
    ...v,
  }));
}

/**
 * Média mensal histórica de gasto por categoria, nos meses ANTERIORES ao mês
 * informado (não inclui o mês atual — senão a comparação seria contra si
 * mesma). Divide sempre pelo tamanho da janela, não só pelos meses com dado,
 * então uma categoria usada uma única vez nos últimos 3 meses tem média
 * baixa (conservador: evita marcar o primeiro uso de uma categoria como
 * anomalia).
 */
export async function mediaGastoPorCategoria(mesAtual: string, meses = 3): Promise<Map<string, number>> {
  const supabase = await criarClienteServidor();
  const primeiro = somarMeses(mesAtual, -meses);
  const ultimoAnterior = somarMeses(mesAtual, -1);
  const { inicio } = intervaloMes(primeiro);
  const { fim } = intervaloMes(ultimoAnterior);

  const { data } = await supabase.from("lancamentos")
    .select("valor, categoria_id")
    .gte("data", inicio).lte("data", fim);

  const totalPorCategoria = new Map<string, number>();
  for (const l of (data ?? []) as { valor: number; categoria_id: string }[]) {
    totalPorCategoria.set(l.categoria_id, (totalPorCategoria.get(l.categoria_id) ?? 0) + Number(l.valor));
  }

  const medias = new Map<string, number>();
  for (const [categoriaId, total] of totalPorCategoria) {
    medias.set(categoriaId, total / meses);
  }
  return medias;
}
