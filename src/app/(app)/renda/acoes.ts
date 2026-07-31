"use server";

import { revalidatePath } from "next/cache";
import { criarClienteServidor } from "@/lib/supabase/server";
import { parseValor } from "@/lib/format";

export async function criarReceita(formData: FormData) {
  const supabase = await criarClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  const valor = parseValor(String(formData.get("valor")));
  if (!(valor >= 0)) return;

  await supabase.from("receitas").insert({
    user_id: user.id,
    descricao: String(formData.get("descricao")).trim(),
    valor,
    competencia: `${String(formData.get("mes"))}-01`,
    recorrente: formData.get("recorrente") === "on",
  });

  revalidatePath("/renda");
  revalidatePath("/dashboard");
}

export async function excluirReceita(formData: FormData) {
  const supabase = await criarClienteServidor();
  await supabase.from("receitas").delete().eq("id", String(formData.get("id")));
  revalidatePath("/renda");
  revalidatePath("/dashboard");
}
