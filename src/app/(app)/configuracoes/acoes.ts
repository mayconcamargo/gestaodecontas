"use server";

import { revalidatePath } from "next/cache";
import { Resend } from "resend";
import { criarClienteServidor } from "@/lib/supabase/server";
import type { ModeloOrcamento } from "@/lib/types";

const ITENS_MENU_VALIDOS = ["/dashboard", "/lancamentos", "/categorias", "/fixas", "/renda", "/emprestimos", "/notas-fiscais", "/patrimonio"];

const EMAIL_SUPORTE = "camfinxgestaodecontas@gmail.com";
const EMAIL_REMETENTE = "Suporte CamFinx <suporte@mail.camfinx.online>";
const ROTULO_TIPO_SUPORTE: Record<string, string> = {
  problema: "Problema",
  melhoria: "Sugestão de melhoria",
  duvida: "Dúvida",
};
const ANEXO_QUANTIDADE_MAXIMA = 10;
const ANEXO_TAMANHO_MAXIMO_TOTAL = 17 * 1024 * 1024;
const ANEXO_TIPOS_ACEITOS = ["image/", "video/"];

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

/** Envia a mensagem do formulário de Suporte por email, com o usuário como reply-to. */
export async function enviarSuporte(formData: FormData) {
  const supabase = await criarClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user?.email) return { erro: "Sua sessão expirou. Entre de novo." };

  const tipo = String(formData.get("tipo") ?? "");
  const mensagem = String(formData.get("mensagem") ?? "").trim();
  const rotuloTipo = ROTULO_TIPO_SUPORTE[tipo];

  if (!rotuloTipo) return { erro: "Selecione o tipo de mensagem." };
  if (mensagem.length < 10) return { erro: "Descreva com mais detalhes (mínimo 10 caracteres)." };

  const arquivos = formData.getAll("anexo").filter((a): a is File => a instanceof File && a.size > 0);
  let attachments: { filename: string; content: Buffer }[] | undefined;
  if (arquivos.length > 0) {
    if (arquivos.length > ANEXO_QUANTIDADE_MAXIMA) {
      return { erro: `Você pode enviar no máximo ${ANEXO_QUANTIDADE_MAXIMA} anexos.` };
    }
    if (arquivos.some((a) => !ANEXO_TIPOS_ACEITOS.some((t) => a.type.startsWith(t)))) {
      return { erro: "Cada anexo precisa ser uma imagem ou um vídeo." };
    }
    if (arquivos.reduce((soma, a) => soma + a.size, 0) > ANEXO_TAMANHO_MAXIMO_TOTAL) {
      return { erro: "O total dos anexos precisa ficar até 17 MB (limite de envio por email)." };
    }
    attachments = await Promise.all(
      arquivos.map(async (a) => ({ filename: a.name, content: Buffer.from(await a.arrayBuffer()) }))
    );
  }

  const resend = new Resend(process.env.RESEND_API_KEY);
  const { error } = await resend.emails.send({
    from: EMAIL_REMETENTE,
    to: EMAIL_SUPORTE,
    replyTo: user.email,
    subject: `[Suporte CamFinx] ${rotuloTipo}`,
    text: `De: ${user.email}\nTipo: ${rotuloTipo}\n\n${mensagem}`,
    attachments,
  });
  if (error) { console.error("Erro ao enviar suporte:", error); return { erro: "Não foi possível enviar agora. Tente de novo." }; }

  return { ok: true };
}
