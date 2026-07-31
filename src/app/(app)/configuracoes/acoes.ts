"use server";

import { revalidatePath } from "next/cache";
import { criarClienteServidor } from "@/lib/supabase/server";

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
  if (error) return { erro: "Não foi possível salvar agora. Tente de novo." };

  revalidatePath("/configuracoes");
  revalidatePath("/dashboard");
  return { ok: true };
}
