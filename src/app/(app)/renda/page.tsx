import { Trash2 } from "lucide-react";
import { Cabecalho } from "@/components/layout/Cabecalho";
import { criarReceita, excluirReceita } from "./acoes";
import { carregarMes } from "@/lib/dados";
import { brl, competenciaAtual, nomeMes } from "@/lib/format";

export default async function Renda({
  searchParams,
}: { searchParams: Promise<{ mes?: string }> }) {
  const { mes = competenciaAtual() } = await searchParams;
  const { receitas, renda, config } = await carregarMes(mes);

  const metas = [
    ["Necessidades", (renda * config.pct_necessidades) / 100],
    ["Desejos", (renda * config.pct_desejos) / 100],
    ["Prioridades", (renda * config.pct_prioridades) / 100],
  ] as const;

  return (
    <div className="space-y-6">
      <Cabecalho titulo="Renda"
        descricao={`${brl(renda)} disponíveis em ${nomeMes(mes)}`} mes={mes} />

      <form action={criarReceita} className="card grid gap-3 md:grid-cols-[1fr_150px_auto_auto] md:items-end">
        <input type="hidden" name="mes" value={mes} />
        <div>
          <label className="label" htmlFor="descricao">De onde vem</label>
          <input id="descricao" name="descricao" required className="campo" placeholder="Ex.: Salário" />
        </div>
        <div>
          <label className="label" htmlFor="valor">Valor</label>
          <input id="valor" name="valor" required inputMode="decimal" className="campo num" placeholder="0,00" />
        </div>
        <label className="flex items-center gap-2 text-sm h-11">
          <input type="checkbox" name="recorrente" defaultChecked className="size-4 accent-[#10233A]" />
          Repete todo mês
        </label>
        <button className="btn">Adicionar renda</button>
      </form>

      <div className="grid md:grid-cols-2 gap-4">
        <section className="card">
          <h2 className="text-base mb-3">Entradas de {nomeMes(mes)}</h2>
          {receitas.length === 0 ? (
            <p className="text-sm text-fraco py-4">Nada cadastrado para este mês.</p>
          ) : (
            <ul className="divide-y divide-linha">
              {receitas.map((r) => (
                <li key={r.id} className="flex items-center gap-3 py-2.5">
                  <div className="flex-1">
                    <p className="text-sm">{r.descricao}</p>
                    <p className="text-xs text-fraco">{r.recorrente ? "Todo mês" : "Só neste mês"}</p>
                  </div>
                  <span className="num text-sm">{brl(Number(r.valor))}</span>
                  <form action={excluirReceita}>
                    <input type="hidden" name="id" value={r.id} />
                    <button className="btn btn-fantasma" aria-label={`Excluir ${r.descricao}`}>
                      <Trash2 size={15} />
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <h2 className="text-base mb-1">Suas metas com essa renda</h2>
          <p className="text-xs text-fraco mb-4">É isso que o método reserva para cada grupo.</p>
          <dl className="space-y-3">
            {metas.map(([nome, valor]) => (
              <div key={nome} className="flex items-baseline justify-between border-b border-linha/70 pb-2">
                <dt className="text-sm">{nome}</dt>
                <dd className="num">{brl(valor)}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </div>
  );
}
