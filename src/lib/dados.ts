import { criarClienteServidor } from "./supabase/server";
import { intervaloMes, somarMeses, nomeMes } from "./format";
import type { Bucket, Categoria, Config, Lancamento, Receita } from "./types";

const CONFIG_PADRAO: Config = {
  pct_necessidades: 50, pct_desejos: 30, pct_prioridades: 20,
};

export async function carregarMes(mes: string) {
  const supabase = await criarClienteServidor();
  const { inicio, fim } = intervaloMes(mes);

  const [lanc, rec, cfg, cats] = await Promise.all([
    supabase.from("lancamentos")
      .select("*, categorias(id, nome, bucket, cor)")
      .gte("data", inicio).lte("data", fim)
      .order("data", { ascending: false }),
    supabase.from("receitas").select("*").lte("competencia", inicio),
    supabase.from("configuracoes")
      .select("pct_necessidades, pct_desejos, pct_prioridades").maybeSingle(),
    supabase.from("categorias").select("*").order("bucket").order("nome"),
  ]);

  const receitas = ((rec.data ?? []) as Receita[])
    .filter((r) => r.recorrente || r.competencia === inicio);

  return {
    lancamentos: (lanc.data ?? []) as Lancamento[],
    categorias: (cats.data ?? []) as Categoria[],
    receitas,
    renda: receitas.reduce((s, r) => s + Number(r.valor), 0),
    config: (cfg.data ?? CONFIG_PADRAO) as Config,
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
