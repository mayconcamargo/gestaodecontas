"use server";

import { revalidatePath } from "next/cache";
import { criarClienteServidor } from "@/lib/supabase/server";
import { podeCriarCategoria } from "@/lib/planos";

export async function criarCategoria(formData: FormData) {
  const supabase = await criarClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { erro: "Sua sessão expirou. Entre de novo." };

  const limite = await podeCriarCategoria();
  if (!limite.ok) return { erro: limite.mensagem };

  const { error } = await supabase.from("categorias").insert({
    user_id: user.id,
    nome: String(formData.get("nome")).trim(),
    bucket: String(formData.get("bucket")),
    cor: String(formData.get("cor")),
  });
  if (error) return { erro: "Não foi possível criar a categoria." };

  revalidatePath("/categorias");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function editarCategoria(id: string, dados: { nome: string; bucket: string; cor: string }) {
  const supabase = await criarClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { erro: "Sua sessão expirou. Entre de novo." };

  if (!dados.nome.trim() || !dados.bucket) return { erro: "Preencha nome e grupo." };

  const { error } = await supabase.from("categorias")
    .update({ nome: dados.nome.trim(), bucket: dados.bucket, cor: dados.cor })
    .eq("id", id);
  if (error) {
    if (error.code === "23505") return { erro: "Já existe uma categoria com esse nome." };
    return { erro: "Não foi possível salvar as alterações." };
  }

  revalidatePath("/categorias");
  revalidatePath("/dashboard");
  return { ok: true };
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
