"use server";

import { revalidatePath } from "next/cache";
import { criarClienteServidor } from "@/lib/supabase/server";
import { garantirAcesso } from "@/lib/planos";
import { parseExtrato } from "@/lib/extrato";
import { ajustarSaldoSubconta } from "@/lib/patrimonio";

const TAMANHO_MAXIMO = 5 * 1024 * 1024; // 5 MB

export type TransacaoParaRevisao = {
  data: string; descricao: string; valor: number; fitid: string | null; jaImportado: boolean;
};

/** Lê e interpreta o arquivo (OFX/CSV), mas não grava nada — só devolve as transações pra revisão. */
export async function analisarExtrato(formData: FormData) {
  const permitido = await garantirAcesso();
  if (!permitido.ok) return { erro: permitido.mensagem };

  const arquivo = formData.get("arquivo");
  if (!(arquivo instanceof File) || arquivo.size === 0) return { erro: "Selecione um arquivo de extrato (.ofx ou .csv)." };
  if (arquivo.size > TAMANHO_MAXIMO) return { erro: "Arquivo muito grande (máximo 5 MB)." };

  const conteudo = await arquivo.text();
  const resultado = parseExtrato(arquivo.name, conteudo);
  if (!resultado.transacoes.length) {
    return { erro: resultado.erro ?? "Não encontramos nenhuma transação de saída nesse arquivo." };
  }

  const supabase = await criarClienteServidor();
  const fitids = resultado.transacoes.map((t) => t.fitid).filter((f): f is string => Boolean(f));
  let jaImportados = new Set<string>();
  if (fitids.length) {
    const { data } = await supabase.from("lancamentos").select("fitid").in("fitid", fitids);
    jaImportados = new Set((data ?? []).map((l) => l.fitid as string).filter(Boolean));
  }

  const transacoes: TransacaoParaRevisao[] = resultado.transacoes.map((t) => ({
    ...t, jaImportado: t.fitid ? jaImportados.has(t.fitid) : false,
  }));
  return { transacoes };
}

export type ItemImportacao = {
  data: string; descricao: string; valor: number; categoria_id: string; fitid: string | null; pago: boolean;
};

/**
 * Grava os lançamentos revisados/categorizados — mesmas regras do lançamento
 * manual (limite do plano, categoria padrão bloqueada). `subcontaSaidaId`
 * é opcional e vale pro extrato inteiro (faz sentido: um arquivo de extrato
 * é sempre de uma conta só) — quem já nasce pago desconta na hora.
 */
export async function importarLancamentos(itens: ItemImportacao[], subcontaSaidaId?: string | null) {
  const permitidoPlano = await garantirAcesso();
  if (!permitidoPlano.ok) return { erro: permitidoPlano.mensagem };

  const supabase = await criarClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { erro: "Sua sessão expirou. Entre de novo." };

  const validos = itens.filter((i) => i.descricao.trim() && i.valor > 0 && i.categoria_id && i.data);
  if (!validos.length) return { erro: "Nenhum lançamento válido pra importar — confira se todas as linhas têm categoria escolhida." };

  const linhas = validos.map((i) => ({
    user_id: user.id,
    data: i.data,
    descricao: i.descricao.trim(),
    valor: i.valor,
    categoria_id: i.categoria_id,
    tipo: "variavel" as const,
    fitid: i.fitid,
    pago: i.pago,
    subconta_saida_id: subcontaSaidaId || null,
  }));

  const { error } = await supabase.from("lancamentos").insert(linhas);
  if (error) {
    console.error("Erro ao importar lançamentos do extrato:", error);
    if (error.code === "23505") {
      return { erro: "Uma ou mais transações já tinham sido importadas antes (duplicata detectada)." };
    }
    return { erro: "Não foi possível importar os lançamentos." };
  }

  if (subcontaSaidaId) {
    const totalPago = linhas.filter((l) => l.pago).reduce((s, l) => s + l.valor, 0);
    await ajustarSaldoSubconta(supabase, subcontaSaidaId, -totalPago);
  }

  revalidatePath("/lancamentos");
  revalidatePath("/dashboard");
  revalidatePath("/patrimonio");
  return { ok: linhas.length };
}
