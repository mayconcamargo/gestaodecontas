"use client";

import { useState, useTransition } from "react";
import { Pencil, Trash2, Lock } from "lucide-react";
import { editarCategoria, excluirCategoria } from "@/app/(app)/categorias/acoes";
import { BUCKETS, ROTULO_BUCKET, type Bucket, type Categoria } from "@/lib/types";

export function LinhaCategoria({ categoria, bloqueada }: { categoria: Categoria; bloqueada: boolean }) {
  const [editando, setEditando] = useState(false);
  const [nome, setNome] = useState(categoria.nome);
  const [bucket, setBucket] = useState(categoria.bucket);
  const [cor, setCor] = useState(categoria.cor);
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();

  function cancelar() {
    setEditando(false);
    setNome(categoria.nome);
    setBucket(categoria.bucket);
    setCor(categoria.cor);
    setErro(null);
  }

  function salvar() {
    setErro(null);
    if (!nome.trim()) { setErro("Campo obrigatório."); return; }
    iniciar(async () => {
      const r = await editarCategoria(categoria.id, { nome, bucket, cor });
      if (r?.erro) { setErro(r.erro); return; }
      setEditando(false);
    });
  }

  function excluir() {
    setErro(null);
    iniciar(async () => {
      const r = await excluirCategoria(categoria.id);
      if (r?.erro) setErro(r.erro);
    });
  }

  if (editando) {
    return (
      <li className="py-2.5 border-b border-linha/60 last:border-0 space-y-2">
        <div className="flex items-center gap-2">
          <input type="color" className="campo p-1 w-9 h-9 shrink-0 cursor-pointer"
            value={cor} onChange={(e) => setCor(e.target.value)} />
          <input className="campo text-sm flex-1" value={nome} onChange={(e) => setNome(e.target.value)}
            aria-label={`Nome de ${categoria.nome}`} />
        </div>
        <select className="campo text-sm" value={bucket} onChange={(e) => setBucket(e.target.value as Bucket)}
          aria-label={`Grupo de ${categoria.nome}`}>
          {BUCKETS.map((b) => <option key={b} value={b}>{ROTULO_BUCKET[b]}</option>)}
        </select>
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
    <li className="flex items-center justify-between gap-2 py-1 border-b border-linha/60 last:border-0">
      <span className="flex items-center gap-2 text-sm">
        <span className="size-2 rounded-full shrink-0" style={{ backgroundColor: categoria.cor }} />
        {categoria.nome}
        {bloqueada && (
          <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded border border-linha text-fraco">
            <Lock size={10} /> Pro
          </span>
        )}
      </span>
      <span className="flex items-center gap-1 relative">
        <button type="button" className="btn btn-fantasma" aria-label={`Editar ${categoria.nome}`} onClick={() => setEditando(true)}>
          <Pencil size={14} />
        </button>
        <button type="button" className="btn btn-fantasma" aria-label={`Excluir ${categoria.nome}`} onClick={excluir} disabled={pendente}>
          <Trash2 size={14} />
        </button>
        {erro && (
          <span className="absolute right-0 top-full mt-1 z-10 w-52 text-xs text-alerta bg-white border border-linha rounded-lg p-2 shadow-sm">
            {erro}
          </span>
        )}
      </span>
    </li>
  );
}
