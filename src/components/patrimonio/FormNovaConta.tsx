"use client";

import { useState, useTransition } from "react";
import { criarConta } from "@/app/(app)/patrimonio/acoes";
import { SeletorCor } from "@/components/categorias/SeletorCor";
import { useToast } from "@/components/layout/ToastProvider";

export function FormNovaConta() {
  const [nome, setNome] = useState("");
  const [cor, setCor] = useState("#1F6FEB");
  const [tentouSalvar, setTentouSalvar] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, iniciar] = useTransition();
  const mostrarToast = useToast();

  const semNome = tentouSalvar && !nome.trim();

  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setTentouSalvar(true);
    setErro(null);
    if (!nome.trim()) return;

    const formData = new FormData();
    formData.set("nome", nome);
    formData.set("cor", cor);

    iniciar(async () => {
      const r = await criarConta(formData);
      if (r?.erro) { setErro(r.erro); return; }
      setNome("");
      setCor("#1F6FEB");
      setTentouSalvar(false);
      mostrarToast("Conta criada!");
    });
  }

  return (
    <form onSubmit={enviar} className="card grid gap-3 md:grid-cols-[1fr_80px_auto] md:items-end">
      <div className="relative">
        <label className="label" htmlFor="nome-conta">Nome da conta *</label>
        <input id="nome-conta" className={`campo ${semNome ? "border-alerta" : ""}`}
          value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Nubank, Mercado Pago" />
        {semNome && <p className="absolute left-0 top-full mt-0.5 text-xs text-alerta whitespace-nowrap">Campo obrigatório.</p>}
      </div>
      <div>
        <label className="label" htmlFor="cor-conta">Cor</label>
        <SeletorCor id="cor-conta" value={cor} onChange={setCor} />
      </div>
      <button className="btn" disabled={salvando}>
        {salvando ? "Adicionando..." : "Adicionar conta"}
      </button>

      {erro && <p className="md:col-span-3 text-sm text-alerta">{erro}</p>}
    </form>
  );
}
