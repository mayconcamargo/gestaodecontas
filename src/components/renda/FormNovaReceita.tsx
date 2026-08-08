"use client";

import { useState, useTransition } from "react";
import { criarReceita } from "@/app/(app)/renda/acoes";
import { useToast } from "@/components/layout/ToastProvider";

export function FormNovaReceita({ mes }: { mes: string }) {
  const [descricao, setDescricao] = useState("");
  const [valor, setValor] = useState("");
  const [recorrente, setRecorrente] = useState(true);
  const [tentouSalvar, setTentouSalvar] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, iniciar] = useTransition();
  const mostrarToast = useToast();

  const semDescricao = tentouSalvar && !descricao.trim();
  const semValor = tentouSalvar && !valor.trim();

  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setTentouSalvar(true);
    setErro(null);
    if (!descricao.trim() || !valor.trim()) return;

    const formData = new FormData();
    formData.set("mes", mes);
    formData.set("descricao", descricao);
    formData.set("valor", valor);
    if (recorrente) formData.set("recorrente", "on");

    iniciar(async () => {
      const r = await criarReceita(formData);
      if (r?.erro) { setErro(r.erro); return; }
      setDescricao("");
      setValor("");
      setTentouSalvar(false);
      mostrarToast("Renda cadastrada!");
    });
  }

  return (
    <form onSubmit={enviar} className="card grid gap-3 md:grid-cols-[1fr_150px_auto_auto] md:items-end">
      <div className="relative">
        <label className="label" htmlFor="descricao">De onde vem *</label>
        <input id="descricao" className={`campo ${semDescricao ? "border-alerta" : ""}`}
          value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="Ex.: Salário" />
        {semDescricao && <p className="absolute left-0 top-full mt-0.5 text-xs text-alerta whitespace-nowrap">Campo obrigatório.</p>}
      </div>
      <div className="relative">
        <label className="label" htmlFor="valor">Valor *</label>
        <input id="valor" inputMode="decimal" className={`campo num ${semValor ? "border-alerta" : ""}`}
          value={valor} onChange={(e) => setValor(e.target.value)} placeholder="0,00" />
        {semValor && <p className="absolute left-0 top-full mt-0.5 text-xs text-alerta whitespace-nowrap">Campo obrigatório.</p>}
      </div>
      <label className="flex items-center gap-2 text-sm h-11">
        <input type="checkbox" checked={recorrente} onChange={(e) => setRecorrente(e.target.checked)}
          className="size-4 accent-[#10233A]" />
        Repete todo mês
      </label>
      <button className="btn" disabled={salvando}>
        {salvando ? "Adicionando..." : "Adicionar renda"}
      </button>
      {erro && <p className="md:col-span-4 text-sm text-alerta">{erro}</p>}
    </form>
  );
}
