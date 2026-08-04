import { createClient } from "@supabase/supabase-js";

/**
 * Cliente com a service role key — ignora RLS por completo.
 * Uso restrito a rotas de servidor sem sessão de usuário (ex.: webhook de
 * pagamento), que precisam gravar na linha de OUTRO usuário (identificado
 * por `external_reference`). NUNCA importar isso em código que roda no
 * navegador nem em Server Components/Actions comuns.
 */
export function criarClienteAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !chave) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY não configurada.");
  }
  return createClient(url, chave, { auth: { persistSession: false } });
}
