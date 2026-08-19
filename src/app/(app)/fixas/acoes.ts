"use server";

import { revalidatePath } from "next/cache";
import { criarClienteServidor } from "@/lib/supabase/server";
import { parseValor, somarMeses } from "@/lib/format";
import type { DespesaFixa } from "@/lib/types";

export async function criarFixa(formData: FormData) {
  const supabase = await criarClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { erro: "Sua sessão expirou. Entre de novo." };

  const valor = parseValor(String(formData.get("valor")));
  if (!(valor >= 0)) return { erro: "Valor inválido." };

  const categoriaId = String(formData.get("categoria_id"));

  const parcelado = formData.get("parcelado") === "on";
  let parcelasTotal: number | null = null;
  let parcelasInicial = 1;
  let parcelasMesInicio: string | null = null;
  if (parcelado) {
    parcelasTotal = Number(formData.get("parcelas_total"));
    parcelasInicial = Number(formData.get("parcelas_inicial") || 1);
    const mesInicioForm = String(formData.get("parcelas_mes_inicio") ?? "");
    if (!(parcelasTotal >= 1)) return { erro: "Informe o total de parcelas." };
    if (!mesInicioForm) return { erro: "Informe o mês inicial das parcelas." };
    if (!(parcelasInicial >= 1 && parcelasInicial <= parcelasTotal)) {
      return { erro: "A parcela inicial precisa estar entre 1 e o total de parcelas." };
    }
    parcelasMesInicio = `${mesInicioForm}-01`;
  }

  let limiteOcorrencias: number | null = null;
  if (!parcelado && formData.get("limitado") === "on") {
    limiteOcorrencias = Number(formData.get("limite_ocorrencias"));
    if (!(limiteOcorrencias >= 1)) return { erro: "Informe a quantidade de meses do contrato." };
  }

  const { error } = await supabase.from("despesas_fixas").insert({
    user_id: user.id,
    descricao: String(formData.get("descricao")).trim(),
    valor,
    dia_vencimento: Number(formData.get("dia_vencimento")),
    categoria_id: categoriaId,
    parcelas_total: parcelasTotal,
    parcelas_inicial: parcelasInicial,
    parcelas_mes_inicio: parcelasMesInicio,
    limite_ocorrencias: limiteOcorrencias,
  });
  if (error) return { erro: "Não foi possível criar a conta fixa." };

  revalidatePath("/fixas");
  return { ok: true };
}

export async function editarFixa(id: string, dados: {
  descricao: string; valor: number; dia_vencimento: number; categoria_id: string;
  parcelas_total?: number | null; parcelas_inicial?: number; parcelas_mes_inicio?: string | null;
  limite_ocorrencias?: number | null;
}) {
  const supabase = await criarClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { erro: "Sua sessão expirou. Entre de novo." };

  if (!dados.descricao.trim() || !(dados.valor >= 0) || !dados.categoria_id) {
    return { erro: "Preencha descrição, valor e categoria." };
  }
  if (dados.parcelas_total != null) {
    if (!(dados.parcelas_total >= 1)) return { erro: "Informe o total de parcelas." };
    if (!dados.parcelas_mes_inicio) return { erro: "Informe o mês inicial das parcelas." };
    const inicial = dados.parcelas_inicial ?? 1;
    if (!(inicial >= 1 && inicial <= dados.parcelas_total)) {
      return { erro: "A parcela inicial precisa estar entre 1 e o total de parcelas." };
    }
  } else if (dados.limite_ocorrencias != null && !(dados.limite_ocorrencias >= 1)) {
    return { erro: "Informe a quantidade de meses do contrato." };
  }

  const { error } = await supabase.from("despesas_fixas")
    .update({
      descricao: dados.descricao.trim(),
      valor: dados.valor,
      dia_vencimento: dados.dia_vencimento,
      categoria_id: dados.categoria_id,
      parcelas_total: dados.parcelas_total ?? null,
      parcelas_inicial: dados.parcelas_inicial ?? 1,
      parcelas_mes_inicio: dados.parcelas_mes_inicio ?? null,
      limite_ocorrencias: dados.parcelas_total != null ? null : (dados.limite_ocorrencias ?? null),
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

function linhaDoMes(f: DespesaFixa, userId: string, mes: string, parcelaNumero: number | null) {
  const [ano, m] = mes.split("-").map(Number);
  const ultimoDia = new Date(ano, m, 0).getDate();
  return {
    user_id: userId,
    data: `${ano}-${String(m).padStart(2, "0")}-${String(Math.min(f.dia_vencimento, ultimoDia)).padStart(2, "0")}`,
    descricao: f.descricao,
    valor: f.valor,
    categoria_id: f.categoria_id,
    tipo: "fixa" as const,
    pago: false,
    despesa_fixa_id: f.id,
    parcela_numero: parcelaNumero,
    parcela_total: f.parcelas_total,
  };
}

export async function gerarFixasDoMes(mes: string) {
  const supabase = await criarClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { erro: "Sua sessão expirou. Entre de novo." };

  const { data: fixas } = await supabase.from("despesas_fixas").select("*").eq("ativo", true);
  const { data: jaGerados } = await supabase.from("lancamentos")
    .select("despesa_fixa_id, data").not("despesa_fixa_id", "is", null);

  // dedup por fixa+competência (não por data exata) — mesma regra de sempre: rodar de novo não duplica.
  const feitos = new Set((jaGerados ?? []).map((l) => `${l.despesa_fixa_id}|${l.data.slice(0, 7)}`));

  // quantas vezes cada fixa já foi gerada no total — usado pra travar recorrência com contrato
  // (limite_ocorrencias), já que ali não existe um cronograma fixo, só uma contagem acumulada.
  const contagem = new Map<string, number>();
  for (const l of jaGerados ?? []) {
    if (!l.despesa_fixa_id) continue;
    contagem.set(l.despesa_fixa_id, (contagem.get(l.despesa_fixa_id) ?? 0) + 1);
  }

  const novos: ReturnType<typeof linhaDoMes>[] = [];
  for (const f of (fixas ?? []) as DespesaFixa[]) {
    if (f.parcelas_total != null && f.parcelas_mes_inicio) {
      // parcelada: a janela inteira tem fim definido, então gera todos os meses de uma vez,
      // não só o mês visualizado — sem isso o usuário teria que clicar mês a mês até o fim do plano.
      for (let p = f.parcelas_inicial; p <= f.parcelas_total; p++) {
        const mesDaParcela = somarMeses(f.parcelas_mes_inicio.slice(0, 7), p - f.parcelas_inicial);
        if (feitos.has(`${f.id}|${mesDaParcela}`)) continue;
        novos.push(linhaDoMes(f, user.id, mesDaParcela, p));
      }
    } else {
      // recorrência normal: só o mês visualizado, como sempre — mas com contrato
      // (limite_ocorrencias), para de gerar depois de atingir a quantidade combinada.
      if (feitos.has(`${f.id}|${mes}`)) continue;
      if (f.limite_ocorrencias != null && (contagem.get(f.id) ?? 0) >= f.limite_ocorrencias) continue;
      novos.push(linhaDoMes(f, user.id, mes, null));
    }
  }

  if (novos.length) {
    const { error } = await supabase.from("lancamentos").insert(novos);
    if (error) return { erro: "Não foi possível gerar as contas do mês." };
  }

  revalidatePath("/fixas");
  revalidatePath("/lancamentos");
  revalidatePath("/dashboard");
  return { ok: true, quantidade: novos.length };
}
