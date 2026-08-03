import { Trash2, Repeat } from "lucide-react";
import { Cabecalho } from "@/components/layout/Cabecalho";
import { FormNovaFixa } from "@/components/fixas/FormNovaFixa";
import { excluirFixa, alternarFixa, gerarFixasDoMes } from "./acoes";
import { criarClienteServidor } from "@/lib/supabase/server";
import { COR_BUCKET, type Categoria, type DespesaFixa } from "@/lib/types";
import { brl, competenciaAtual, nomeMes } from "@/lib/format";

export default async function Fixas({
  searchParams,
}: { searchParams: Promise<{ mes?: string }> }) {
  const { mes = competenciaAtual() } = await searchParams;
  const supabase = await criarClienteServidor();

  const [{ data: fixasData }, { data: catsData }] = await Promise.all([
    supabase.from("despesas_fixas")
      .select("*, categorias(id, nome, bucket, cor)").order("dia_vencimento"),
    supabase.from("categorias").select("*").order("nome"),
  ]);

  const fixas = (fixasData ?? []) as DespesaFixa[];
  const categorias = (catsData ?? []) as Categoria[];
  const totalAtivo = fixas.filter((f) => f.ativo).reduce((s, f) => s + Number(f.valor), 0);

  return (
    <div className="space-y-6">
      <Cabecalho titulo="Contas fixas"
        descricao={`${brl(totalAtivo)} por mês em contas ativas`} mes={mes}
        acao={
          <form action={gerarFixasDoMes}>
            <input type="hidden" name="mes" value={mes} />
            <button className="btn"><Repeat size={16} /> Gerar contas do mês</button>
          </form>
        } />

      {categorias.length === 0 && (
        <p className="text-sm text-alerta">
          Nenhuma categoria cadastrada ainda. Crie uma na página Categorias antes de adicionar uma conta fixa.
        </p>
      )}

      <FormNovaFixa categorias={categorias} />

      <section className="card">
        {fixas.length === 0 ? (
          <p className="text-fraco text-sm py-6 text-center">
            Cadastre aqui aluguel, energia, internet, escola... tudo que chega todo mês.
          </p>
        ) : (
          <ul className="divide-y divide-linha">
            {fixas.map((f) => (
              <li key={f.id} className="flex flex-wrap items-center gap-3 py-3">
                <span className="size-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: f.categorias ? COR_BUCKET[f.categorias.bucket] : "#DDE3EC" }} />
                <div className="flex-1 min-w-40">
                  <p className={`text-sm ${f.ativo ? "" : "line-through text-fraco"}`}>{f.descricao}</p>
                  <p className="text-xs text-fraco">
                    Dia {f.dia_vencimento} · {f.categorias?.nome}
                  </p>
                </div>
                <span className="num text-sm">{brl(Number(f.valor))}</span>

                <form action={alternarFixa}>
                  <input type="hidden" name="id" value={f.id} />
                  <input type="hidden" name="ativo" value={String(!f.ativo)} />
                  <button className="btn btn-claro h-9 text-xs">{f.ativo ? "Pausar" : "Reativar"}</button>
                </form>

                <form action={excluirFixa}>
                  <input type="hidden" name="id" value={f.id} />
                  <button className="btn btn-fantasma" aria-label={`Excluir ${f.descricao}`}>
                    <Trash2 size={15} />
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-fraco mt-4">
          Gerar as contas de {nomeMes(mes)} cria os lançamentos como &quot;A pagar&quot;.{" "}
          Rodar de novo não duplica nada.
        </p>
      </section>
    </div>
  );
}
