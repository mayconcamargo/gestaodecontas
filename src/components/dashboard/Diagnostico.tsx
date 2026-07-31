import type { Alerta } from "@/lib/calculos";

const ESTILO: Record<Alerta["nivel"], { borda: string; texto: string; selo: string }> = {
  critico: { borda: "border-alerta/40", texto: "text-alerta", selo: "Corrigir" },
  atencao: { borda: "border-desejo/50", texto: "text-desejo", selo: "Atenção" },
  bom: { borda: "border-prioridade/50", texto: "text-prioridade", selo: "Tudo certo" },
};

export function Diagnostico({ alertas }: { alertas: Alerta[] }) {
  return (
    <section>
      <h2 className="text-xl mb-3">Diagnóstico</h2>
      <div className="grid md:grid-cols-2 gap-4">
        {alertas.map((a, i) => {
          const e = ESTILO[a.nivel];
          return (
            <article key={i} className={`card border-l-4 ${e.borda}`}>
              <p className={`rotulo ${e.texto}`}>{e.selo}</p>
              <h3 className="text-base mt-1.5">{a.titulo}</h3>
              <p className="text-sm text-fraco mt-2">{a.texto}</p>
              <ul className="mt-3 space-y-1.5">
                {a.acoes.map((acao) => (
                  <li key={acao} className="text-sm flex gap-2">
                    <span aria-hidden className="text-fraco">→</span>{acao}
                  </li>
                ))}
              </ul>
            </article>
          );
        })}
      </div>
    </section>
  );
}
