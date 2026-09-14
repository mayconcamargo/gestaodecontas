import type { ResumoBaseZero as ResumoBaseZeroType } from "@/lib/calculos";
import { brl, pct } from "@/lib/format";

export function ResumoBaseZero({ resumo }: { resumo: ResumoBaseZeroType }) {
  const { renda, totalPlanejado, naoAlocado, lista } = resumo;
  const fechou = naoAlocado === 0;

  return (
    <section className="card">
      <div className="flex flex-wrap gap-3 items-baseline justify-between mb-5">
        <div>
          <p className="rotulo">Orçamento Base Zero</p>
          <h2 className="text-xl">Cada real com um destino</h2>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center mb-6">
        <div className="rounded-xl border border-linha p-3 min-w-0">
          <p className="rotulo mb-1">Renda do mês</p>
          <p className="num text-lg break-words">{brl(renda)}</p>
        </div>
        <div className="rounded-xl border border-linha p-3 min-w-0">
          <p className="rotulo mb-1">Planejado</p>
          <p className="num text-lg break-words">{brl(totalPlanejado)}</p>
        </div>
        <div className={`rounded-xl border p-3 min-w-0 ${fechou ? "border-prioridade/40" : "border-alerta/40"}`}>
          <p className="rotulo mb-1">Não alocado</p>
          <p className={`num text-lg break-words ${fechou ? "text-prioridade" : "text-alerta"}`}>{brl(naoAlocado)}</p>
        </div>
      </div>

      {lista.length === 0 ? (
        <p className="text-fraco text-sm py-6 text-center">
          Nenhum gasto nem meta neste mês ainda. Defina o planejado por categoria em Configurações → Modelos.
        </p>
      ) : (
        <div className="space-y-4">
          {lista.map((c) => {
            const estourou = c.saldo < 0;
            return (
              <div key={c.categoriaId}>
                <div className="flex items-center justify-between gap-3 mb-1.5">
                  <span className="flex items-center gap-1.5 text-sm min-w-0">
                    <span className="size-2 rounded-full shrink-0" style={{ backgroundColor: c.cor }} />
                    <span className="truncate">{c.nome}</span>
                  </span>
                  <span className="num text-sm text-fraco shrink-0">{brl(c.gasto)} de {brl(c.meta)}</span>
                </div>
                <div className="h-2 rounded-full bg-papel overflow-hidden">
                  <span className="block h-full rounded-full transition-[width]"
                    style={{
                      width: `${Math.min(100, c.percentualDaMeta)}%`,
                      backgroundColor: estourou ? "#D64545" : c.cor,
                    }} />
                </div>
                <p className={`text-xs mt-1 ${estourou ? "text-alerta font-medium" : "text-fraco"}`}>
                  {c.meta === 0
                    ? "Sem planejado definido"
                    : estourou
                      ? `Passou ${brl(-c.saldo)} do planejado`
                      : `Ainda cabem ${brl(c.saldo)} · ${pct(c.percentualDaMeta)} usado`}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
