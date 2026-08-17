"use server";

import { revalidatePath } from "next/cache";
import { criarClienteServidor } from "@/lib/supabase/server";
import { garantirAcesso } from "@/lib/planos";
import { ajustarSaldoSubconta } from "@/lib/patrimonio";

export type NovoLancamento = {
  data: string; descricao: string; valor: number;
  categoria_id: string; observacao?: string | null; pago?: boolean;
  subconta_saida_id?: string | null;
  subconta_entrada_id?: string | null;
};

export async function salvarLancamentos(itens: NovoLancamento[]) {
  const limite = await garantirAcesso();
  if (!limite.ok) return { erro: limite.mensagem };

  const supabase = await criarClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { erro: "Sua sessão expirou. Entre de novo." };

  const linhas = itens
    .filter((i) => i.descricao.trim() && i.valor > 0 && i.categoria_id && i.data)
    .map((i) => ({
      ...i, descricao: i.descricao.trim(), user_id: user.id, tipo: "variavel" as const,
      subconta_saida_id: i.subconta_saida_id || null,
      subconta_entrada_id: i.subconta_entrada_id || null,
    }));

  if (!linhas.length) return { erro: "Preencha ao menos uma linha completa com um valor válido." };

  const { error } = await supabase.from("lancamentos").insert(linhas);
  if (error) return { erro: error.message };

  // já nasce pago e vinculado a uma subconta: debita a saída e credita a entrada na hora.
  await Promise.all(
    linhas.filter((l) => l.pago).flatMap((l) => [
      l.subconta_saida_id ? ajustarSaldoSubconta(supabase, l.subconta_saida_id, -l.valor) : null,
      l.subconta_entrada_id ? ajustarSaldoSubconta(supabase, l.subconta_entrada_id, l.valor) : null,
    ].filter((p): p is Promise<void> => p !== null))
  );

  revalidatePath("/lancamentos");
  revalidatePath("/dashboard");
  revalidatePath("/patrimonio");
  return { ok: linhas.length };
}

/** Edita descrição/valor/categoria/data — não mexe em débito/crédito (isso só muda via o diálogo de pagamento). */
export async function editarLancamento(id: string, dados: {
  data: string; descricao: string; valor: number; categoria_id: string;
}) {
  const supabase = await criarClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { erro: "Sua sessão expirou. Entre de novo." };

  if (!dados.descricao.trim() || !(dados.valor > 0) || !dados.categoria_id || !dados.data) {
    return { erro: "Preencha descrição, valor e categoria." };
  }

  const { data: atual } = await supabase.from("lancamentos")
    .select("pago, valor, subconta_saida_id, subconta_entrada_id").eq("id", id).single();

  const { error } = await supabase.from("lancamentos")
    .update({
      data: dados.data,
      descricao: dados.descricao.trim(),
      valor: dados.valor,
      categoria_id: dados.categoria_id,
    })
    .eq("id", id);
  if (error) return { erro: "Não foi possível salvar as alterações." };

  // já paga e vinculada a uma subconta: ajusta só a diferença entre o valor antigo e o novo.
  if (atual?.pago) {
    const diferenca = dados.valor - Number(atual.valor);
    if (diferenca !== 0) {
      if (atual.subconta_saida_id) await ajustarSaldoSubconta(supabase, atual.subconta_saida_id, -diferenca);
      if (atual.subconta_entrada_id) await ajustarSaldoSubconta(supabase, atual.subconta_entrada_id, diferenca);
    }
  }

  revalidatePath("/lancamentos");
  revalidatePath("/dashboard");
  revalidatePath("/patrimonio");
  return { ok: true };
}

export async function excluirLancamento(id: string) {
  const supabase = await criarClienteServidor();
  const { data: atual } = await supabase.from("lancamentos")
    .select("pago, valor, subconta_saida_id, subconta_entrada_id").eq("id", id).single();

  const { error } = await supabase.from("lancamentos").delete().eq("id", id);
  if (error) return { erro: "Não foi possível excluir o lançamento." };

  if (atual?.pago) {
    if (atual.subconta_saida_id) await ajustarSaldoSubconta(supabase, atual.subconta_saida_id, Number(atual.valor));
    if (atual.subconta_entrada_id) await ajustarSaldoSubconta(supabase, atual.subconta_entrada_id, -Number(atual.valor));
  }

  revalidatePath("/lancamentos");
  revalidatePath("/dashboard");
  revalidatePath("/patrimonio");
  return { ok: true };
}

/**
 * `escolha` só é usada ao marcar como PAGO (vem do DialogoPagamento) — deixa
 * escolher/trocar de onde sai e/ou pra onde vai o dinheiro nesse momento.
 * Sem escolha, reaproveita o que já estava salvo no lançamento (ex.: padrão
 * herdado de uma conta fixa). Ao desmarcar, sempre reaproveita o que estava
 * salvo, pra reverter o efeito exatamente como foi aplicado.
 */
export async function alternarPago(
  id: string, pago: boolean,
  escolha?: { subconta_saida_id: string | null; subconta_entrada_id: string | null }
) {
  const supabase = await criarClienteServidor();
  const { data: atual } = await supabase.from("lancamentos")
    .select("valor, subconta_saida_id, subconta_entrada_id").eq("id", id).single();
  if (!atual) return { erro: "Lançamento não encontrado." };

  const saida = pago ? (escolha ? escolha.subconta_saida_id : atual.subconta_saida_id) : atual.subconta_saida_id;
  const entrada = pago ? (escolha ? escolha.subconta_entrada_id : atual.subconta_entrada_id) : atual.subconta_entrada_id;

  const { error } = await supabase.from("lancamentos")
    .update({ pago, subconta_saida_id: saida, subconta_entrada_id: entrada })
    .eq("id", id);
  if (error) return { erro: "Não foi possível atualizar." };

  // pago=true: sai da saída e entra na entrada. pago=false: desfaz os dois.
  const sinal = pago ? 1 : -1;
  if (saida) await ajustarSaldoSubconta(supabase, saida, -sinal * Number(atual.valor));
  if (entrada) await ajustarSaldoSubconta(supabase, entrada, sinal * Number(atual.valor));

  revalidatePath("/lancamentos");
  revalidatePath("/dashboard");
  revalidatePath("/patrimonio");
  return { ok: true };
}
