import { Cabecalho } from "@/components/layout/Cabecalho";
import { ImportarExtrato } from "@/components/lancamentos/ImportarExtrato";
import { criarClienteServidor } from "@/lib/supabase/server";
import type { Categoria, SubcontaExterna } from "@/lib/types";

export default async function ImportarExtratoPage() {
  const supabase = await criarClienteServidor();
  const [{ data: catsData }, { data: subcontasData }] = await Promise.all([
    supabase.from("categorias").select("*").order("bucket").order("nome"),
    supabase.from("subcontas_externas").select("*, contas_externas(nome)").order("nome"),
  ]);
  const categorias = (catsData ?? []) as Categoria[];
  const subcontas = (subcontasData ?? []) as SubcontaExterna[];

  return (
    <div className="space-y-6">
      <Cabecalho titulo="Importar extrato" voltarPara="/lancamentos" beta
        descricao="Suba o extrato exportado do seu banco (OFX ou CSV), a gente lê e você só revisa as categorias." />
      <ImportarExtrato categorias={categorias} subcontas={subcontas} bloquearPadrao={false} />
    </div>
  );
}
