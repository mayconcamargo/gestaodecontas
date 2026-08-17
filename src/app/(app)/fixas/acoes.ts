"use server";

import { revalidatePath } from "next/cache";
import { criarClienteServidor } from "@/lib/supabase/server";
import { intervaloMes, parseValor } from "@/lib/format";
import { garantirAcesso } from "@/lib/planos";
import type { DespesaFixa } from "@/lib/types";

export async function criarFixa(formData: FormData) {
  const permitido = await garantirAcesso();
  if (!permitido.ok) return { erro: permitido.mensagem };

  const supabase = await criarClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { erro: "Sua sessão expirou. Entre de novo." };

  const valor = parseValor(String(formData.get("valor")));
  if (!(valor >= 0)) return { erro: "Valor inválido." };

  const categoriaId = String(formData.get("categoria_id"));
  const subcontaId = String(formData.get("subconta_saida_id") ?? "") || null;

  const { error } = await supabase.from("despesas_fixas").insert({
    user_id: user.id,
    descricao: String(formData.get("descricao")).trim(),
    valor,
    dia_vencimento: Number(formData.get("dia_vencimento")),
    categoria_id: categoriaId,
    subconta_saida_id: subcontaId,
  });
  if (error) return { erro: "Não foi possível criar a conta fixa." };

  revalidatePath("/fixas");
  return { ok: true };
}

export async function editarFixa(id: string, dados: {
  descricao: string; valor: number; dia_vencimento: number; categoria_id: string;
  subconta_saida_id?: string | null;
}) {
  const supabase = await criarClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { erro: "Sua sessão expirou. Entre de novo." };

  if (!dados.descricao.trim() || !(dados.valor >= 0) || !dados.categoria_id) {
    return { erro: "Preencha descrição, valor e categoria." };
  }

  const { error } = await supabase.from("despesas_fixas")
    .update({
      descricao: dados.descricao.trim(),
      valor: dados.valor,
      dia_vencimento: dados.dia_vencimento,
      categoria_id: dados.categoria_id,
      subconta_saida_id: dados.subconta_saida_id || null,
    })
    .eq("id", id);
  if (error) return { erro: "Não foi possível salvar as alterações." };

  revalidatePath("/fixas");
  return { ok: true };
}

export async function alternarFixa(id: string, ativo: boolean) {
  const supabase = await criarClienteServidor();
  const { error } = await supabase.from("despesas_fixas").update({ ativo }).eq("id", id);
  if (error) return { erro: "Não foi possível atualizar a conta fixa." };
  revalidatePath("/fixas");
  return { ok: true };
}

export async function excluirFixa(id: string) {
  const supabase = await criarClienteServidor();
  const { error } = await supabase.from("despesas_fixas").delete().eq("id", id);
  if (error) return { erro: "Não foi possível excluir a conta fixa." };
  revalidatePath("/fixas");
  return { ok: true };
}

export async function gerarFixasDoMes(mes: string) {
  const permitido = await garantirAcesso();
  if (!permitido.ok) return { erro: permitido.mensagem };

  const supabase = await criarClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { erro: "Sua sessão expirou. Entre de novo." };

  const { inicio, fim } = intervaloMes(mes);
  const [ano, m] = mes.split("-").map(Number);
  const ultimoDia = new Date(ano, m, 0).getDate();

  const { data: fixas } = await supabase.from("despesas_fixas").select("*").eq("ativo", true);
  const { data: jaGerados } = await supabase.from("lancamentos")
    .select("despesa_fixa_id").gte("data", inicio).lte("data", fim)
    .not("despesa_fixa_id", "is", null);

  const feitos = new Set((jaGerados ?? []).map((l) => l.despesa_fixa_id));

  const novos = ((fixas ?? []) as DespesaFixa[])
    .filter((f) => !feitos.has(f.id))
    .map((f) => ({
      user_id: user.id,
      data: `${ano}-${String(m).padStart(2, "0")}-${String(Math.min(f.dia_vencimento, ultimoDia)).padStart(2, "0")}`,
      descricao: f.descricao,
      valor: f.valor,
      categoria_id: f.categoria_id,
      tipo: "fixa" as const,
      pago: false,
      despesa_fixa_id: f.id,
      subconta_saida_id: f.subconta_saida_id,
    }));

  if (novos.length) {
    const { error } = await supabase.from("lancamentos").insert(novos);
    if (error) return { erro: "Não foi possível gerar as contas do mês." };
  }

  revalidatePath("/fixas");
  revalidatePath("/lancamentos");
  revalidatePath("/dashboard");
  return { ok: true, quantidade: novos.length };
}
