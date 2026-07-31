import type { Resumo } from "@/lib/calculos";
import { COR_BUCKET } from "@/lib/types";
import { brl, pct } from "@/lib/format";

export function CardsBuckets({ resumo }: { resumo: Resumo }) {
  return (
    <div className="grid sm:grid-cols-3 gap-4">
      {resumo.lista.map((b) => {
        const estourou = b.saldo < 0;
        const cor = COR_BUCKET[b.bucket];
        return (
          <article key={b.bucket} className="card">
            <div className="flex items-center gap-2 mb-3">
              <span className="size-2.5 rounded-full" style={{ backgroundColor: cor }} />
              <h3 className="text-sm font-medium">{b.rotulo}</h3>
            </div>

            <p className="num text-2xl leading-none">{brl(b.gasto)}</p>
            <p className="text-xs text-fraco mt-1">de {brl(b.meta)} planejados</p>

            <div className="h-2 rounded-full bg-papel mt-4 overflow-hidden">
              <span className="block h-full rounded-full transition-[width]"
                style={{
                  width: `${Math.min(100, b.percentualDaMeta)}%`,
                  backgroundColor: estourou ? "#D64545" : cor,
                }} />
            </div>

            <p className={`text-xs mt-2 ${estourou ? "text-alerta font-medium" : "text-fraco"}`}>
              {estourou
                ? `Passou ${brl(-b.saldo)} do limite`
                : `Ainda cabem ${brl(b.saldo)} · ${pct(b.percentualDaMeta)} usado`}
            </p>
          </article>
        );
      })}
    </div>
  );
}
