"use client";

import { useState, useTransition } from "react";
import { Pencil, Trash2, Plus } from "lucide-react";
import { editarConta, excluirConta } from "@/app/(app)/patrimonio/acoes";
import { SeletorCor } from "@/components/categorias/SeletorCor";
import { FormNovaSubconta } from "./FormNovaSubconta";
import { LinhaSubconta } from "./LinhaSubconta";
import { brl } from "@/lib/format";
import type { ContaExterna, SubcontaExterna } from "@/lib/types";
import { useToast } from "@/components/layout/ToastProvider";

export function CartaoConta({ conta, subcontas, contaRendaId }: {
  conta: ContaExterna; subcontas: SubcontaExterna[]; contaRendaId: string | null;
}) {
  const [editando, setEditando] = useState(false);
  const [nome, setNome] = useState(conta.nome);
  const [cor, setCor] = useState(conta.cor);
  const [novaSubconta, setNovaSubconta] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();
  const mostrarToast = useToast();

  const total = subcontas.reduce((soma, s) => soma + Number(s.saldo), 0);

  function cancelar() {
    setEditando(false);
    setNome(conta.nome);
    setCor(conta.cor);
    setErro(null);
  }

  function salvar() {
    setErro(null);
    if (!nome.trim()) { setErro("Campo obrigatório."); return; }
    iniciar(async () => {
      const r = await editarConta(conta.id, { nome, cor });
      if (r?.erro) { setErro(r.erro); return; }
      setEditando(false);
      mostrarToast("Conta atualizada!");
    });
  }

  function excluir() {
    setErro(null);
    iniciar(async () => {
      const r = await excluirConta(conta.id);
      if (r?.erro) { setErro(r.erro); return; }
      mostrarToast("Conta excluída.");
    });
  }

  return (
    <section className="card">
      {editando ? (
        <div className="flex items-center gap-2 mb-4">
          <SeletorCor compacto value={cor} onChange={setCor} />
          <input className="campo text-sm flex-1" value={nome} onChange={(e) => setNome(e.target.value)}
            aria-label={`Nome de ${conta.nome}`} />
          <button type="button" className="btn h-9 text-xs" onClick={salvar} disabled={pendente}>
            {pendente ? "Salvando..." : "Salvar"}
          </button>
          <button type="button" className="btn btn-claro h-9 text-xs" onClick={cancelar}>Cancelar</button>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3 mb-4">
          <span className="flex items-center gap-2.5 min-w-0">
            <span className="size-3 rounded-full shrink-0" style={{ backgroundColor: conta.cor }} />
            <h2 className="text-base truncate">{conta.nome}</h2>
          </span>
          <span className="flex items-center gap-3 shrink-0">
            <span className="num text-base">{brl(total)}</span>
            <button type="button" className="btn btn-fantasma" aria-label={`Editar ${conta.nome}`} onClick={() => setEditando(true)}>
              <Pencil size={14} />
            </button>
            <button type="button" className="btn btn-fantasma" aria-label={`Excluir ${conta.nome}`} onClick={excluir} disabled={pendente}>
              <Trash2 size={14} />
            </button>
          </span>
        </div>
      )}
      {erro && <p className="text-xs text-alerta mb-2">{erro}</p>}

      {subcontas.length > 0 && (
        <ul className="mb-2">
          {subcontas.map((s) => (
            <LinhaSubconta key={s.id} subconta={s} ehContaRenda={s.id === contaRendaId} />
          ))}
        </ul>
      )}

      {novaSubconta ? (
        <FormNovaSubconta contaId={conta.id} onFechar={() => setNovaSubconta(false)} />
      ) : (
        <button type="button" className="btn btn-claro h-9 text-xs mt-1" onClick={() => setNovaSubconta(true)}>
          <Plus size={14} /> Nova subconta
        </button>
      )}
    </section>
  );
}
