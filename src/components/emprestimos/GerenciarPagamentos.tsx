"use client";

import { useState, useTransition } from "react";
import { alternarPagoParcela } from "@/app/(app)/emprestimos/acoes";
import { brl, dataBR } from "@/lib/format";
import type { Emprestimo, ParcelaEmprestimo } from "@/lib/types";
import { useToast } from "@/components/layout/ToastProvider";

export function GerenciarPagamentos({ emprestimos, parcelas }: { emprestimos: Emprestimo[]; parcelas: ParcelaEmprestimo[] }) {
  const [emprestimoId, setEmprestimoId] = useState<string>("");
  const [pendente, iniciar] = useTransition();
  const mostrarToast = useToast();

  function alternar(p: ParcelaEmprestimo) {
    iniciar(async () => {
      const r = await alternarPagoParcela(p.id, !p.pago);
      if (r?.erro) { mostrarToast(r.erro, "erro"); return; }
      mostrarToast(p.pago ? "Parcela marcada como a pagar." : "Parcela marcada como paga!");
    });
  }

  const parcelasDoEmprestimo = parcelas
    .filter((p) => p.emprestimo_id === emprestimoId)
    .sort((a, b) => a.numero - b.numero);

  return (
    <section className="card">
      <div className="mb-4">
        <h2 className="text-base">Gerenciar Pagamentos</h2>
        <p className="text-sm text-fraco mt-1">Selecione um empréstimo para gerenciar seus pagamentos</p>
      </div>

      <select className="campo mb-4" value={emprestimoId} onChange={(e) => setEmprestimoId(e.target.value)}
        aria-label="Selecionar empréstimo">
        <option value="">Selecione um empréstimo...</option>
        {emprestimos.map((emp) => <option key={emp.id} value={emp.id}>{emp.nome}</option>)}
      </select>

      {!emprestimoId ? (
        <p className="text-fraco text-sm py-6 text-center">Nenhum empréstimo selecionado.</p>
      ) : parcelasDoEmprestimo.length === 0 ? (
        <p className="text-fraco text-sm py-6 text-center">Nenhuma parcela encontrada.</p>
      ) : (
        <ul className="divide-y divide-linha">
          {parcelasDoEmprestimo.map((p) => (
            <li key={p.id} className="py-2.5 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm">Parcela {p.numero}</p>
                <p className="text-xs text-fraco">
                  Vence {dataBR(p.data_vencimento)} · <span className="num">{brl(p.valor_parcela)}</span>
                </p>
              </div>
              <button type="button" onClick={() => alternar(p)} disabled={pendente}
                className={`text-xs px-2 py-1 rounded-lg border ${
                  p.pago ? "border-prioridade/40 text-prioridade" : "border-linha text-fraco"}`}>
                {p.pago ? "Pago" : "A pagar"}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
