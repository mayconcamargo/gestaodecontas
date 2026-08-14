"use client";

import { useState, useTransition } from "react";
import { criarAssinatura } from "@/app/(app)/configuracoes/pagamento";
import { abrirCheckout } from "@/lib/abrirCheckout";

export function BotaoAssinar({ periodo, rotulo }: { periodo: "mensal" | "anual"; rotulo: string }) {
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, iniciar] = useTransition();

  function assinar() {
    setErro(null);
    iniciar(async () => {
      const r = await criarAssinatura(periodo);
      if (r.erro) { setErro(r.erro); return; }
      if (r.url) abrirCheckout(r.url);
    });
  }

  return (
    <div>
      <button type="button" className="btn-pro w-full" onClick={assinar} disabled={carregando}>
        {carregando ? "Abrindo checkout..." : rotulo}
      </button>
      {erro && <p className="text-sm text-alerta mt-2">{erro}</p>}
    </div>
  );
}
