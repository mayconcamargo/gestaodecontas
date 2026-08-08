"use client";

import { useState, useTransition } from "react";
import { criarCategoria } from "@/app/(app)/categorias/acoes";
import { BUCKETS, ROTULO_BUCKET } from "@/lib/types";
import { SeletorCor } from "./SeletorCor";
import { useToast } from "@/components/layout/ToastProvider";

export function FormNovaCategoria() {
  const [nome, setNome] = useState("");
  const [bucket, setBucket] = useState("necessidade");
  const [cor, setCor] = useState("#1F6FEB");
  const [tentouSalvar, setTentouSalvar] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, iniciar] = useTransition();
  const mostrarToast = useToast();

  const semNome = tentouSalvar && !nome.trim();
  const semGrupo = tentouSalvar && !bucket;

  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setTentouSalvar(true);
    setErro(null);
    if (!nome.trim() || !bucket) return;

    const formData = new FormData();
    formData.set("nome", nome);
    formData.set("bucket", bucket);
    formData.set("cor", cor);

    iniciar(async () => {
      const r = await criarCategoria(formData);
      if (r?.erro) { setErro(r.erro); return; }
      setNome("");
      setTentouSalvar(false);
      mostrarToast("Categoria criada!");
    });
  }

  return (
    <form onSubmit={enviar} className="card grid gap-3 md:grid-cols-[1fr_240px_80px_auto] md:items-end">
      <div className="relative">
        <label className="label" htmlFor="nome">Nome *</label>
        <input id="nome" className={`campo ${semNome ? "border-alerta" : ""}`}
          value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Farmácia" />
        {semNome && <p className="absolute left-0 top-full mt-0.5 text-xs text-alerta whitespace-nowrap">Campo obrigatório.</p>}
      </div>
      <div className="relative">
        <label className="label" htmlFor="bucket">Grupo *</label>
        <select id="bucket" className={`campo ${semGrupo ? "border-alerta" : ""}`}
          value={bucket} onChange={(e) => setBucket(e.target.value)}>
          {BUCKETS.map((b) => <option key={b} value={b}>{ROTULO_BUCKET[b]}</option>)}
        </select>
        {semGrupo && <p className="absolute left-0 top-full mt-0.5 text-xs text-alerta whitespace-nowrap">Campo obrigatório.</p>}
      </div>
      <div>
        <label className="label" htmlFor="cor">Cor</label>
        <SeletorCor id="cor" value={cor} onChange={setCor} />
      </div>
      <button className="btn" disabled={salvando}>
        {salvando ? "Adicionando..." : "Adicionar categoria"}
      </button>

      {erro && <p className="md:col-span-4 text-sm text-alerta">{erro}</p>}
    </form>
  );
}
