"use client";

import { useState, useTransition } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { editarReceita, excluirReceita } from "@/app/(app)/renda/acoes";
import { brl, parseValor } from "@/lib/format";
import type { Receita } from "@/lib/types";
import { useToast } from "@/components/layout/ToastProvider";

export function LinhaReceita({ receita }: { receita: Receita }) {
  const [editando, setEditando] = useState(false);
  const [descricao, setDescricao] = useState(receita.descricao);
  const [valor, setValor] = useState(String(receita.valor).replace(".", ","));
  const [recorrente, setRecorrente] = useState(receita.recorrente);
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();
  const mostrarToast = useToast();

  function cancelar() {
    setEditando(false);
    setDescricao(receita.descricao);
    setValor(String(receita.valor).replace(".", ","));
    setRecorrente(receita.recorrente);
    setErro(null);
  }

  function salvar() {
    setErro(null);
    const valorNum = parseValor(valor);
    if (!descricao.trim() || !(valorNum >= 0)) {
      setErro("Preencha descrição e valor.");
      return;
    }
    iniciar(async () => {
      const r = await editarReceita(receita.id, { descricao, valor: valorNum, recorrente });
      if (r?.erro) { setErro(r.erro); return; }
      setEditando(false);
      mostrarToast("Renda atualizada!");
    });
  }

  function excluir() {
    iniciar(async () => {
      const r = await excluirReceita(receita.id);
      if (r?.erro) { mostrarToast(r.erro, "erro"); return; }
      mostrarToast("Renda excluída.");
    });
  }

  if (editando) {
    return (
      <li className="py-2.5 space-y-2">
        <div className="flex items-center gap-2">
          <input className="campo text-sm flex-1" value={descricao} onChange={(e) => setDescricao(e.target.value)}
            aria-label={`Descrição de ${receita.descricao}`} />
          <input className="campo num text-sm w-28" inputMode="decimal" value={valor}
            onChange={(e) => setValor(e.target.value)} aria-label={`Valor de ${receita.descricao}`} />
        </div>
        <label className="flex items-center gap-2 text-xs text-fraco">
          <input type="checkbox" checked={recorrente} onChange={(e) => setRecorrente(e.target.checked)}
            className="size-4 accent-[#10233A]" />
          Repete todo mês
        </label>
        <div className="flex items-center gap-2">
          <button type="button" className="btn h-8 text-xs" onClick={salvar} disabled={pendente}>
            {pendente ? "Salvando..." : "Salvar"}
          </button>
          <button type="button" className="btn btn-claro h-8 text-xs" onClick={cancelar}>Cancelar</button>
        </div>
        {erro && <p className="text-xs text-alerta">{erro}</p>}
      </li>
    );
  }

  return (
    <li className="flex items-center gap-3 py-2.5">
      <div className="flex-1">
        <p className="text-sm">{receita.descricao}</p>
        <p className="text-xs text-fraco">{receita.recorrente ? "Todo mês" : "Só neste mês"}</p>
      </div>
      <span className="num text-sm">{brl(Number(receita.valor))}</span>
      <button type="button" className="btn btn-fantasma" aria-label={`Editar ${receita.descricao}`}
        onClick={() => setEditando(true)}>
        <Pencil size={15} />
      </button>
      <button type="button" className="btn btn-fantasma" aria-label={`Excluir ${receita.descricao}`}
        onClick={excluir} disabled={pendente}>
        <Trash2 size={15} />
      </button>
    </li>
  );
}
