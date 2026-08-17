"use server";

import { revalidatePath } from "next/cache";
import { criarClienteServidor } from "@/lib/supabase/server";
import { garantirAcesso } from "@/lib/planos";
import { extrairSaldoOfx } from "@/lib/extrato";
import { parseValor } from "@/lib/format";
import type { TipoSubconta } from "@/lib/types";

const TIPOS_VALIDOS: TipoSubconta[] = ["conta_corrente", "poupanca", "investimento", "cofrinho", "outro"];

/**
 * Marca (ou desmarca, passando null) qual subconta é "a conta de renda" —
 * o diálogo de pagamento usa isso: crédito sempre entra aqui, débito sempre
 * sai daqui, só pergunta a segunda ponta numa transferência. Só uma por vez.
 */
export async function marcarContaRenda(subcontaId: string | null) {
  const supabase = await criarClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { erro: "Sua sessão expirou. Entre de novo." };

  const { error } = await supabase.from("configuracoes")
    .upsert({ user_id: user.id, subconta_renda_id: subcontaId });
  if (error) return { erro: "Não foi possível salvar." };

  revalidatePath("/", "layout");
  return { ok: true };
}

/**
 * Lê o saldo direto de um extrato OFX (tag padrão <LEDGERBAL>), pra não
 * precisar digitar o valor à mão. Só funciona pra OFX — a maioria dos
 * extratos de investimento é PDF sem padrão entre instituições, então por
 * enquanto essas subcontas continuam com saldo 100% manual (ver
 * docs/gerenciamento-carteira.md).
 */
export async function analisarSaldoOfx(formData: FormData) {
  const arquivo = formData.get("arquivo");
  if (!(arquivo instanceof File) || arquivo.size === 0) return { erro: "Selecione um arquivo." };
  if (!arquivo.name.toLowerCase().endsWith(".ofx")) {
    return { erro: "Importar saldo automático só funciona com arquivo .ofx." };
  }

  const conteudo = await arquivo.text();
  const resultado = extrairSaldoOfx(conteudo);
  if (!resultado) {
    return { erro: "Não encontramos o saldo (tag LEDGERBAL) nesse arquivo. Confira se é um extrato OFX válido." };
  }

  return { ok: true, saldo: resultado.saldo, dataEm: resultado.dataEm };
}

export async function criarConta(formData: FormData) {
  const limite = await garantirAcesso();
  if (!limite.ok) return { erro: limite.mensagem };

  const supabase = await criarClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { erro: "Sua sessão expirou. Entre de novo." };

  const nome = String(formData.get("nome") ?? "").trim();
  if (!nome) return { erro: "Informe o nome da conta." };

  const { error } = await supabase.from("contas_externas").insert({
    user_id: user.id, nome, cor: String(formData.get("cor") ?? "#1F6FEB"),
  });
  if (error) {
    if (error.code === "23505") return { erro: "Já existe uma conta com esse nome." };
    return { erro: "Não foi possível criar a conta." };
  }

  revalidatePath("/patrimonio");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function editarConta(id: string, dados: { nome: string; cor: string }) {
  const supabase = await criarClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { erro: "Sua sessão expirou. Entre de novo." };

  if (!dados.nome.trim()) return { erro: "Informe o nome da conta." };

  const { error } = await supabase.from("contas_externas")
    .update({ nome: dados.nome.trim(), cor: dados.cor }).eq("id", id);
  if (error) {
    if (error.code === "23505") return { erro: "Já existe uma conta com esse nome." };
    return { erro: "Não foi possível salvar as alterações." };
  }

  revalidatePath("/patrimonio");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function excluirConta(id: string) {
  const supabase = await criarClienteServidor();
  const { error } = await supabase.from("contas_externas").delete().eq("id", id);
  if (error) return { erro: "Não foi possível excluir a conta." };

  revalidatePath("/patrimonio");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function criarSubconta(contaId: string, formData: FormData) {
  const limite = await garantirAcesso();
  if (!limite.ok) return { erro: limite.mensagem };

  const supabase = await criarClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { erro: "Sua sessão expirou. Entre de novo." };

  const nome = String(formData.get("nome") ?? "").trim();
  const tipo = String(formData.get("tipo") ?? "");
  const saldo = parseValor(String(formData.get("saldo") ?? ""));

  if (!nome) return { erro: "Informe o nome da subconta." };
  if (!TIPOS_VALIDOS.includes(tipo as TipoSubconta)) return { erro: "Selecione o tipo da subconta." };
  if (!Number.isFinite(saldo)) return { erro: "Informe um saldo válido." };

  const { error } = await supabase.from("subcontas_externas").insert({
    user_id: user.id, conta_id: contaId, nome, tipo, saldo,
  });
  if (error) {
    if (error.code === "23505") return { erro: "Essa conta já tem uma subconta com esse nome." };
    return { erro: "Não foi possível criar a subconta." };
  }

  revalidatePath("/patrimonio");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function editarSubconta(id: string, dados: { nome: string; tipo: string; saldo: string }) {
  const supabase = await criarClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { erro: "Sua sessão expirou. Entre de novo." };

  const saldo = parseValor(dados.saldo);
  if (!dados.nome.trim()) return { erro: "Informe o nome da subconta." };
  if (!TIPOS_VALIDOS.includes(dados.tipo as TipoSubconta)) return { erro: "Selecione o tipo da subconta." };
  if (!Number.isFinite(saldo)) return { erro: "Informe um saldo válido." };

  const { error } = await supabase.from("subcontas_externas")
    .update({ nome: dados.nome.trim(), tipo: dados.tipo, saldo, atualizado_em: new Date().toISOString() })
    .eq("id", id);
  if (error) {
    if (error.code === "23505") return { erro: "Essa conta já tem uma subconta com esse nome." };
    return { erro: "Não foi possível salvar as alterações." };
  }

  revalidatePath("/patrimonio");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function excluirSubconta(id: string) {
  const supabase = await criarClienteServidor();
  const { error } = await supabase.from("subcontas_externas").delete().eq("id", id);
  if (error) return { erro: "Não foi possível excluir a subconta." };

  revalidatePath("/patrimonio");
  revalidatePath("/dashboard");
  return { ok: true };
}
