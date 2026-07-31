import type { Resumo } from "@/lib/calculos";
import { COR_BUCKET } from "@/lib/types";
import { brl, pct } from "@/lib/format";

export function Trilho({ resumo }: { resumo: Resumo }) {
  const { renda, lista, totalGasto } = resumo;
  const pctTotal = renda > 0 ? (totalGasto / renda) * 100 : 0;
  const escala = Math.max(100, Math.ceil(pctTotal / 10) * 10);
  const larg = (p: number) => `${Math.max(0, (p / escala) * 100)}%`;
  const pctMeta = (m: number) => (renda > 0 ? (m / renda) * 100 : 0);

  const metasPct = lista.map((b) => pctMeta(b.meta));
  const marcas = [metasPct[0], metasPct[0] + metasPct[1]];

  return (
    <section className="card">
      <div className="flex flex-wrap gap-3 items-baseline justify-between mb-5">
        <div>
          <p className="rotulo">Trilho do mês</p>
          <h2 className="text-xl">Onde sua renda foi parar</h2>
        </div>
        <p className="text-sm text-fraco">
          <span className="num text-tinta text-lg">{brl(renda)}</span> de renda
        </p>
      </div>

      <div className="relative">
        <p className="rotulo mb-1.5">Meta</p>
        <div className="flex h-2.5 gap-[2px] overflow-hidden rounded-full bg-papel">
          {lista.map((b) => (
            <span key={b.bucket} style={{ width: larg(pctMeta(b.meta)), backgroundColor: COR_BUCKET[b.bucket], opacity: 0.3 }} />
          ))}
        </div>

        <p className="rotulo mt-4 mb-1.5">Real</p>
        <div className="flex h-10 gap-[2px] overflow-hidden rounded-xl bg-papel">
          {lista.map((b) => (
            <span key={b.bucket} title={`${b.rotulo}: ${brl(b.gasto)}`}
              style={{ width: larg(b.percentualDaRenda), backgroundColor: COR_BUCKET[b.bucket] }} />
          ))}
        </div>

        {marcas.map((m, i) => (
          <span key={i} aria-hidden
            className="absolute top-5 bottom-0 border-l border-dashed border-tinta/35"
            style={{ left: larg(m) }} />
        ))}
        {escala > 100 && (
          <span aria-hidden className="absolute top-5 bottom-0 border-l-2 border-alerta" style={{ left: larg(100) }} />
        )}
      </div>

      <dl className="grid sm:grid-cols-3 gap-4 mt-6">
        {lista.map((b) => (
          <div key={b.bucket} className="flex gap-2.5">
            <span className="w-1 rounded-full shrink-0" style={{ backgroundColor: COR_BUCKET[b.bucket] }} />
            <div>
              <dt className="text-sm font-medium">{b.rotulo}</dt>
              <dd className="num text-lg">{brl(b.gasto)}</dd>
              <dd className="text-xs text-fraco">
                {pct(b.percentualDaRenda)} da renda · meta {brl(b.meta)}
              </dd>
            </div>
          </div>
        ))}
      </dl>

      {escala > 100 && (
        <p className="text-xs text-alerta mt-4">
          A linha vermelha marca 100% da renda. Tudo à direita dela saiu do seu bolso sem ter de onde vir.
        </p>
      )}
    </section>
  );
}
