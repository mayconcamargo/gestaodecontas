"use server";

import { MercadoPagoConfig, Preference } from "mercadopago";
import { criarClienteServidor } from "@/lib/supabase/server";
import { PRECO_PRO } from "@/lib/planos";

function siteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}

/** Cria a preferência de pagamento único no Mercado Pago e devolve a URL de checkout. */
export async function criarCheckoutPro() {
  const supabase = await criarClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { erro: "Sua sessão expirou. Entre de novo." };

  const accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN;
  if (!accessToken) return { erro: "Pagamento ainda não configurado neste ambiente." };

  const client = new MercadoPagoConfig({ accessToken });
  const preference = new Preference(client);

  try {
    const resultado = await preference.create({
      body: {
        items: [
          {
            id: "camfinx-pro-vitalicio",
            title: "CamFinx Pro — acesso vitalício",
            description: "Pagamento único, sem mensalidade. Categorias e lançamentos sem limite, para sempre.",
            quantity: 1,
            unit_price: PRECO_PRO,
            currency_id: "BRL",
          },
        ],
        external_reference: user.id,
        payer: { email: user.email! },
        back_urls: {
          success: `${siteUrl()}/configuracoes?pagamento=sucesso`,
          pending: `${siteUrl()}/configuracoes?pagamento=pendente`,
          failure: `${siteUrl()}/configuracoes?pagamento=falha`,
        },
        // o Mercado Pago só aceita auto_return quando back_urls.success é uma
        // URL pública em https — em localhost/dev isso quebra a criação da
        // preferência, então só ligamos em produção.
        ...(siteUrl().startsWith("https://") ? { auto_return: "approved" as const } : {}),
        binary_mode: true,
      },
    });

    if (!resultado.init_point) return { erro: "Não foi possível iniciar o pagamento." };
    return { url: resultado.init_point };
  } catch (err) {
    console.error("Erro ao criar preferência de pagamento no Mercado Pago:", err);
    return { erro: "Não foi possível iniciar o pagamento. Tente novamente em instantes." };
  }
}
