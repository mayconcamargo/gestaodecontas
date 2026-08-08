"use server";

import { revalidatePath } from "next/cache";
import { criarClienteServidor } from "@/lib/supabase/server";
import { calcularPrestacao, calcularTaxaPelaPrestacao, gerarTabelaAmortizacao } from "@/lib/emprestimo";
import { garantirAcesso } from "@/lib/planos";

export type DadosNovoEmprestimo = {
  nome: string;
  tipo: "emprestei" | "peguei_emprestado";
  valor: number;
  dataInicio: string;
  prazoMeses: number;
  modoCalculo: "taxa" | "prestacao";
  taxaMensalPct?: number;   // % (ex.: 2 = 2% ao mês) — quando modoCalculo = "taxa"
  valorPrestacao?: number;  // quando modoCalculo = "prestacao"
};

/** Cria o empréstimo já com a tabela de amortização inteira gerada (Price). */
export async function criarEmprestimo(dados: DadosNovoEmprestimo) {
  const permitido = await garantirAcesso();
  if (!permitido.ok) return { erro: permitido.mensagem };

  const supabase = await criarClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { erro: "Sua sessão expirou. Entre de novo." };

  if (!dados.nome.trim() || !(dados.valor > 0) || !(dados.prazoMeses > 0) || !dados.dataInicio) {
    return { erro: "Preencha nome, valor, data de início e prazo." };
  }

  let taxaMensal: number;
  if (dados.modoCalculo === "taxa") {
    if (!(dados.taxaMensalPct !== undefined && dados.taxaMensalPct >= 0)) {
      return { erro: "Informe a taxa de juros mensal." };
    }
    taxaMensal = dados.taxaMensalPct / 100;
  } else {
    if (!(dados.valorPrestacao && dados.valorPrestacao > 0)) {
      return { erro: "Informe o valor da prestação." };
    }
    const taxaCalculada = calcularTaxaPelaPrestacao(dados.valor, dados.valorPrestacao, dados.prazoMeses);
    if (taxaCalculada === null) {
      return { erro: "Essa parcela é baixa demais — nem sem juros o valor emprestado fecha nesse prazo. Aumente a parcela ou o prazo." };
    }
    taxaMensal = taxaCalculada;
  }

  const valorPrestacao = calcularPrestacao(dados.valor, taxaMensal, dados.prazoMeses);
  const parcelas = gerarTabelaAmortizacao(dados.valor, taxaMensal, dados.prazoMeses, dados.dataInicio);

  const { data: emprestimo, error: erroEmprestimo } = await supabase.from("emprestimos")
    .insert({
      user_id: user.id,
      nome: dados.nome.trim(),
      tipo: dados.tipo,
      valor: dados.valor,
      data_inicio: dados.dataInicio,
      prazo_meses: dados.prazoMeses,
      taxa_mensal: taxaMensal * 100,
      valor_prestacao: valorPrestacao,
    })
    .select("id")
    .single();

  if (erroEmprestimo || !emprestimo) {
    console.error("Erro ao criar empréstimo:", erroEmprestimo);
    return { erro: "Não foi possível salvar o empréstimo." };
  }

  const { error: erroParcelas } = await supabase.from("parcelas_emprestimo").insert(
    parcelas.map((p) => ({
      user_id: user.id,
      emprestimo_id: emprestimo.id,
      numero: p.numero,
      data_vencimento: p.dataVencimento,
      valor_parcela: p.valorParcela,
      valor_juros: p.valorJuros,
      valor_principal: p.valorPrincipal,
      saldo_devedor: p.saldoDevedor,
    }))
  );

  if (erroParcelas) {
    console.error("Erro ao criar parcelas do empréstimo:", erroParcelas);
    await supabase.from("emprestimos").delete().eq("id", emprestimo.id);
    return { erro: "Não foi possível gerar as parcelas do empréstimo." };
  }

  revalidatePath("/emprestimos");
  return { ok: true, emprestimoId: emprestimo.id as string, valorPrestacao, taxaMensalPct: taxaMensal * 100 };
}

export async function alternarPagoParcela(id: string, pago: boolean) {
  const supabase = await criarClienteServidor();
  const { error } = await supabase.from("parcelas_emprestimo")
    .update({ pago, data_pagamento: pago ? new Date().toISOString().slice(0, 10) : null })
    .eq("id", id);
  if (error) return { erro: "Não foi possível atualizar a parcela." };
  revalidatePath("/emprestimos");
  return { ok: true };
}

export async function encerrarEmprestimo(id: string, ativo: boolean) {
  const supabase = await criarClienteServidor();
  const { error } = await supabase.from("emprestimos").update({ ativo }).eq("id", id);
  if (error) return { erro: "Não foi possível atualizar o empréstimo." };
  revalidatePath("/emprestimos");
  return { ok: true };
}

export async function excluirEmprestimo(id: string) {
  const supabase = await criarClienteServidor();
  const { error } = await supabase.from("emprestimos").delete().eq("id", id);
  if (error) return { erro: "Não foi possível excluir o empréstimo." };
  revalidatePath("/emprestimos");
  return { ok: true };
}
