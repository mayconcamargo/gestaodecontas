import { Cabecalho } from "@/components/layout/Cabecalho";
import { NavManual } from "@/components/ajuda/NavManual";
import { SecaoManual } from "@/components/ajuda/SecaoManual";
import { MANUAL } from "@/lib/manual";
import { criarClienteServidor } from "@/lib/supabase/server";

export default async function AjudaPage() {
  const supabase = await criarClienteServidor();
  const { data } = await supabase.from("feedback_telas").select("tela, nota");
  const feedback = new Map((data ?? []).map((f) => [f.tela, f.nota as number]));

  return (
    <div className="space-y-6">
      <Cabecalho titulo="Manual" descricao="Pra que serve cada tela do CamFinx, com passo a passo e prints." />

      <div className="grid lg:grid-cols-[200px_1fr] gap-6 items-start">
        <NavManual />
        <div className="space-y-16">
          {MANUAL.map((secao) => (
            <SecaoManual key={secao.slug} secao={secao} feedbackInicial={feedback.get(secao.slug) ?? null} />
          ))}
        </div>
      </div>
    </div>
  );
}
