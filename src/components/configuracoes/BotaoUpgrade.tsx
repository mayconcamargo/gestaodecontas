"use client";

import { useState, useTransition } from "react";
import { criarCheckoutPro } from "@/app/(app)/configuracoes/pagamento";

export function BotaoUpgrade() {
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, iniciar] = useTransition();

  function assinar() {
    setErro(null);
    iniciar(async () => {
      const r = await criarCheckoutPro();
      if (r.erro) { setErro(r.erro); return; }
      if (r.url) window.location.href = r.url;
    });
  }

  return (
    <div>
      <button type="button" className="btn-pro w-full sm:w-auto" onClick={assinar} disabled={carregando}>
        {carregando ? "Abrindo checkout..." : "Fazer upgrade"}
      </button>
      {erro && <p className="text-sm text-alerta mt-2">{erro}</p>}
    </div>
  );
}
