import { Cabecalho } from "@/components/layout/Cabecalho";
import { LinhaCategoria } from "@/components/categorias/LinhaCategoria";
import { FormNovaCategoria } from "@/components/categorias/FormNovaCategoria";
import { criarClienteServidor } from "@/lib/supabase/server";
import { BUCKETS, ROTULO_BUCKET, COR_BUCKET, type Categoria } from "@/lib/types";

export default async function Categorias() {
  const supabase = await criarClienteServidor();
  const { data } = await supabase.from("categorias").select("*").order("nome");
  const categorias = (data ?? []) as Categoria[];

  return (
    <div className="space-y-6">
      <Cabecalho titulo="Categorias" ajuda="categorias" descricao="Toda categoria pertence a um dos três grupos do método." />

      <FormNovaCategoria />

      <div className="grid md:grid-cols-3 gap-4">
        {BUCKETS.map((b) => (
          <section key={b} className="card">
            <div className="flex items-center gap-2 mb-3">
              <span className="size-2.5 rounded-full" style={{ backgroundColor: COR_BUCKET[b] }} />
              <h2 className="text-base">{ROTULO_BUCKET[b]}</h2>
            </div>
            <ul className="space-y-1">
              {categorias.filter((c) => c.bucket === b).map((c) => (
                <LinhaCategoria key={c.id} categoria={c} bloqueada={false} />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
