"use server";

import { revalidatePath } from "next/cache";
import { criarClienteServidor } from "@/lib/supabase/server";

export async function criarCategoria(formData: FormData) {
  const supabase = await criarClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  await supabase.from("categorias").insert({
    user_id: user.id,
    nome: String(formData.get("nome")).trim(),
    bucket: String(formData.get("bucket")),
    cor: String(formData.get("cor")),
  });

  revalidatePath("/categorias");
  revalidatePath("/dashboard");
}

export async function excluirCategoria(id: string) {
  const supabase = await criarClienteServidor();
  const { error } = await supabase.from("categorias").delete().eq("id", id);

  if (error) {
    // 23503 = violação de chave estrangeira (categoria com lançamentos ou conta fixa vinculada)
    if (error.code === "23503") {
      return { erro: "Essa categoria já tem lançamentos ou contas fixas. Não é possível excluir." };
    }
    return { erro: "Não foi possível excluir a categoria." };
  }

  revalidatePath("/categorias");
  return { ok: true };
}
