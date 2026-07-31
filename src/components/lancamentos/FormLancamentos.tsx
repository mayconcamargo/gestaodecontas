"use client";

import { useState, useTransition } from "react";
import { Plus, Trash2 } from "lucide-react";
import { salvarLancamentos } from "@/app/(app)/lancamentos/acoes";
import { BUCKETS, ROTULO_BUCKET, type Categoria } from "@/lib/types";
import { brl, parseValor } from "@/lib/format";

type Linha = { data: string; descricao: string; valor: string; categoria_id: string };

const linhaVazia = (base?: Linha): Linha => ({
  data: base?.data ?? new Date().toISOString().slice(0, 10),
  descricao: "",
  valor: "",
  categoria_id: base?.categoria_id ?? "",
});

export function FormLancamentos({ categorias }: { categorias: Categoria[] }) {
  const [linhas, setLinhas] = useState<Linha[]>([linhaVazia()]);
  const [msg, setMsg] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [salvando, iniciar] = useTransition();

  const atualizar = (i: number, campo: keyof Linha, valor: string) =>
    setLinhas((ls) => ls.map((l, idx) => (idx === i ? { ...l, [campo]: valor } : l)));

  const total = linhas.reduce((s, l) => s + (parseValor(l.valor) || 0), 0);

  function enviar() {
    setMsg(null);
    iniciar(async () => {
      const r = await salvarLancamentos(
        linhas.map((l) => ({
          data: l.data,
          descricao: l.descricao,
          valor: parseValor(l.valor),
          categoria_id: l.categoria_id,
        }))
      );
      if (r.erro) return setMsg({ tipo: "erro", texto: r.erro });
      setLinhas([linhaVazia(linhas[linhas.length - 1])]);
      setMsg({ tipo: "ok", texto: `${r.ok} lançamento(s) salvos.` });
    });
  }

  return (
    <section className="card">
      <div className="flex items-baseline justify-between mb-4">
        <div>
          <p className="rotulo">Novo</p>
          <h2 className="text-xl">Lançar gastos</h2>
        </div>
        <p className="text-sm text-fraco">Total desta remessa <span className="num text-tinta">{brl(total)}</span></p>
      </div>

      <div className="space-y-2">
        {linhas.map((l, i) => (
          <div key={i} className="grid gap-2 md:grid-cols-[130px_1fr_130px_200px_40px]">
            <input type="date" className="campo" value={l.data} aria-label="Data"
              onChange={(e) => atualizar(i, "data", e.target.value)} />

            <input className="campo" placeholder="Descrição" value={l.descricao} aria-label="Descrição"
              onChange={(e) => atualizar(i, "descricao", e.target.value)} />

            <input className="campo num" inputMode="decimal" placeholder="0,00" value={l.valor} aria-label="Valor"
              onChange={(e) => atualizar(i, "valor", e.target.value)} />

            <select className="campo" value={l.categoria_id} aria-label="Categoria"
              onChange={(e) => atualizar(i, "categoria_id", e.target.value)}>
              <option value="">Categoria...</option>
              {BUCKETS.map((b) => (
                <optgroup key={b} label={ROTULO_BUCKET[b]}>
                  {categorias.filter((c) => c.bucket === b).map((c) => (
                    <option key={c.id} value={c.id}>{c.nome}</option>
                  ))}
                </optgroup>
              ))}
            </select>

            <button type="button" aria-label="Remover linha"
              className="btn btn-claro w-10 px-0 text-fraco hover:text-alerta"
              onClick={() => setLinhas((ls) => (ls.length === 1 ? [linhaVazia()] : ls.filter((_, idx) => idx !== i)))}>
              <Trash2 size={16} />
            </button>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2 items-center mt-4">
        <button type="button" className="btn btn-claro"
          onClick={() => setLinhas((ls) => [...ls, linhaVazia(ls[ls.length - 1])])}>
          <Plus size={16} /> Adicionar linha
        </button>

        <button type="button" className="btn" onClick={enviar} disabled={salvando}>
          {salvando ? "Salvando..." : `Salvar ${linhas.length} lançamento${linhas.length > 1 ? "s" : ""}`}
        </button>

        {msg && (
          <span className={`text-sm ${msg.tipo === "ok" ? "text-prioridade" : "text-alerta"}`}>{msg.texto}</span>
        )}
      </div>
    </section>
  );
}
