"use server";

import { revalidatePath } from "next/cache";
import { criarClienteServidor } from "@/lib/supabase/server";
import { parseValor } from "@/lib/format";
import { garantirAcesso } from "@/lib/planos";

export async function criarReceita(formData: FormData) {
  const permitido = await garantirAcesso();
  if (!permitido.ok) return { erro: permitido.mensagem };

  const supabase = await criarClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { erro: "Sua sessão expirou. Entre de novo." };

  const valor = parseValor(String(formData.get("valor")));
  if (!(valor >= 0)) return { erro: "Valor inválido." };

  const mes = String(formData.get("mes"));

  const { error } = await supabase.from("receitas").insert({
    user_id: user.id,
    descricao: String(formData.get("descricao")).trim(),
    valor,
    competencia: `${mes}-01`,
    recorrente: formData.get("recorrente") === "on",
  });
  if (error) return { erro: "Não foi possível criar a renda." };

  revalidatePath("/renda");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function editarReceita(id: string, dados: { descricao: string; valor: number; recorrente: boolean }) {
  const supabase = await criarClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { erro: "Sua sessão expirou. Entre de novo." };

  if (!dados.descricao.trim() || !(dados.valor >= 0)) {
    return { erro: "Preencha descrição e valor." };
  }

  const { error } = await supabase.from("receitas")
    .update({
      descricao: dados.descricao.trim(),
      valor: dados.valor,
      recorrente: dados.recorrente,
    })
    .eq("id", id);
  if (error) return { erro: "Não foi possível salvar as alterações." };

  revalidatePath("/renda");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function excluirReceita(id: string) {
  const supabase = await criarClienteServidor();
  const { error } = await supabase.from("receitas").delete().eq("id", id);
  if (error) return { erro: "Não foi possível excluir a renda." };
  revalidatePath("/renda");
  revalidatePath("/dashboard");
  return { ok: true };
}

/** Liga/desliga: renda do método = saldo atual do Patrimônio (em vez da soma das entradas de Renda). */
export async function salvarUsarPatrimonioComoRenda(usar: boolean) {
  const supabase = await criarClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { erro: "Sua sessão expirou. Entre de novo." };

  const { error } = await supabase.from("configuracoes")
    .upsert({ user_id: user.id, usar_patrimonio_como_renda: usar });
  if (error) return { erro: "Não foi possível salvar essa configuração." };

  revalidatePath("/", "layout");
  return { ok: true };
}
