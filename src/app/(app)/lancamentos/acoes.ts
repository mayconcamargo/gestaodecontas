"use server";

import { revalidatePath } from "next/cache";
import { criarClienteServidor } from "@/lib/supabase/server";

export type NovoLancamento = {
  data: string; descricao: string; valor: number;
  categoria_id: string; observacao?: string | null;
};

export async function salvarLancamentos(itens: NovoLancamento[]) {
  const supabase = await criarClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { erro: "Sua sessão expirou. Entre de novo." };

  const linhas = itens
    .filter((i) => i.descricao.trim() && i.valor > 0 && i.categoria_id && i.data)
    .map((i) => ({ ...i, descricao: i.descricao.trim(), user_id: user.id, tipo: "variavel" as const }));

  if (!linhas.length) return { erro: "Preencha ao menos uma linha completa com um valor válido." };

  const { error } = await supabase.from("lancamentos").insert(linhas);
  if (error) return { erro: error.message };

  revalidatePath("/lancamentos");
  revalidatePath("/dashboard");
  return { ok: linhas.length };
}

export async function excluirLancamento(formData: FormData) {
  const supabase = await criarClienteServidor();
  await supabase.from("lancamentos").delete().eq("id", String(formData.get("id")));
  revalidatePath("/lancamentos");
  revalidatePath("/dashboard");
}

export async function alternarPago(formData: FormData) {
  const supabase = await criarClienteServidor();
  await supabase.from("lancamentos")
    .update({ pago: formData.get("pago") === "true" })
    .eq("id", String(formData.get("id")));
  revalidatePath("/lancamentos");
}
