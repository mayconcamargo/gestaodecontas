import Link from "next/link";
import { Lock } from "lucide-react";
import { Cabecalho } from "@/components/layout/Cabecalho";
import { ImportarExtrato } from "@/components/lancamentos/ImportarExtrato";
import { criarClienteServidor } from "@/lib/supabase/server";
import { obterAssinatura, LIMITES_ATIVOS } from "@/lib/planos";
import type { Categoria } from "@/lib/types";

export default async function ImportarExtratoPage() {
  const supabase = await criarClienteServidor();
  const [{ data }, assinatura] = await Promise.all([
    supabase.from("categorias").select("*").order("bucket").order("nome"),
    obterAssinatura(),
  ]);
  const categorias = (data ?? []) as Categoria[];
  const bloquearPadrao = LIMITES_ATIVOS && assinatura.plano !== "pro";
  const importarBloqueado = LIMITES_ATIVOS && assinatura.plano !== "pro";

  return (
    <div className="space-y-6">
      <Cabecalho titulo="Importar extrato" voltarPara="/lancamentos" beta
        descricao="Suba o extrato exportado do seu banco (OFX ou CSV) — a gente lê e você só revisa as categorias." />
      {importarBloqueado ? (
        <section className="card flex flex-col items-center justify-center text-center gap-2 py-12">
          <Lock size={18} className="text-fraco" />
          <p className="text-sm">
            <span className="font-medium">Importar extrato</span> é um recurso do plano Pro vitalício.
          </p>
          <Link href="/configuracoes" className="btn-pro mt-2">Fazer upgrade</Link>
        </section>
      ) : (
        <ImportarExtrato categorias={categorias} bloquearPadrao={bloquearPadrao} />
      )}
    </div>
  );
}
