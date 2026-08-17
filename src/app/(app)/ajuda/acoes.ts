"use server";

import { revalidatePath } from "next/cache";
import { criarClienteServidor } from "@/lib/supabase/server";

/** Marca (ou troca) a nota de satisfação (1 a 5) do usuário pra uma tela do Manual/ajuda. */
export async function enviarFeedbackTela(tela: string, nota: number) {
  const supabase = await criarClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { erro: "Sua sessão expirou. Entre de novo." };

  if (!Number.isInteger(nota) || nota < 1 || nota > 5) return { erro: "Nota inválida." };

  const { error } = await supabase.from("feedback_telas")
    .upsert(
      { user_id: user.id, tela, nota, atualizado_em: new Date().toISOString() },
      { onConflict: "user_id,tela" }
    );
  if (error) return { erro: "Não foi possível registrar seu feedback." };

  revalidatePath("/ajuda");
  return { ok: true };
}
