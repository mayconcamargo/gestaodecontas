"use client";

import { useState, useTransition } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { editarFixa, alternarFixa, excluirFixa } from "@/app/(app)/fixas/acoes";
import { BUCKETS, ROTULO_BUCKET, COR_BUCKET, type Categoria, type DespesaFixa } from "@/lib/types";
import { brl, parseValor } from "@/lib/format";

export function LinhaFixa({ fixa, categorias, bloquearPadrao }: {
  fixa: DespesaFixa; categorias: Categoria[]; bloquearPadrao: boolean;
}) {
  const [editando, setEditando] = useState(false);
  const [descricao, setDescricao] = useState(fixa.descricao);
  const [valor, setValor] = useState(String(fixa.valor).replace(".", ","));
  const [dia, setDia] = useState(String(fixa.dia_vencimento));
  const [categoriaId, setCategoriaId] = useState(fixa.categoria_id);
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();

  function cancelar() {
    setEditando(false);
    setDescricao(fixa.descricao);
    setValor(String(fixa.valor).replace(".", ","));
    setDia(String(fixa.dia_vencimento));
    setCategoriaId(fixa.categoria_id);
    setErro(null);
  }

  function salvar() {
    setErro(null);
    const valorNum = parseValor(valor);
    if (!descricao.trim() || !(valorNum >= 0) || !categoriaId) {
      setErro("Preencha descrição, valor e categoria.");
      return;
    }
    iniciar(async () => {
      const r = await editarFixa(fixa.id, {
        descricao, valor: valorNum, dia_vencimento: Number(dia), categoria_id: categoriaId,
      });
      if (r?.erro) { setErro(r.erro); return; }
      setEditando(false);
    });
  }

  if (editando) {
    return (
      <li className="py-3 space-y-2">
        <div className="grid gap-2 md:grid-cols-[1fr_140px_110px_220px]">
          <input className="campo text-sm" value={descricao} onChange={(e) => setDescricao(e.target.value)}
            aria-label={`Descrição de ${fixa.descricao}`} />
          <input className="campo num text-sm" inputMode="decimal" value={valor}
            onChange={(e) => setValor(e.target.value)} aria-label={`Valor de ${fixa.descricao}`} />
          <input type="number" min={1} max={31} className="campo num text-sm" value={dia}
            onChange={(e) => setDia(e.target.value)} aria-label={`Dia de vencimento de ${fixa.descricao}`} />
          <select className="campo text-sm" value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)}
            aria-label={`Categoria de ${fixa.descricao}`}>
            {BUCKETS.map((b) => (
              <optgroup key={b} label={ROTULO_BUCKET[b]}>
                {categorias.filter((c) => c.bucket === b).map((c) => (
                  <option key={c.id} value={c.id} disabled={bloquearPadrao && c.padrao}>
                    {c.nome}{bloquearPadrao && c.padrao ? " 🔒 Pro" : ""}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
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
    <li className="flex flex-wrap items-center gap-3 py-3">
      <span className="size-2.5 rounded-full shrink-0"
        style={{ backgroundColor: fixa.categorias ? COR_BUCKET[fixa.categorias.bucket] : "#DDE3EC" }} />
      <div className="flex-1 min-w-40">
        <p className={`text-sm ${fixa.ativo ? "" : "line-through text-fraco"}`}>{fixa.descricao}</p>
        <p className="text-xs text-fraco">
          Dia {fixa.dia_vencimento} · {fixa.categorias?.nome}
        </p>
      </div>
      <span className="num text-sm">{brl(Number(fixa.valor))}</span>

      <button type="button" className="btn btn-claro h-9 text-xs" aria-label={`Editar ${fixa.descricao}`}
        onClick={() => setEditando(true)}>
        <Pencil size={14} />
      </button>

      <form action={alternarFixa}>
        <input type="hidden" name="id" value={fixa.id} />
        <input type="hidden" name="ativo" value={String(!fixa.ativo)} />
        <button className="btn btn-claro h-9 text-xs">{fixa.ativo ? "Pausar" : "Reativar"}</button>
      </form>

      <form action={excluirFixa}>
        <input type="hidden" name="id" value={fixa.id} />
        <button className="btn btn-fantasma" aria-label={`Excluir ${fixa.descricao}`}>
          <Trash2 size={15} />
        </button>
      </form>
    </li>
  );
}
