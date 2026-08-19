import { LinhaLancamento } from "./LinhaLancamento";
import type { Categoria, Lancamento, SubcontaExterna } from "@/lib/types";

export function TabelaLancamentos({ itens, categorias, subcontas, contaRendaId, bloquearPadrao }: {
  itens: Lancamento[]; categorias: Categoria[]; subcontas: SubcontaExterna[]; contaRendaId: string | null; bloquearPadrao: boolean;
}) {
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
            <th className="font-medium pb-2 pr-3">Parcela</th>
            <th className="font-medium pb-2 pr-3">Situação</th>
            <th className="font-medium pb-2 text-right">Valor</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {itens.map((item) => (
            <LinhaLancamento key={item.id} item={item} categorias={categorias} subcontas={subcontas}
              contaRendaId={contaRendaId} bloquearPadrao={bloquearPadrao} />
          ))}
        </tbody>
      </table>
    </section>
  );
}
