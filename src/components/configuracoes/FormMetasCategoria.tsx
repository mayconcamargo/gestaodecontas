"use client";

import { useMemo, useState, useTransition } from "react";
import { salvarMetasCategoria } from "@/app/(app)/configuracoes/acoes";
import { BUCKETS, ROTULO_BUCKET, type Categoria, type MetaCategoria } from "@/lib/types";
import { brl, parseValor } from "@/lib/format";
import { useToast } from "@/components/layout/ToastProvider";

export function FormMetasCategoria({ categorias, metas, renda, disabled = false }: {
  categorias: Categoria[]; metas: MetaCategoria[]; renda: number; disabled?: boolean;
}) {
  const valoresIniciais = useMemo(() => {
    const mapa = new Map(metas.map((m) => [m.categoria_id, String(m.valor_planejado).replace(".", ",")]));
    return Object.fromEntries(categorias.map((c) => [c.id, mapa.get(c.id) ?? ""]));
  }, [categorias, metas]);

  const [valores, setValores] = useState<Record<string, string>>(valoresIniciais);
  const [msg, setMsg] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [salvando, iniciar] = useTransition();
  const mostrarToast = useToast();

  const totalPlanejado = Object.values(valores).reduce((s, v) => s + (parseValor(v) || 0), 0);
  const restante = renda - totalPlanejado;

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    iniciar(async () => {
      const itens = categorias.map((c) => ({ categoria_id: c.id, valor_planejado: parseValor(valores[c.id] ?? "") || 0 }));
      const r = await salvarMetasCategoria(itens);
      if (r?.erro) { setMsg({ tipo: "erro", texto: r.erro }); return; }
      mostrarToast("Alocação atualizada!");
    });
  }

  return (
    <form onSubmit={enviar} className={`card space-y-4 transition-opacity ${disabled ? "opacity-50" : ""}`}>
      {disabled && <p className="text-xs text-fraco">Ative o Orçamento Base Zero acima para editar.</p>}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
        <div className="rounded-xl border border-linha p-3 min-w-0">
          <p className="rotulo mb-1">Renda do mês</p>
          <p className="num text-lg break-words">{brl(renda)}</p>
        </div>
        <div className="rounded-xl border border-linha p-3 min-w-0">
          <p className="rotulo mb-1">Planejado</p>
          <p className="num text-lg break-words">{brl(totalPlanejado)}</p>
        </div>
        <div className={`rounded-xl border p-3 min-w-0 ${restante === 0 ? "border-prioridade/40" : "border-alerta/40"}`}>
          <p className="rotulo mb-1">Restante</p>
          <p className={`num text-lg break-words ${restante === 0 ? "text-prioridade" : "text-alerta"}`}>{brl(restante)}</p>
        </div>
      </div>

      <div className="space-y-4">
        {BUCKETS.map((b) => {
          const doGrupo = categorias.filter((c) => c.bucket === b);
          if (!doGrupo.length) return null;
          return (
            <div key={b}>
              <p className="rotulo mb-2">{ROTULO_BUCKET[b]}</p>
              <div className="space-y-2">
                {doGrupo.map((c) => (
                  <div key={c.id} className="flex items-center gap-3">
                    <span className="flex items-center gap-1.5 text-sm flex-1 min-w-0">
                      <span className="size-2 rounded-full shrink-0" style={{ backgroundColor: c.cor }} />
                      <span className="truncate">{c.nome}</span>
                    </span>
                    <input type="text" inputMode="decimal" className="campo num w-32 text-right"
                      placeholder="0,00" value={valores[c.id] ?? ""}
                      onChange={(e) => setValores((v) => ({ ...v, [c.id]: e.target.value }))}
                      aria-label={`Valor planejado para ${c.nome}`} disabled={disabled} />
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex items-center gap-3">
        <button className="btn" disabled={disabled || salvando} aria-label="Salvar alocação do orçamento base zero">
          {salvando ? "Salvando..." : "Salvar"}
        </button>
        {msg && (
          <span className={`text-sm ${msg.tipo === "ok" ? "text-prioridade" : "text-alerta"}`}>{msg.texto}</span>
        )}
      </div>
    </form>
  );
}
