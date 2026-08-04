import { NextResponse } from "next/server";
import { MercadoPagoConfig, Payment } from "mercadopago";
import { criarClienteAdmin } from "@/lib/supabase/admin";

type NotificacaoMP = { type?: string; action?: string; data?: { id?: string } };

/**
 * Webhook do Mercado Pago para o pagamento único (Checkout Pro/Preference).
 * Configurar a URL completa (https://SEU-DOMINIO/api/mercadopago/webhook) no
 * painel do Mercado Pago em Suas integrações → Webhooks.
 *
 * Sempre busca o status atual direto na API do Mercado Pago (não confia no
 * conteúdo da notificação em si) e grava em `assinaturas` via service role,
 * já que aqui não existe sessão de usuário logado.
 */
export async function POST(request: Request) {
  const url = new URL(request.url);
  const corpo = (await request.json().catch(() => null)) as NotificacaoMP | null;

  const tipo = corpo?.type ?? url.searchParams.get("type") ?? url.searchParams.get("topic");
  const paymentId = corpo?.data?.id ?? url.searchParams.get("data.id") ?? url.searchParams.get("id");

  if (tipo !== "payment" || !paymentId) {
    return NextResponse.json({ ok: true });
  }

  const accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN;
  if (!accessToken) return NextResponse.json({ erro: "not configured" }, { status: 500 });

  try {
    const client = new MercadoPagoConfig({ accessToken });
    const payment = new Payment(client);
    const info = await payment.get({ id: paymentId });

    const userId = info.external_reference;
    if (!userId) return NextResponse.json({ ok: true });

    // pagamento único e vitalício: só "approved" libera o Pro pra sempre.
    const plano = info.status === "approved" ? "pro" : "gratis";
    const status =
      info.status === "approved" ? "ativa"
      : info.status === "pending" || info.status === "in_process" ? "pendente"
      : "cancelada";

    const admin = criarClienteAdmin();
    await admin.from("assinaturas").upsert({
      user_id: userId,
      plano,
      status,
      mp_payment_id: paymentId,
      atualizado_em: new Date().toISOString(),
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Erro ao processar webhook do Mercado Pago:", err);
    return NextResponse.json({ erro: "internal" }, { status: 500 });
  }
}

// O painel de teste do Mercado Pago às vezes dispara a notificação via GET.
export async function GET(request: Request) {
  return POST(request);
}
