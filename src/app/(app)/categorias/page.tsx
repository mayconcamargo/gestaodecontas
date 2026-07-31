import { Cabecalho } from "@/components/layout/Cabecalho";
import { BotaoExcluirCategoria } from "@/components/categorias/BotaoExcluirCategoria";
import { criarCategoria } from "./acoes";
import { criarClienteServidor } from "@/lib/supabase/server";
import { BUCKETS, ROTULO_BUCKET, COR_BUCKET, type Categoria } from "@/lib/types";

export default async function Categorias() {
  const supabase = await criarClienteServidor();
  const { data } = await supabase.from("categorias").select("*").order("nome");
  const categorias = (data ?? []) as Categoria[];

  return (
    <div className="space-y-6">
      <Cabecalho titulo="Categorias"
        descricao="Toda categoria pertence a um dos três grupos do método." />

      <form action={criarCategoria} className="card grid gap-3 md:grid-cols-[1fr_240px_80px_auto] md:items-end">
        <div>
          <label className="label" htmlFor="nome">Nome</label>
          <input id="nome" name="nome" required className="campo" placeholder="Ex.: Farmácia" />
        </div>
        <div>
          <label className="label" htmlFor="bucket">Grupo</label>
          <select id="bucket" name="bucket" className="campo" defaultValue="necessidade">
            {BUCKETS.map((b) => <option key={b} value={b}>{ROTULO_BUCKET[b]}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="cor">Cor</label>
          <input id="cor" name="cor" type="color" defaultValue="#1F6FEB" className="campo p-1 cursor-pointer" />
        </div>
        <button className="btn">Adicionar categoria</button>
      </form>

      <div className="grid md:grid-cols-3 gap-4">
        {BUCKETS.map((b) => (
          <section key={b} className="card">
            <div className="flex items-center gap-2 mb-3">
              <span className="size-2.5 rounded-full" style={{ backgroundColor: COR_BUCKET[b] }} />
              <h2 className="text-base">{ROTULO_BUCKET[b]}</h2>
            </div>
            <ul className="space-y-1">
              {categorias.filter((c) => c.bucket === b).map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-2 py-1 border-b border-linha/60 last:border-0">
                  <span className="flex items-center gap-2 text-sm">
                    <span className="size-2 rounded-full" style={{ backgroundColor: c.cor }} />
                    {c.nome}
                  </span>
                  <BotaoExcluirCategoria id={c.id} nome={c.nome} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
