"use client";

import { useMemo, useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { encerrarEmprestimo, excluirEmprestimo } from "@/app/(app)/emprestimos/acoes";
import { brl, dataBR } from "@/lib/format";
import { ROTULO_TIPO_EMPRESTIMO, type Emprestimo, type ParcelaEmprestimo } from "@/lib/types";
import { useToast } from "@/components/layout/ToastProvider";
import { Select } from "@/components/ui/Select";

type Filtro = "ativos" | "encerrados" | "todos";

export function ListaEmprestimos({ emprestimos, parcelas }: { emprestimos: Emprestimo[]; parcelas: ParcelaEmprestimo[] }) {
  const [filtro, setFiltro] = useState<Filtro>("ativos");
  const [pendente, iniciar] = useTransition();
  const mostrarToast = useToast();

  function alternar(emp: Emprestimo) {
    iniciar(async () => {
      const r = await encerrarEmprestimo(emp.id, !emp.ativo);
      if (r?.erro) { mostrarToast(r.erro, "erro"); return; }
      mostrarToast(emp.ativo ? "Empréstimo encerrado." : "Empréstimo reativado!");
    });
  }

  function excluir(emp: Emprestimo) {
    iniciar(async () => {
      const r = await excluirEmprestimo(emp.id);
      if (r?.erro) { mostrarToast(r.erro, "erro"); return; }
      mostrarToast("Empréstimo excluído.");
    });
  }

  const lista = useMemo(() => {
    const filtrados = emprestimos.filter((e) => {
      if (filtro === "ativos") return e.ativo;
      if (filtro === "encerrados") return !e.ativo;
      return true;
    });
    return [...filtrados].sort((a, b) => a.nome.localeCompare(b.nome));
  }, [emprestimos, filtro]);

  return (
    <section className="card">
      <div className="flex items-center justify-between gap-4 mb-4">
        <h2 className="text-base">Empréstimos</h2>
        <div className="w-36">
          <Select value={filtro} onChange={(v) => setFiltro(v as Filtro)} ariaLabel="Filtrar empréstimos"
            opcoes={[
              { value: "ativos", label: "Ativos" },
              { value: "encerrados", label: "Encerrados" },
              { value: "todos", label: "Todos" },
            ]} />
        </div>
      </div>

      {lista.length === 0 ? (
        <p className="text-fraco text-sm py-6 text-center">Nenhum empréstimo {filtro === "ativos" ? "ativo" : filtro === "encerrados" ? "encerrado" : ""} encontrado.</p>
      ) : (
        <ul className="divide-y divide-linha">
          {lista.map((emp) => {
            const parcelasDoEmprestimo = parcelas.filter((p) => p.emprestimo_id === emp.id);
            const pagas = parcelasDoEmprestimo.filter((p) => p.pago).length;
            return (
              <li key={emp.id} className="py-3 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium">
                    {emp.nome} <span className="text-xs text-fraco font-normal">· {ROTULO_TIPO_EMPRESTIMO[emp.tipo].rotulo}</span>
                  </p>
                  <p className="text-xs text-fraco mt-0.5">
                    {brl(emp.valor)} · {emp.prazo_meses}x de {brl(emp.valor_prestacao)} · desde {dataBR(emp.data_inicio)}
                  </p>
                  <p className="text-xs text-fraco">{pagas}/{parcelasDoEmprestimo.length} parcelas pagas</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`text-xs px-2 py-1 rounded-lg border ${
                    emp.ativo ? "border-prioridade/40 text-prioridade" : "border-linha text-fraco"}`}>
                    {emp.ativo ? "Ativo" : "Encerrado"}
                  </span>
                  <button type="button" className="btn btn-claro h-8 text-xs" onClick={() => alternar(emp)} disabled={pendente}>
                    {emp.ativo ? "Encerrar" : "Reativar"}
                  </button>
                  <button type="button" className="btn btn-fantasma" aria-label={`Excluir ${emp.nome}`}
                    onClick={() => excluir(emp)} disabled={pendente}>
                    <Trash2 size={15} />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
