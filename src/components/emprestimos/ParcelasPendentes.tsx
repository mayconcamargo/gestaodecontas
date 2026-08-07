"use client";

import { useMemo } from "react";
import { CalendarClock } from "lucide-react";
import { brl, dataBR } from "@/lib/format";
import type { Emprestimo, ParcelaEmprestimo } from "@/lib/types";

export function ParcelasPendentes({ parcelas }: { parcelas: ParcelaEmprestimo[]; emprestimos: Emprestimo[] }) {
  const pendentes = useMemo(
    () => parcelas.filter((p) => !p.pago).sort((a, b) => a.data_vencimento.localeCompare(b.data_vencimento)),
    [parcelas]
  );

  const totais = useMemo(() => ({
    parcela: pendentes.reduce((s, p) => s + Number(p.valor_parcela), 0),
    juros: pendentes.reduce((s, p) => s + Number(p.valor_juros), 0),
    principal: pendentes.reduce((s, p) => s + Number(p.valor_principal), 0),
  }), [pendentes]);

  return (
    <div className="space-y-4">
      <div className="grid sm:grid-cols-3 gap-3">
        <div className="card">
          <p className="rotulo mb-1">Total a Receber</p>
          <p className="num text-xl">{brl(totais.parcela)}</p>
        </div>
        <div className="card">
          <p className="rotulo mb-1">Juros a Receber</p>
          <p className="num text-xl text-alerta">{brl(totais.juros)}</p>
        </div>
        <div className="card">
          <p className="rotulo mb-1">Principal a Receber</p>
          <p className="num text-xl text-prioridade">{brl(totais.principal)}</p>
        </div>
      </div>

      <section className="card">
        <div className="flex items-center gap-2 mb-4">
          <CalendarClock size={17} className="text-fraco" />
          <h2 className="text-base">Parcelas Pendentes ({pendentes.length})</h2>
        </div>

        {pendentes.length === 0 ? (
          <p className="text-fraco text-sm py-6 text-center">Nenhuma parcela pendente encontrada.</p>
        ) : (
          <ul className="divide-y divide-linha">
            {pendentes.map((p) => (
              <li key={p.id} className="py-2.5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm">{p.emprestimos?.nome ?? "—"} · Parcela {p.numero}</p>
                  <p className="text-xs text-fraco">Vence {dataBR(p.data_vencimento)}</p>
                </div>
                <span className="num text-sm">{brl(p.valor_parcela)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
