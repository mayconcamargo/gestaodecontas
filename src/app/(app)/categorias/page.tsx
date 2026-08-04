import { Cabecalho } from "@/components/layout/Cabecalho";
import { LinhaCategoria } from "@/components/categorias/LinhaCategoria";
import { FormNovaCategoria } from "@/components/categorias/FormNovaCategoria";
import { criarClienteServidor } from "@/lib/supabase/server";
import { obterAssinatura, LIMITE_GRATIS, LIMITES_ATIVOS } from "@/lib/planos";
import { BUCKETS, ROTULO_BUCKET, COR_BUCKET, type Categoria } from "@/lib/types";

export default async function Categorias() {
  const supabase = await criarClienteServidor();
  const [{ data }, assinatura] = await Promise.all([
    supabase.from("categorias").select("*").order("nome"),
    obterAssinatura(),
  ]);
  const categorias = (data ?? []) as Categoria[];
  const personalizadas = categorias.filter((c) => !c.padrao).length;
  const limitesAtivos = LIMITES_ATIVOS && assinatura.plano !== "pro";

  const descricao = !limitesAtivos
    ? "Toda categoria pertence a um dos três grupos do método."
    : `${personalizadas}/${LIMITE_GRATIS.categoriasPersonalizadas} categorias próprias no plano grátis · as 15 categorias padrão exigem o Pro`;

  return (
    <div className="space-y-6">
      <Cabecalho titulo="Categorias" descricao={descricao} />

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
                <LinhaCategoria key={c.id} categoria={c} bloqueada={Boolean(c.padrao) && limitesAtivos} />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
