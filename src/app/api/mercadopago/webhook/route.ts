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

    const plano: Plano = info.auto_recurring?.frequency === 1 ? "mensal" : "anual";
    const status: StatusAssinatura =
      info.status === "authorized" ? "ativa"
      : info.status === "paused" ? "atrasada"
      : info.status === "cancelled" ? "cancelada"
      : "pendente";

    const admin = criarClienteAdmin();
    await admin.from("assinaturas").upsert({
      user_id: userId,
      plano,
      status,
      proximo_vencimento: info.next_payment_date ?? null,
      mp_preapproval_id: preapprovalId,
      atualizado_em: new Date().toISOString(),
    });

    // reflete o resultado em `perfis.status` na hora — não espera o próximo
    // carregamento de página pra liberar (ou travar) o acesso.
    await admin.from("perfis").update({ status: status === "ativa" ? "ativo" : "inativo" }).eq("user_id", userId);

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
