import { LinhaLancamento } from "./LinhaLancamento";
import type { Categoria, Lancamento } from "@/lib/types";

export function TabelaLancamentos({ itens, categorias, bloquearPadrao }: {
  itens: Lancamento[]; categorias: Categoria[]; bloquearPadrao: boolean;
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
            <th className="font-medium pb-2 pr-3">Situação</th>
            <th className="font-medium pb-2 text-right">Valor</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {itens.map((item) => (
            <LinhaLancamento key={item.id} item={item} categorias={categorias} bloquearPadrao={bloquearPadrao} />
          ))}
        </tbody>
      </table>
    </section>
  );
}
