"use client";

import { useTransition } from "react";
import { Landmark } from "lucide-react";
import { salvarUsarPatrimonioComoRenda } from "@/app/(app)/renda/acoes";
import { brl } from "@/lib/format";
import { useToast } from "@/components/layout/ToastProvider";

export function AlternadorRendaPatrimonio({ ativo, totalPatrimonio }: { ativo: boolean; totalPatrimonio: number }) {
  const [pendente, iniciar] = useTransition();
  const mostrarToast = useToast();

  function alternar() {
    iniciar(async () => {
      const r = await salvarUsarPatrimonioComoRenda(!ativo);
      if (r?.erro) { mostrarToast(r.erro, "erro"); return; }
      mostrarToast(!ativo ? "Agora sua renda é o saldo do Patrimônio." : "Renda voltou a ser a soma das entradas cadastradas.");
    });
  }

  return (
    <section className="card flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <span className="size-9 rounded-lg bg-tinta/10 text-tinta flex items-center justify-center shrink-0">
          <Landmark size={17} aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-medium">Usar saldo do Patrimônio como minha renda</p>
          <p className="text-xs text-fraco mt-0.5">
            {ativo
              ? `Ligado: sua renda em todo o método é o saldo atual (${brl(totalPatrimonio)}), sempre atualizado.`
              : "Sem renda fixa todo mês? Liga isso e a renda passa a ser sempre o saldo total das suas contas."}
          </p>
        </div>
      </div>
      <button type="button" role="switch" aria-checked={ativo} aria-label="Usar saldo do Patrimônio como renda"
        onClick={alternar} disabled={pendente}
        className={`relative inline-flex h-6 w-11 items-center rounded-full transition shrink-0 disabled:opacity-50 ${
          ativo ? "bg-tinta" : "bg-linha"}`}>
        <span className={`inline-block size-4 transform rounded-full bg-white transition ${
          ativo ? "translate-x-6" : "translate-x-1"}`} />
      </button>
    </section>
  );
}
