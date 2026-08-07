import { criarClienteServidor } from "./supabase/server";
import type { Assinatura, StatusConta } from "./types";

/**
 * O bloqueio de acesso só vale na produção real (deploy na Vercel com
 * VERCEL_ENV=production). Em dev/local fica tudo liberado, pra não travar
 * teste manual toda hora.
 *
 * `FORCAR_LIMITES_PLANO=true` liga o bloqueio também fora da Vercel — é o
 * que a suíte de testes de plano usa (webServer com essa env var) pra testar
 * o gate em dev sem depender da produção. A suíte principal não seta essa
 * variável, então continua testando com tudo liberado.
 */
export const BLOQUEIO_ATIVO =
  process.env.VERCEL_ENV === "production" || process.env.FORCAR_LIMITES_PLANO === "true";

const ASSINATURA_PADRAO: Assinatura = {
  plano: "trial",
  status: "ativa",
  trial_termina_em: null,
  proximo_vencimento: null,
};

/** Busca o plano do usuário logado. Sem linha em `assinaturas` = trial sem data (fallback seguro, trata como expirado). */
export async function obterAssinatura(): Promise<Assinatura> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("assinaturas")
    .select("plano, status, trial_termina_em, proximo_vencimento")
    .maybeSingle();
  if (error) console.error("Erro ao buscar assinatura:", error);
  return (data as Assinatura | null) ?? ASSINATURA_PADRAO;
}

/** Trial vencido = sem `trial_termina_em` (nunca setado) ou data já passada. */
export function trialExpirado(assinatura: Assinatura): boolean {
  if (assinatura.plano !== "trial") return false;
  return !assinatura.trial_termina_em || new Date(assinatura.trial_termina_em) <= new Date();
}

/**
 * Acesso liberado = trial dentro dos 30 dias, ou assinatura mensal/anual com
 * status "ativa". Não há mais níveis intermediários (grátis com limite) —
 * ou a conta tem tudo liberado, ou fica bloqueada só com a opção de assinar.
 */
export function acessoLiberado(assinatura: Assinatura): boolean {
  if (!BLOQUEIO_ATIVO) return true;
  if (assinatura.plano === "trial") return !trialExpirado(assinatura);
  return assinatura.status === "ativa";
}

/**
 * Roda a cada carregamento do layout autenticado: se o trial acabou de
 * vencer e a conta ainda está marcada como "ativo" em `perfis`, desativa.
 * Só flipa ativo → inativo (nunca o contrário — isso só acontece via
 * webhook de pagamento, com service role). A policy "auto_desativar" do
 * banco garante isso no nível de RLS também.
 */
export async function sincronizarStatusConta(assinatura: Assinatura, statusAtual: StatusConta): Promise<StatusConta> {
  if (!BLOQUEIO_ATIVO) return statusAtual;
  if (statusAtual === "inativo") return statusAtual;
  if (acessoLiberado(assinatura)) return statusAtual;

  const supabase = await criarClienteServidor();
  const { error } = await supabase.from("perfis").update({ status: "inativo" }).eq("status", "ativo");
  return error ? statusAtual : "inativo";
}

/** Checagem de acesso pra dentro de server actions (defesa extra além do gate do layout). */
export async function garantirAcesso(): Promise<{ ok: boolean; mensagem?: string }> {
  if (!BLOQUEIO_ATIVO) return { ok: true };

  const supabase = await criarClienteServidor();
  const { data } = await supabase.from("perfis").select("status").maybeSingle();
  const status = (data?.status as StatusConta | undefined) ?? "ativo";

  if (status === "ativo") return { ok: true };
  return {
    ok: false,
    mensagem: "Seu período grátis acabou. Assine um plano em Configurações para continuar usando o CamFinx.",
  };
}
