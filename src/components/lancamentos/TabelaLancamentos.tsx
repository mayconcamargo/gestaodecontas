import { Trash2 } from "lucide-react";
import { excluirLancamento, alternarPago } from "@/app/(app)/lancamentos/acoes";
import { COR_BUCKET, type Lancamento } from "@/lib/types";
import { brl, dataBR } from "@/lib/format";

export function TabelaLancamentos({ itens }: { itens: Lancamento[] }) {
  if (!itens.length) {
    return (
      <section className="card text-center py-12">
        <p className="text-fraco">Nenhum lançamento neste mês.</p>
        <p className="text-fraco text-sm">Use o formulário acima para começar.</p>
      </section>
    );
  }

  return (
    <section className="card overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-fraco border-b border-linha">
            <th className="font-medium pb-2 pr-3">Data</th>
            <th className="font-medium pb-2 pr-3">Descrição</th>
            <th className="font-medium pb-2 pr-3">Categoria</th>
            <th className="font-medium pb-2 pr-3">Situação</th>
            <th className="font-medium pb-2 text-right">Valor</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {itens.map((l) => (
            <tr key={l.id} className="border-b border-linha/70 last:border-0">
              <td className="py-2.5 pr-3 num text-fraco whitespace-nowrap">{dataBR(l.data)}</td>
              <td className="py-2.5 pr-3">{l.descricao}</td>
              <td className="py-2.5 pr-3">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-full shrink-0"
                    style={{ backgroundColor: l.categorias ? COR_BUCKET[l.categorias.bucket] : "#DDE3EC" }} />
                  {l.categorias?.nome ?? "—"}
                </span>
              </td>
              <td className="py-2.5 pr-3">
                <form action={alternarPago}>
                  <input type="hidden" name="id" value={l.id} />
                  <input type="hidden" name="pago" value={String(!l.pago)} />
                  <button className={`text-xs px-2 py-1 rounded-lg border ${
                    l.pago ? "border-prioridade/40 text-prioridade" : "border-linha text-fraco"}`}>
                    {l.pago ? "Pago" : "A pagar"}
                  </button>
                </form>
              </td>
              <td className="py-2.5 num text-right whitespace-nowrap">{brl(Number(l.valor))}</td>
              <td className="pl-2">
                <form action={excluirLancamento}>
                  <input type="hidden" name="id" value={l.id} />
                  <button className="btn btn-fantasma" aria-label={`Excluir ${l.descricao}`}>
                    <Trash2 size={15} />
                  </button>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
