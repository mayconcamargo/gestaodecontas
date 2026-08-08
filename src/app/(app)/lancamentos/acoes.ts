"use server";

import { revalidatePath } from "next/cache";
import { criarClienteServidor } from "@/lib/supabase/server";
import { garantirAcesso } from "@/lib/planos";

export type NovoLancamento = {
  data: string; descricao: string; valor: number;
  categoria_id: string; observacao?: string | null; pago?: boolean;
};

export async function salvarLancamentos(itens: NovoLancamento[]) {
  const limite = await garantirAcesso();
  if (!limite.ok) return { erro: limite.mensagem };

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

export async function editarLancamento(id: string, dados: NovoLancamento) {
  const supabase = await criarClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { erro: "Sua sessão expirou. Entre de novo." };

  if (!dados.descricao.trim() || !(dados.valor > 0) || !dados.categoria_id || !dados.data) {
    return { erro: "Preencha descrição, valor e categoria." };
  }

  const { error } = await supabase.from("lancamentos")
    .update({
      data: dados.data,
      descricao: dados.descricao.trim(),
      valor: dados.valor,
      categoria_id: dados.categoria_id,
    })
    .eq("id", id);
  if (error) return { erro: "Não foi possível salvar as alterações." };

  revalidatePath("/lancamentos");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function excluirLancamento(id: string) {
  const supabase = await criarClienteServidor();
  const { error } = await supabase.from("lancamentos").delete().eq("id", id);
  if (error) return { erro: "Não foi possível excluir o lançamento." };
  revalidatePath("/lancamentos");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function alternarPago(id: string, pago: boolean) {
  const supabase = await criarClienteServidor();
  const { error } = await supabase.from("lancamentos").update({ pago }).eq("id", id);
  if (error) return { erro: "Não foi possível atualizar." };
  revalidatePath("/lancamentos");
  return { ok: true };
}
