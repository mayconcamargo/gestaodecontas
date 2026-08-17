import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Ajusta o saldo de uma subconta externa de forma atômica (via função no
 * banco — evita ler-e-escrever em JS). Usado sempre que um lançamento
 * vinculado a uma subconta muda de estado (marcado/desmarcado como pago,
 * editado, excluído) — ver lancamentos/acoes.ts.
 */
export async function ajustarSaldoSubconta(supabase: SupabaseClient, subcontaId: string, delta: number) {
  if (!delta) return;
  await supabase.rpc("ajustar_saldo_subconta", { p_subconta_id: subcontaId, p_delta: delta });
}
