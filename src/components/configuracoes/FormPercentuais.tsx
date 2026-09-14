"use client";

import { useState, useTransition } from "react";
import { salvarPercentuais } from "@/app/(app)/configuracoes/acoes";
import type { Config } from "@/lib/types";
import { useToast } from "@/components/layout/ToastProvider";

export function FormPercentuais({ config, disabled = false }: { config: Config; disabled?: boolean }) {
  const [msg, setMsg] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [salvando, iniciar] = useTransition();
  const mostrarToast = useToast();

  const campos = [
    ["pct_necessidades", "Necessidades", config.pct_necessidades],
    ["pct_desejos", "Desejos", config.pct_desejos],
    ["pct_prioridades", "Prioridades financeiras", config.pct_prioridades],
  ] as const;

  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMsg(null);
    const formData = new FormData(e.currentTarget);
    iniciar(async () => {
      const r = await salvarPercentuais(formData);
      if (r?.erro) setMsg({ tipo: "erro", texto: r.erro });
      else mostrarToast("Percentuais atualizados!");
    });
  }

  return (
    <form onSubmit={enviar} className={`card space-y-4 transition-opacity ${disabled ? "opacity-50" : ""}`}>
      {disabled && <p className="text-xs text-fraco">Ative o Método 50/30/20 acima para editar.</p>}
      <div className="grid sm:grid-cols-3 gap-3">
        {campos.map(([nome, rotulo, valor]) => (
          <div key={nome}>
            <label className="label" htmlFor={nome}>{rotulo} (%)</label>
            <input id={nome} name={nome} type="number" min={0} max={100} step={1}
              defaultValue={Number(valor)} className="campo num" disabled={disabled} />
          </div>
        ))}
      </div>
      <p className="text-xs text-fraco">A soma dos três precisa dar exatamente 100.</p>
      <div className="flex items-center gap-3">
        <button className="btn" disabled={disabled || salvando} aria-label="Salvar percentuais do método 50/30/20">
          {salvando ? "Salvando..." : "Salvar"}
        </button>
        {msg && (
          <span className={`text-sm ${msg.tipo === "ok" ? "text-prioridade" : "text-alerta"}`}>{msg.texto}</span>
        )}
      </div>
    </form>
  );
}
