import { NextResponse } from "next/server";
import { MercadoPagoConfig, PreApproval } from "mercadopago";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import type { Plano, StatusAssinatura } from "@/lib/types";

type NotificacaoMP = { type?: string; action?: string; data?: { id?: string } };

/**
 * Webhook do Mercado Pago para a assinatura recorrente (PreApproval).
 * Configurar a URL completa (https://SEU-DOMINIO/api/mercadopago/webhook) no
 * painel do Mercado Pago em Suas integrações → Webhooks, escutando o evento
 * "Assinaturas e Planos" (subscription_preapproval).
 *
 * Sempre busca o status atual direto na API do Mercado Pago (não confia no
 * conteúdo da notificação em si) e grava em `assinaturas`/`perfis` via
 * service role, já que aqui não existe sessão de usuário logado.
 */
export async function POST(request: Request) {
  const url = new URL(request.url);
  const corpo = (await request.json().catch(() => null)) as NotificacaoMP | null;

  const tipo = corpo?.type ?? url.searchParams.get("type") ?? url.searchParams.get("topic");
  const preapprovalId = corpo?.data?.id ?? url.searchParams.get("data.id") ?? url.searchParams.get("id");

  if (tipo !== "subscription_preapproval" || !preapprovalId) {
    return NextResponse.json({ ok: true });
  }

  const accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN;
  if (!accessToken) return NextResponse.json({ erro: "not configured" }, { status: 500 });

  try {
    const client = new MercadoPagoConfig({ accessToken });
    const preapproval = new PreApproval(client);
    const info = await preapproval.get({ id: preapprovalId });

    const userId = info.external_reference;
    if (!userId) return NextResponse.json({ ok: true });

    const admin = criarClienteAdmin();
    const plano: Plano = info.auto_recurring?.frequency === 1 ? "mensal" : "anual";

    if (info.status === "authorized") {
      // único evento que realmente confirma a assinatura — libera o acesso.
      // trial_termina_em é zerado aqui: a partir de agora o acesso depende
      // só do status pago, não faz mais sentido manter a rede de segurança
      // do trial (ver dentroDoTrial em src/lib/planos.ts).
      await admin.from("assinaturas").upsert({
        user_id: userId,
        plano,
        status: "ativa" satisfies StatusAssinatura,
        trial_termina_em: null,
        proximo_vencimento: info.next_payment_date ?? null,
        mp_preapproval_id: preapprovalId,
        atualizado_em: new Date().toISOString(),
      });
      await admin.from("perfis").update({ status: "ativo" }).eq("user_id", userId);
    } else if (info.status === "paused" || info.status === "cancelled") {
      // só derruba o acesso se essa assinatura já estava DE FATO ativa E o
      // trial (se sobrou algum resquício) já venceu — uma PreApproval
      // "pending" cancelada/pausada antes de ser autorizada (ex.: cliente
      // abriu o checkout e não terminou) nunca chegou a liberar nada, então
      // não deve tirar quem ainda está no trial.
      const { data: atual } = await admin.from("assinaturas")
        .select("status, trial_termina_em").eq("user_id", userId).maybeSingle();
      const aindaNoTrial = atual?.trial_termina_em && new Date(atual.trial_termina_em) > new Date();
      if (atual?.status === "ativa" && !aindaNoTrial) {
        const status: StatusAssinatura = info.status === "paused" ? "atrasada" : "cancelada";
        await admin.from("assinaturas").update({
          status, mp_preapproval_id: preapprovalId, atualizado_em: new Date().toISOString(),
        }).eq("user_id", userId);
        await admin.from("perfis").update({ status: "inativo" }).eq("user_id", userId);
      }
    }
    // status "pending" (assinatura criada, aguardando o pagador completar o
    // checkout) é o estado inicial de TODA PreApproval nova — não é um
    // evento de negócio, só ruído. Ignorado de propósito: não mexe em
    // plano/status/perfis, senão qualquer clique em "Assinar" sem finalizar
    // derruba quem ainda está no trial.

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Erro ao processar webhook de assinatura do Mercado Pago:", err);
    return NextResponse.json({ erro: "internal" }, { status: 500 });
  }
}

// O painel de teste do Mercado Pago às vezes dispara a notificação via GET.
export async function GET(request: Request) {
  return POST(request);
}
