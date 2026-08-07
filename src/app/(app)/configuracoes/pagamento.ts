"use server";

import { MercadoPagoConfig, PreApproval } from "mercadopago";
import { criarClienteServidor } from "@/lib/supabase/server";
import { PRECOS } from "@/lib/types";

function siteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}

const FREQUENCIA = {
  mensal: { frequency: 1, frequency_type: "months" as const },
  anual: { frequency: 12, frequency_type: "months" as const },
};

/** Cria a assinatura recorrente (mensal ou anual) no Mercado Pago (PreApproval) e devolve a URL de checkout. */
export async function criarAssinatura(periodo: "mensal" | "anual") {
  const supabase = await criarClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { erro: "Sua sessão expirou. Entre de novo." };

  const accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN;
  if (!accessToken) return { erro: "Pagamento ainda não configurado neste ambiente." };

  const client = new MercadoPagoConfig({ accessToken });
  const preapproval = new PreApproval(client);

  try {
    const resultado = await preapproval.create({
      body: {
        reason: periodo === "mensal" ? "CamFinx — plano mensal" : "CamFinx — plano anual",
        external_reference: user.id,
        payer_email: user.email!,
        auto_recurring: {
          ...FREQUENCIA[periodo],
          transaction_amount: PRECOS[periodo].promocional,
          currency_id: "BRL",
        },
        back_url: `${siteUrl()}/configuracoes?assinatura=sucesso`,
        status: "pending",
      },
    });

    if (!resultado.init_point) return { erro: "Não foi possível iniciar a assinatura." };
    return { url: resultado.init_point };
  } catch (err) {
    console.error("Erro ao criar assinatura no Mercado Pago:", err);
    return { erro: "Não foi possível iniciar a assinatura. Tente novamente em instantes." };
  }
}
