import type { Bucket, Config, Lancamento } from "./types";
import { ROTULO_BUCKET } from "./types";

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

export type Alerta = {
  nivel: "critico" | "atencao" | "bom";
  titulo: string; texto: string; acoes: string[];
};

/** Aponta o vilão do mês e sugere saídas: reduzir fixo, aumentar renda ou cortar desejos. */
export function gerarDiagnostico(resumo: Resumo, lancamentos: Lancamento[]): Alerta[] {
  const alertas: Alerta[] = [];
  const { renda, buckets } = resumo;

  if (renda <= 0) {
    return [{
      nivel: "atencao",
      titulo: "Cadastre sua renda do mês",
      texto: "Sem renda cadastrada não dá para calcular as metas de 50, 30 e 20 por cento.",
      acoes: ["Abrir a página Renda e lançar o salário do mês"],
    }];
  }

  const porCategoria = new Map<string, { nome: string; bucket: Bucket; total: number }>();
  for (const l of lancamentos) {
    const c = l.categorias;
    if (!c) continue;
    const atual = porCategoria.get(c.id) ?? { nome: c.nome, bucket: c.bucket, total: 0 };
    atual.total += Number(l.valor);
    porCategoria.set(c.id, atual);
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
        "Trocar o maior custo fixo por uma opção menor",
        "Buscar renda extra para diluir o peso do fixo",
        "Revisar o que entrou como essencial sem ser",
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
        "Definir um teto semanal para o grupo Desejos",
        "Cancelar o que não foi usado nos últimos 30 dias",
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
        "Agendar a transferência para o dia do salário",
        "Quitar primeiro a dívida com o juro mais alto",
      ],
    });
  }

  if (resumo.sobra < 0) {
    alertas.push({
      nivel: "critico",
      titulo: "Você gastou mais do que ganhou",
      texto: "O mês fechou no vermelho.",
      acoes: ["Revisar os lançamentos do grupo Desejos primeiro"],
    });
  }

  if (!alertas.length) {
    alertas.push({
      nivel: "bom",
      titulo: "Mês dentro do método",
      texto: "Os três grupos estão nos limites e as prioridades foram pagas.",
      acoes: ["Considere subir a fatia de prioridades para 25%"],
    });
  }

  return alertas;
}
