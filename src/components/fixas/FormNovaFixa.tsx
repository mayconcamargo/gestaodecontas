"use client";

import { useState, useTransition } from "react";
import { criarFixa } from "@/app/(app)/fixas/acoes";
import { BUCKETS, ROTULO_BUCKET, type Categoria, type SubcontaExterna } from "@/lib/types";
import { SeletorSubconta } from "@/components/patrimonio/SeletorSubconta";
import { useToast } from "@/components/layout/ToastProvider";

export function FormNovaFixa({ categorias, subcontas, bloquearPadrao }: {
  categorias: Categoria[]; subcontas: SubcontaExterna[]; bloquearPadrao: boolean;
}) {
  const [descricao, setDescricao] = useState("");
  const [valor, setValor] = useState("");
  const [dia, setDia] = useState("10");
  const [categoriaId, setCategoriaId] = useState("");
  const [subcontaId, setSubcontaId] = useState("");
  const [tentouSalvar, setTentouSalvar] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, iniciar] = useTransition();
  const mostrarToast = useToast();

  const semDescricao = tentouSalvar && !descricao.trim();
  const semValor = tentouSalvar && !valor.trim();
  const semCategoria = tentouSalvar && !categoriaId;

  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setTentouSalvar(true);
    setErro(null);
    if (!descricao.trim() || !valor.trim() || !categoriaId) return;

    const formData = new FormData();
    formData.set("descricao", descricao);
    formData.set("valor", valor);
    formData.set("dia_vencimento", dia);
    formData.set("categoria_id", categoriaId);
    if (subcontaId) formData.set("subconta_saida_id", subcontaId);

    iniciar(async () => {
      const r = await criarFixa(formData);
      if (r?.erro) { setErro(r.erro); return; }
      setDescricao("");
      setValor("");
      setTentouSalvar(false);
      mostrarToast("Conta fixa cadastrada!");
    });
  }

  return (
    <form onSubmit={enviar} className="card grid gap-3 lg:grid-cols-[1fr_140px_110px_200px_180px_auto] lg:items-end">
      <div className="relative">
        <label className="label" htmlFor="descricao">Descrição *</label>
        <input id="descricao" className={`campo ${semDescricao ? "border-alerta" : ""}`}
          value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="Ex.: Aluguel" />
        {semDescricao && <p className="absolute left-0 top-full mt-0.5 text-xs text-alerta whitespace-nowrap">Campo obrigatório.</p>}
      </div>
      <div className="relative">
        <label className="label" htmlFor="valor">Valor *</label>
        <input id="valor" inputMode="decimal" className={`campo num ${semValor ? "border-alerta" : ""}`}
          value={valor} onChange={(e) => setValor(e.target.value)} placeholder="0,00" />
        {semValor && <p className="absolute left-0 top-full mt-0.5 text-xs text-alerta whitespace-nowrap">Campo obrigatório.</p>}
      </div>
      <div>
        <label className="label" htmlFor="dia">Vence dia</label>
        <input id="dia" type="number" min={1} max={31} className="campo num"
          value={dia} onChange={(e) => setDia(e.target.value)} />
      </div>
      <div className="relative">
        <label className="label" htmlFor="categoria">Categoria *</label>
        <select id="categoria" className={`campo ${semCategoria ? "border-alerta" : ""}`}
          value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)}>
          <option value="">Selecione...</option>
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
        {semCategoria && <p className="absolute left-0 top-full mt-0.5 text-xs text-alerta whitespace-nowrap">Campo obrigatório.</p>}
      </div>
      <div>
        <label className="label" htmlFor="subconta-fixa">Débito</label>
        <SeletorSubconta id="subconta-fixa" subcontas={subcontas} value={subcontaId} onChange={setSubcontaId} />
      </div>
      <button className="btn" disabled={categorias.length === 0 || salvando}>
        {salvando ? "Adicionando..." : "Adicionar conta fixa"}
      </button>
      {erro && <p className="lg:col-span-6 text-sm text-alerta">{erro}</p>}
    </form>
  );
}
