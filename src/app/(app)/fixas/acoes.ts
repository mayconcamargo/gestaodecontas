"use server";

import { revalidatePath } from "next/cache";
import { criarClienteServidor } from "@/lib/supabase/server";
import { intervaloMes, parseValor } from "@/lib/format";
import { obterAssinatura, contarLancamentosDoMes, LIMITE_GRATIS, podeUsarCategorias } from "@/lib/planos";
import type { DespesaFixa } from "@/lib/types";

export async function criarFixa(formData: FormData) {
  const supabase = await criarClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { erro: "Sua sessão expirou. Entre de novo." };

  const valor = parseValor(String(formData.get("valor")));
  if (!(valor >= 0)) return { erro: "Valor inválido." };

  const categoriaId = String(formData.get("categoria_id"));
  const permitido = await podeUsarCategorias([categoriaId]);
  if (!permitido.ok) return { erro: permitido.mensagem };

  const { error } = await supabase.from("despesas_fixas").insert({
    user_id: user.id,
    descricao: String(formData.get("descricao")).trim(),
    valor,
    dia_vencimento: Number(formData.get("dia_vencimento")),
    categoria_id: categoriaId,
  });
  if (error) return { erro: "Não foi possível criar a conta fixa." };

  revalidatePath("/fixas");
  return { ok: true };
}

export async function editarFixa(id: string, dados: {
  descricao: string; valor: number; dia_vencimento: number; categoria_id: string;
}) {
  const supabase = await criarClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { erro: "Sua sessão expirou. Entre de novo." };

  if (!dados.descricao.trim() || !(dados.valor >= 0) || !dados.categoria_id) {
    return { erro: "Preencha descrição, valor e categoria." };
  }

  const permitido = await podeUsarCategorias([dados.categoria_id]);
  if (!permitido.ok) return { erro: permitido.mensagem };

  const { error } = await supabase.from("despesas_fixas")
    .update({
      descricao: dados.descricao.trim(),
      valor: dados.valor,
      dia_vencimento: dados.dia_vencimento,
      categoria_id: dados.categoria_id,
    })
    .eq("id", id);
  if (error) return { erro: "Não foi possível salvar as alterações." };

  revalidatePath("/fixas");
  return { ok: true };
}

export async function alternarFixa(formData: FormData) {
  const supabase = await criarClienteServidor();
  await supabase.from("despesas_fixas")
    .update({ ativo: formData.get("ativo") === "true" })
    .eq("id", String(formData.get("id")));
  revalidatePath("/fixas");
}

export async function excluirFixa(formData: FormData) {
  const supabase = await criarClienteServidor();
  await supabase.from("despesas_fixas").delete().eq("id", String(formData.get("id")));
  revalidatePath("/fixas");
}

export async function gerarFixasDoMes(formData: FormData) {
  const mes = String(formData.get("mes"));
  const supabase = await criarClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  const { inicio, fim } = intervaloMes(mes);
  const [ano, m] = mes.split("-").map(Number);
  const ultimoDia = new Date(ano, m, 0).getDate();

  const { data: fixas } = await supabase.from("despesas_fixas").select("*").eq("ativo", true);
  const { data: jaGerados } = await supabase.from("lancamentos")
    .select("despesa_fixa_id").gte("data", inicio).lte("data", fim)
    .not("despesa_fixa_id", "is", null);

  const feitos = new Set((jaGerados ?? []).map((l) => l.despesa_fixa_id));

  let novos = ((fixas ?? []) as DespesaFixa[])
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
    }));

  // plano grátis: não gera mais contas fixas do que o limite mensal de lançamentos permite
  const assinatura = await obterAssinatura();
  if (assinatura.plano !== "pro") {
    const jaLancados = await contarLancamentosDoMes(mes);
    const vagas = Math.max(0, LIMITE_GRATIS.lancamentosPorMes - jaLancados);
    novos = novos.slice(0, vagas);
  }

  if (novos.length) await supabase.from("lancamentos").insert(novos);

  revalidatePath("/fixas");
  revalidatePath("/lancamentos");
  revalidatePath("/dashboard");
}
