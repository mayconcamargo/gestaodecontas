import { criarClienteServidor } from "./supabase/server";
import { intervaloMes, competenciaAtual } from "./format";
import type { Assinatura, Plano } from "./types";

export const LIMITE_GRATIS = {
  lancamentosPorMes: 10,
  categoriasPersonalizadas: 2,
  rendasPorMes: 1,
};

/** Preço de lançamento (oferta atual) e preço de tabela do plano Pro vitalício. */
export const PRECO_PRO = 29.9;
export const PRECO_TABELA_PRO = 99.9;

/**
 * Os limites do plano grátis só valem na produção real (deploy na Vercel com
 * VERCEL_ENV=production). Em dev/local (`npm run dev` ou `npm run start`,
 * mesmo com NODE_ENV=production) fica tudo liberado, pra não travar teste
 * manual toda hora.
 *
 * `FORCAR_LIMITES_PLANO=true` liga os limites também fora da Vercel — é o
 * que o `npm run test:e2e:planos` usa (webServer com essa env var) pra testar
 * o paywall em dev sem depender da produção. A suíte principal
 * (`npm run test:e2e`) NÃO seta essa variável, então continua testando com
 * tudo liberado.
 */
export const LIMITES_ATIVOS =
  process.env.VERCEL_ENV === "production" || process.env.FORCAR_LIMITES_PLANO === "true";

const ASSINATURA_PADRAO: Assinatura = { plano: "gratis", status: "ativa" };

/** Busca o plano do usuário logado. Sem linha em `assinaturas` = grátis (fallback seguro). */
export async function obterAssinatura(): Promise<Assinatura> {
  const supabase = await criarClienteServidor();
  const { data } = await supabase.from("assinaturas").select("plano, status").maybeSingle();
  return (data as Assinatura | null) ?? ASSINATURA_PADRAO;
}

/** "pro" só vale enquanto o status estiver em dia (pagamento único confirmado). */
export function planoAtivo(assinatura: Assinatura): Plano {
  return assinatura.plano === "pro" && assinatura.status === "ativa" ? "pro" : "gratis";
}

/** Quantos lançamentos (de qualquer tipo) o usuário já tem no mês informado (padrão: mês atual). */
export async function contarLancamentosDoMes(mes: string = competenciaAtual()): Promise<number> {
  const supabase = await criarClienteServidor();
  const { inicio, fim } = intervaloMes(mes);
  const { count } = await supabase
    .from("lancamentos")
    .select("id", { count: "exact", head: true })
    .gte("data", inicio).lte("data", fim);
  return count ?? 0;
}

/** Quantas categorias não-padrão (criadas pelo próprio usuário) já existem. */
export async function contarCategoriasPersonalizadas(): Promise<number> {
  const supabase = await criarClienteServidor();
  const { count } = await supabase
    .from("categorias")
    .select("id", { count: "exact", head: true })
    .eq("padrao", false);
  return count ?? 0;
}

/**
 * Verifica se dá para lançar mais `quantidade` gastos no mês sem estourar o
 * limite do plano grátis. Plano pro nunca tem limite.
 */
export async function podeLancarMais(quantidade: number): Promise<{ ok: boolean; mensagem?: string }> {
  if (!LIMITES_ATIVOS) return { ok: true };
  const assinatura = await obterAssinatura();
  if (planoAtivo(assinatura) === "pro") return { ok: true };

  const atual = await contarLancamentosDoMes();
  if (atual + quantidade > LIMITE_GRATIS.lancamentosPorMes) {
    return {
      ok: false,
      mensagem: `O plano grátis permite até ${LIMITE_GRATIS.lancamentosPorMes} lançamentos por mês (você já tem ${atual}). Garanta o Pro vitalício para lançar sem limite.`,
    };
  }
  return { ok: true };
}

/** Verifica se dá para criar mais uma categoria própria. Plano pro nunca tem limite. */
export async function podeCriarCategoria(): Promise<{ ok: boolean; mensagem?: string }> {
  if (!LIMITES_ATIVOS) return { ok: true };
  const assinatura = await obterAssinatura();
  if (planoAtivo(assinatura) === "pro") return { ok: true };

  const atual = await contarCategoriasPersonalizadas();
  if (atual >= LIMITE_GRATIS.categoriasPersonalizadas) {
    return {
      ok: false,
      mensagem: `O plano grátis permite até ${LIMITE_GRATIS.categoriasPersonalizadas} categorias próprias. As 15 categorias padrão do método são exclusivas do plano Pro. Garanta o Pro vitalício para desbloquear tudo.`,
    };
  }
  return { ok: true };
}

/** Quantas fontes de renda já valem para o mês informado (recorrentes + avulsas do próprio mês) — mesmo filtro de `carregarMes`. */
export async function contarReceitasDoMes(mes: string): Promise<number> {
  const supabase = await criarClienteServidor();
  const { inicio } = intervaloMes(mes);
  const { data } = await supabase.from("receitas").select("competencia, recorrente").lte("competencia", inicio);
  return (data ?? []).filter((r) => r.recorrente || r.competencia === inicio).length;
}

/** Verifica se dá para cadastrar mais uma fonte de renda no mês. Plano pro nunca tem limite. */
export async function podeCriarReceita(mes: string): Promise<{ ok: boolean; mensagem?: string }> {
  if (!LIMITES_ATIVOS) return { ok: true };
  const assinatura = await obterAssinatura();
  if (planoAtivo(assinatura) === "pro") return { ok: true };

  const atual = await contarReceitasDoMes(mes);
  if (atual >= LIMITE_GRATIS.rendasPorMes) {
    return {
      ok: false,
      mensagem: `O plano grátis permite ${LIMITE_GRATIS.rendasPorMes} fonte de renda por mês. Garanta o Pro vitalício para cadastrar mais de uma.`,
    };
  }
  return { ok: true };
}

/** Importar extrato (OFX/CSV) é um recurso exclusivo do plano Pro vitalício. */
export async function podeImportarExtrato(): Promise<{ ok: boolean; mensagem?: string }> {
  if (!LIMITES_ATIVOS) return { ok: true };
  const assinatura = await obterAssinatura();
  if (planoAtivo(assinatura) === "pro") return { ok: true };

  return {
    ok: false,
    mensagem: "Importar extrato é um recurso exclusivo do plano Pro vitalício. Garanta o Pro pra usar.",
  };
}

/**
 * As 15 categorias padrão do método (seed da conta nova) só podem ser usadas
 * em lançamentos e contas fixas no plano Pro — no grátis, só as próprias.
 */
export async function podeUsarCategorias(categoriaIds: string[]): Promise<{ ok: boolean; mensagem?: string }> {
  const idsUnicos = [...new Set(categoriaIds)].filter(Boolean);
  if (idsUnicos.length === 0 || !LIMITES_ATIVOS) return { ok: true };

  const assinatura = await obterAssinatura();
  if (planoAtivo(assinatura) === "pro") return { ok: true };

  const supabase = await criarClienteServidor();
  const { count } = await supabase
    .from("categorias")
    .select("id", { count: "exact", head: true })
    .in("id", idsUnicos)
    .eq("padrao", true);

  if ((count ?? 0) > 0) {
    return {
      ok: false,
      mensagem: "As categorias padrão do método são exclusivas do plano Pro. Use uma categoria própria ou garanta o Pro vitalício.",
    };
  }
  return { ok: true };
}
