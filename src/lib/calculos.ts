import type { Bucket, Categoria, Config, Lancamento, MetaCategoria } from "./types";
import { ROTULO_BUCKET } from "./types";
import { brl } from "./format";

/** Acima de quantas vezes a média histórica um gasto vira "fora do padrão". */
const LIMIAR_ANOMALIA = 3;
/** Diferença mínima em R$ pra não marcar variações pequenas (ex.: R$3 → R$10 é "3x" mas irrelevante). */
const DIFERENCA_MINIMA_ANOMALIA = 50;

export type ResumoBucket = {
  bucket: Bucket; rotulo: string; gasto: number; meta: number;
  percentualDaRenda: number; percentualDaMeta: number;
  saldo: number; // positivo = ainda cabe; negativo = estourou
};

export type Resumo = {
  renda: number; totalGasto: number; sobra: number;
  buckets: Record<Bucket, ResumoBucket>; lista: ResumoBucket[];
};

const CHAVE_META: Record<Bucket, keyof Config> = {
  necessidade: "pct_necessidades",
  desejo: "pct_desejos",
  prioridade: "pct_prioridades",
};

export function calcularResumo(
  lancamentos: Lancamento[], renda: number, config: Config
): Resumo {
  const gastos: Record<Bucket, number> = { necessidade: 0, desejo: 0, prioridade: 0 };
  for (const l of lancamentos) {
    const b = l.categorias?.bucket;
    if (b) gastos[b] += Number(l.valor);
  }

  const montar = (bucket: Bucket): ResumoBucket => {
    const gasto = gastos[bucket];
    const meta = (renda * Number(config[CHAVE_META[bucket]])) / 100;
    return {
      bucket,
      rotulo: ROTULO_BUCKET[bucket],
      gasto,
      meta,
      percentualDaRenda: renda > 0 ? (gasto / renda) * 100 : 0,
      percentualDaMeta: meta > 0 ? (gasto / meta) * 100 : 0,
      saldo: meta - gasto,
    };
  };

  const buckets = {
    necessidade: montar("necessidade"),
    desejo: montar("desejo"),
    prioridade: montar("prioridade"),
  };
  const totalGasto = gastos.necessidade + gastos.desejo + gastos.prioridade;

  return {
    renda, totalGasto, sobra: renda - totalGasto, buckets,
    lista: [buckets.necessidade, buckets.desejo, buckets.prioridade],
  };
}

type TotalPorCategoria = { nome: string; bucket: Bucket; total: number };

/** Soma os lançamentos por categoria — usado tanto no diagnóstico 50/30/20 quanto no base zero. */
function agruparPorCategoria(lancamentos: Lancamento[]): Map<string, TotalPorCategoria> {
  const porCategoria = new Map<string, TotalPorCategoria>();
  for (const l of lancamentos) {
    const c = l.categorias;
    if (!c) continue;
    const atual = porCategoria.get(c.id) ?? { nome: c.nome, bucket: c.bucket, total: 0 };
    atual.total += Number(l.valor);
    porCategoria.set(c.id, atual);
  }
  return porCategoria;
}

/** Categoria com gasto muito acima da própria média histórica — mesmo alerta nos dois modelos. */
function alertasAnomalia(porCategoria: Map<string, TotalPorCategoria>, mediasHistoricas?: Map<string, number>): Alerta[] {
  if (!mediasHistoricas) return [];
  const alertas: Alerta[] = [];
  for (const [categoriaId, info] of porCategoria) {
    const media = mediasHistoricas.get(categoriaId);
    if (!media || media <= 0) continue;
    if (info.total < media * LIMIAR_ANOMALIA) continue;
    if (info.total - media < DIFERENCA_MINIMA_ANOMALIA) continue;

    alertas.push({
      nivel: "atencao",
      titulo: `Gasto fora do padrão em ${info.nome}`,
      texto: `Você já gastou ${brl(info.total)} em ${info.nome} este mês — ${(info.total / media).toFixed(1)}x a média dos últimos meses (${brl(media)}).`,
      acoes: [{ texto: `Revisar os lançamentos de ${info.nome} este mês`, href: "/lancamentos" }],
    });
  }
  return alertas;
}

export type AcaoAlerta = { texto: string; href?: string };

export type Alerta = {
  nivel: "critico" | "atencao" | "bom";
  titulo: string; texto: string; acoes: AcaoAlerta[];
};

/**
 * Aponta o vilão do mês e sugere saídas: reduzir fixo, aumentar renda ou
 * cortar desejos. `mediasHistoricas` (categoria_id → média mensal dos meses
 * anteriores) é opcional — quando informado, também aponta categorias com
 * gasto muito acima do padrão histórico (sem IA nenhuma, só comparação com
 * a própria média).
 */
export function gerarDiagnostico(
  resumo: Resumo, lancamentos: Lancamento[], mediasHistoricas?: Map<string, number>
): Alerta[] {
  const alertas: Alerta[] = [];
  const { renda, buckets } = resumo;

  // não depende de renda cadastrada — roda sempre, mesmo antes do early
  // return abaixo, pra não esconder um gasto fora do padrão só porque a
  // pessoa ainda não lançou a renda do mês.
  const porCategoria = agruparPorCategoria(lancamentos);
  alertas.push(...alertasAnomalia(porCategoria, mediasHistoricas));

  if (renda <= 0) {
    alertas.push({
      nivel: "atencao",
      titulo: "Cadastre sua renda do mês",
      texto: "Sem renda cadastrada não dá para calcular as metas de 50, 30 e 20 por cento.",
      acoes: [{ texto: "Abrir a página Renda e lançar o salário do mês", href: "/renda" }],
    });
    return alertas;
  }

  const maiorDo = (b: Bucket) =>
    [...porCategoria.values()].filter((c) => c.bucket === b)
      .sort((a, z) => z.total - a.total)[0];

  const n = buckets.necessidade;
  if (n.saldo < 0) {
    const vilao = maiorDo("necessidade");
    alertas.push({
      nivel: "critico",
      titulo: `Necessidades em ${n.percentualDaRenda.toFixed(0)}% da renda`,
      texto: vilao
        ? `${vilao.nome} sozinho consome ${((vilao.total / renda) * 100).toFixed(0)}% do que você ganha. Custo fixo alto não se resolve com força de vontade: muda-se o custo ou a renda.`
        : "Os custos essenciais passaram do limite de 50%.",
      acoes: [
        { texto: "Trocar o maior custo fixo por uma opção menor", href: "/lancamentos" },
        { texto: "Buscar renda extra para diluir o peso do fixo", href: "/renda" },
        { texto: "Revisar o que entrou como essencial sem ser", href: "/categorias" },
      ],
    });
  }

  const d = buckets.desejo;
  if (d.saldo < 0) {
    const vilao = maiorDo("desejo");
    alertas.push({
      nivel: "critico",
      titulo: `Desejos em ${d.percentualDaRenda.toFixed(0)}% da renda`,
      texto: vilao
        ? `O maior gasto do grupo é ${vilao.nome}. É a parte mais fácil de cortar sem mudar de vida.`
        : "Os gastos de estilo de vida passaram do limite de 30%.",
      acoes: [
        { texto: "Definir um teto semanal para o grupo Desejos" },
        { texto: "Cancelar o que não foi usado nos últimos 30 dias", href: "/lancamentos" },
      ],
    });
  }

  const p = buckets.prioridade;
  if (p.gasto < p.meta) {
    alertas.push({
      nivel: p.gasto === 0 ? "critico" : "atencao",
      titulo: "Prioridades abaixo da meta",
      texto: "Dívidas, reserva e investimento são a única parte do método que constrói futuro. Trate como conta a pagar, não como sobra.",
      acoes: [
        { texto: "Agendar a transferência para o dia do salário", href: "/fixas" },
        { texto: "Quitar primeiro a dívida com o juro mais alto", href: "/emprestimos" },
      ],
    });
  }

  if (resumo.sobra < 0) {
    alertas.push({
      nivel: "critico",
      titulo: "Você gastou mais do que ganhou",
      texto: "O mês fechou no vermelho.",
      acoes: [{ texto: "Revisar os lançamentos do grupo Desejos primeiro", href: "/lancamentos" }],
    });
  }

  if (!alertas.length) {
    alertas.push({
      nivel: "bom",
      titulo: "Mês dentro do método",
      texto: "Os três grupos estão nos limites e as prioridades foram pagas.",
      acoes: [{ texto: "Considere subir a fatia de prioridades para 25%", href: "/configuracoes?aba=modelos" }],
    });
  }

  return alertas;
}

// ---------- Orçamento Base Zero ----------
// Modelo alternativo ao 50/30/20: em vez de três faixas por percentual da
// renda, cada categoria tem um valor planejado próprio (metas_categoria) e
// o objetivo é a renda inteira ficar alocada (não sobrar nem faltar).

export type ResumoCategoria = {
  categoriaId: string; nome: string; bucket: Bucket; cor: string;
  gasto: number; meta: number; saldo: number; // positivo = ainda cabe; negativo = estourou
  percentualDaMeta: number;
};

export type ResumoBaseZero = {
  renda: number; totalGasto: number; totalPlanejado: number;
  naoAlocado: number; // renda - totalPlanejado; 0 = a alocação fechou certinho
  sobra: number; // renda - totalGasto, mesmo sentido do campo em Resumo
  lista: ResumoCategoria[]; // só categorias com gasto ou meta no mês, maior gasto primeiro
};

export function calcularResumoBaseZero(
  lancamentos: Lancamento[], renda: number, categorias: Categoria[], metas: MetaCategoria[]
): ResumoBaseZero {
  const gastoPorCategoria = new Map<string, number>();
  for (const l of lancamentos) {
    const c = l.categorias;
    if (!c) continue;
    gastoPorCategoria.set(c.id, (gastoPorCategoria.get(c.id) ?? 0) + Number(l.valor));
  }

  const metaPorCategoria = new Map(metas.map((m) => [m.categoria_id, Number(m.valor_planejado)]));

  const lista = categorias
    .map((c): ResumoCategoria => {
      const gasto = gastoPorCategoria.get(c.id) ?? 0;
      const meta = metaPorCategoria.get(c.id) ?? 0;
      return {
        categoriaId: c.id, nome: c.nome, bucket: c.bucket, cor: c.cor,
        gasto, meta, saldo: meta - gasto,
        percentualDaMeta: meta > 0 ? (gasto / meta) * 100 : 0,
      };
    })
    .filter((r) => r.gasto > 0 || r.meta > 0)
    .sort((a, b) => b.gasto - a.gasto);

  const totalGasto = lista.reduce((s, r) => s + r.gasto, 0);
  const totalPlanejado = [...metaPorCategoria.values()].reduce((s, v) => s + v, 0);

  return {
    renda, totalGasto, totalPlanejado,
    naoAlocado: renda - totalPlanejado,
    sobra: renda - totalGasto,
    lista,
  };
}

export function gerarDiagnosticoBaseZero(
  resumo: ResumoBaseZero, lancamentos: Lancamento[], mediasHistoricas?: Map<string, number>
): Alerta[] {
  const alertas: Alerta[] = [];
  const { renda, naoAlocado, sobra, lista } = resumo;

  const porCategoria = agruparPorCategoria(lancamentos);
  alertas.push(...alertasAnomalia(porCategoria, mediasHistoricas));

  if (renda <= 0) {
    alertas.push({
      nivel: "atencao",
      titulo: "Cadastre sua renda do mês",
      texto: "Sem renda cadastrada não dá pra saber se sua alocação por categoria fecha em zero.",
      acoes: [{ texto: "Abrir a página Renda e lançar o salário do mês", href: "/renda" }],
    });
    return alertas;
  }

  if (naoAlocado > 0) {
    alertas.push({
      nivel: "atencao",
      titulo: "Renda não alocada",
      texto: `Faltam ${brl(naoAlocado)} da sua renda sem categoria de destino. No orçamento base zero, cada real precisa de um lugar pra ir.`,
      acoes: [{ texto: "Definir o planejado por categoria", href: "/configuracoes?aba=modelos" }],
    });
  } else if (naoAlocado < 0) {
    alertas.push({
      nivel: "critico",
      titulo: "Planejado passou da renda",
      texto: `Você alocou ${brl(-naoAlocado)} a mais do que ganha. Ajuste o planejado de alguma categoria.`,
      acoes: [{ texto: "Revisar o planejado por categoria", href: "/configuracoes?aba=modelos" }],
    });
  }

  const semMeta = lista.filter((r) => r.meta === 0 && r.gasto > 0).sort((a, b) => b.gasto - a.gasto)[0];
  if (semMeta) {
    alertas.push({
      nivel: "atencao",
      titulo: `${semMeta.nome} sem planejado definido`,
      texto: `Você gastou ${brl(semMeta.gasto)} em ${semMeta.nome} este mês, mas essa categoria não tem um valor planejado.`,
      acoes: [{ texto: "Definir o planejado por categoria", href: "/configuracoes?aba=modelos" }],
    });
  }

  const estourada = lista.filter((r) => r.saldo < 0).sort((a, b) => a.saldo - b.saldo)[0];
  if (estourada) {
    alertas.push({
      nivel: "critico",
      titulo: `${estourada.nome} estourou o planejado`,
      texto: `Passou ${brl(-estourada.saldo)} do que foi planejado pra ${estourada.nome} este mês.`,
      acoes: [{ texto: `Revisar os lançamentos de ${estourada.nome} este mês`, href: "/lancamentos" }],
    });
  }

  if (sobra < 0) {
    alertas.push({
      nivel: "critico",
      titulo: "Você gastou mais do que ganhou",
      texto: "O mês fechou no vermelho.",
      acoes: [{ texto: "Revisar os lançamentos do mês", href: "/lancamentos" }],
    });
  }

  if (!alertas.length) {
    alertas.push({
      nivel: "bom",
      titulo: "Mês dentro do planejado",
      texto: "Toda a renda foi alocada e nenhuma categoria estourou o planejado.",
      acoes: [{ texto: "Ajustar o planejado se sua renda mudar", href: "/configuracoes?aba=modelos" }],
    });
  }

  return alertas;
}
