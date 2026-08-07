import { Cabecalho } from "@/components/layout/Cabecalho";
import { ImportarExtrato } from "@/components/lancamentos/ImportarExtrato";
import { criarClienteServidor } from "@/lib/supabase/server";
import type { Categoria } from "@/lib/types";

export default async function ImportarExtratoPage() {
  const supabase = await criarClienteServidor();
  const { data } = await supabase.from("categorias").select("*").order("bucket").order("nome");
  const categorias = (data ?? []) as Categoria[];

  return (
    <div className="space-y-6">
      <Cabecalho titulo="Importar extrato" voltarPara="/lancamentos" beta
        descricao="Suba o extrato exportado do seu banco (OFX ou CSV) — a gente lê e você só revisa as categorias." />
      <ImportarExtrato categorias={categorias} bloquearPadrao={false} />
    </div>
  );
}
