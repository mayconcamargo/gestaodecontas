"use server";

import { revalidatePath } from "next/cache";
import { criarClienteServidor } from "@/lib/supabase/server";
import type { ModeloOrcamento } from "@/lib/types";

const ITENS_MENU_VALIDOS = ["/dashboard", "/lancamentos", "/categorias", "/fixas", "/renda", "/emprestimos", "/notas-fiscais"];

export async function salvarPercentuais(formData: FormData) {
  const supabase = await criarClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { erro: "Sua sessão expirou. Entre de novo." };

  const n = Number(formData.get("pct_necessidades"));
  const d = Number(formData.get("pct_desejos"));
  const p = Number(formData.get("pct_prioridades"));

  if (![n, d, p].every(Number.isFinite) || Math.round(n + d + p) !== 100) {
    return { erro: "A soma dos três percentuais precisa ser exatamente 100." };
  }

  const { error } = await supabase.from("configuracoes").upsert({
    user_id: user.id, pct_necessidades: n, pct_desejos: d, pct_prioridades: p,
  });
  if (error) { console.error("Erro ao salvar configurações:", error); return { erro: "Não foi possível salvar agora. Tente de novo." }; }

  revalidatePath("/configuracoes");
  revalidatePath("/dashboard");
  return { ok: true };
}

/** Qual modelo de orçamento a conta usa (só troca o modelo — não mexe nas configurações de nenhum dos dois). */
export async function salvarModeloOrcamento(modelo: ModeloOrcamento) {
  const supabase = await criarClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { erro: "Sua sessão expirou. Entre de novo." };

  const { error } = await supabase.from("configuracoes")
    .upsert({ user_id: user.id, modelo_orcamento: modelo });
  if (error) { console.error("Erro ao salvar configurações:", error); return { erro: "Não foi possível salvar agora. Tente de novo." }; }

  revalidatePath("/configuracoes");
  revalidatePath("/dashboard");
  return { ok: true };
}

/** Itens do menu lateral que o usuário escolheu esconder (ex.: ["/fixas", "/renda"]). */
export async function salvarMenuItens(itensOcultos: string[]) {
  const supabase = await criarClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { erro: "Sua sessão expirou. Entre de novo." };

  const validos = itensOcultos.filter((i) => ITENS_MENU_VALIDOS.includes(i));

  const { error } = await supabase.from("configuracoes")
    .upsert({ user_id: user.id, menu_itens_ocultos: validos });
  if (error) { console.error("Erro ao salvar configurações:", error); return { erro: "Não foi possível salvar agora. Tente de novo." }; }

  revalidatePath("/", "layout");
  return { ok: true };
}

/** Marca as novidades atuais como lidas (ver src/lib/atualizacoes.ts) — some o alerta no sino até a próxima. */
export async function confirmarLeituraAtualizacoes() {
  const supabase = await criarClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { erro: "Sua sessão expirou. Entre de novo." };

  const { error } = await supabase.from("configuracoes")
    .upsert({ user_id: user.id, atualizacoes_vistas_em: new Date().toISOString() });
  if (error) { console.error("Erro ao salvar configurações:", error); return { erro: "Não foi possível salvar agora. Tente de novo." }; }

  revalidatePath("/", "layout");
  return { ok: true };
}

/** Alocação de renda por categoria pro Orçamento Base Zero — substitui a lista inteira a cada salvamento. */
export async function salvarMetasCategoria(itens: { categoria_id: string; valor_planejado: number }[]) {
  const supabase = await criarClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { erro: "Sua sessão expirou. Entre de novo." };

  const validos = itens.filter((i) => i.categoria_id && i.valor_planejado >= 0);

  const { error } = await supabase.from("metas_categoria")
    .upsert(
      validos.map((i) => ({ user_id: user.id, categoria_id: i.categoria_id, valor_planejado: i.valor_planejado })),
      { onConflict: "user_id,categoria_id" }
    );
  if (error) { console.error("Erro ao salvar configurações:", error); return { erro: "Não foi possível salvar agora. Tente de novo." }; }

  revalidatePath("/configuracoes");
  return { ok: true };
}
