"use client";

import { useState, useTransition } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { editarLancamento, excluirLancamento, alternarPago } from "@/app/(app)/lancamentos/acoes";
import { BUCKETS, ROTULO_BUCKET, COR_BUCKET, type Categoria, type Lancamento } from "@/lib/types";
import { brl, dataBR, parseValor } from "@/lib/format";
import { useToast } from "@/components/layout/ToastProvider";

export function LinhaLancamento({ item, categorias, bloquearPadrao }: {
  item: Lancamento; categorias: Categoria[]; bloquearPadrao: boolean;
}) {
  const [editando, setEditando] = useState(false);
  const [data, setData] = useState(item.data);
  const [descricao, setDescricao] = useState(item.descricao);
  const [valor, setValor] = useState(String(item.valor).replace(".", ","));
  const [categoriaId, setCategoriaId] = useState(item.categoria_id);
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();
  const mostrarToast = useToast();

  function cancelar() {
    setEditando(false);
    setData(item.data);
    setDescricao(item.descricao);
    setValor(String(item.valor).replace(".", ","));
    setCategoriaId(item.categoria_id);
    setErro(null);
  }

  function salvar() {
    setErro(null);
    const valorNum = parseValor(valor);
    if (!descricao.trim() || !(valorNum > 0) || !categoriaId || !data) {
      setErro("Preencha descrição, valor e categoria.");
      return;
    }
    iniciar(async () => {
      const r = await editarLancamento(item.id, { data, descricao, valor: valorNum, categoria_id: categoriaId });
      if (r?.erro) { setErro(r.erro); return; }
      setEditando(false);
      mostrarToast("Lançamento atualizado!");
    });
  }

  function alternar() {
    iniciar(async () => {
      const r = await alternarPago(item.id, !item.pago);
      if (r?.erro) { mostrarToast(r.erro, "erro"); return; }
      mostrarToast(item.pago ? "Marcado como a pagar." : "Marcado como pago!");
    });
  }

  function excluir() {
    iniciar(async () => {
      const r = await excluirLancamento(item.id);
      if (r?.erro) { mostrarToast(r.erro, "erro"); return; }
      mostrarToast("Lançamento excluído.");
    });
  }

  if (editando) {
    return (
      <tr className="border-b border-linha/70 last:border-0">
        <td colSpan={6} className="py-3">
          <div className="grid gap-2 md:grid-cols-[130px_1fr_130px_200px]">
            <input type="date" className="campo" value={data} onChange={(e) => setData(e.target.value)} aria-label="Data" />
            <input className="campo" value={descricao} onChange={(e) => setDescricao(e.target.value)} aria-label="Descrição" />
            <input className="campo num" inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} aria-label="Valor" />
            <select className="campo" value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)} aria-label="Categoria">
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
          <div className="flex items-center gap-2 mt-2">
            <button type="button" className="btn h-8 text-xs" onClick={salvar} disabled={pendente}>
              {pendente ? "Salvando..." : "Salvar"}
            </button>
            <button type="button" className="btn btn-claro h-8 text-xs" onClick={cancelar}>Cancelar</button>
          </div>
          {erro && <p className="text-xs text-alerta mt-1">{erro}</p>}
        </td>
      </tr>
    );
  }

  return (
    <tr className="border-b border-linha/70 last:border-0">
      <td className="py-2.5 pr-3 num text-fraco whitespace-nowrap">{dataBR(item.data)}</td>
      <td className="py-2.5 pr-3">{item.descricao}</td>
      <td className="py-2.5 pr-3">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full shrink-0"
            style={{ backgroundColor: item.categorias ? COR_BUCKET[item.categorias.bucket] : "#DDE3EC" }} />
          {item.categorias?.nome ?? "—"}
        </span>
      </td>
      <td className="py-2.5 pr-3">
        <button type="button" onClick={alternar} disabled={pendente} className={`text-xs px-2 py-1 rounded-lg border ${
          item.pago ? "border-prioridade/40 text-prioridade" : "border-linha text-fraco"}`}>
          {item.pago ? "Pago" : "A pagar"}
        </button>
      </td>
      <td className="py-2.5 num text-right whitespace-nowrap">{brl(Number(item.valor))}</td>
      <td className="pl-2">
        <div className="flex items-center gap-1">
          <button type="button" className="btn btn-fantasma" aria-label={`Editar ${item.descricao}`} onClick={() => setEditando(true)}>
            <Pencil size={15} />
          </button>
          <button type="button" className="btn btn-fantasma" aria-label={`Excluir ${item.descricao}`}
            onClick={excluir} disabled={pendente}>
            <Trash2 size={15} />
          </button>
        </div>
      </td>
    </tr>
  );
}
