"use client";

import { useState, useTransition } from "react";
import { Check } from "lucide-react";
import { criarAssinatura } from "@/app/(app)/configuracoes/pagamento";
import { abrirCheckout } from "@/lib/abrirCheckout";
import { sair } from "@/app/(app)/sessao";
import { brl } from "@/lib/format";
import { PRECOS } from "@/lib/types";

const BENEFICIOS = [
  "Lançamentos e categorias sem limite",
  "Contas fixas automatizadas, empréstimos e notas fiscais",
  "Evolução mensal e por categorias",
];

export function GatePlano({ email, motivo }: { email: string; motivo: string }) {
  const [carregando, setCarregando] = useState<"mensal" | "anual" | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [, iniciar] = useTransition();

  function assinar(periodo: "mensal" | "anual") {
    setErro(null);
    setCarregando(periodo);
    iniciar(async () => {
      const r = await criarAssinatura(periodo);
      if (r.erro) { setErro(r.erro); setCarregando(null); return; }
      if (r.url) abrirCheckout(r.url);
    });
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-5">
      <div className="w-full max-w-xl space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl">Assine o CamFinx</h1>
            <p className="text-sm text-fraco mt-1">{motivo}</p>
          </div>
          <form action={sair}>
            <button className="btn btn-claro shrink-0">Sair</button>
          </form>
        </div>
        <p className="text-xs text-fraco">Conta: {email}</p>

        <div className="grid sm:grid-cols-2 gap-3">
          <div className="rounded-xl border border-linha p-4">
            <span className="text-[10px] font-medium tracking-wide uppercase text-fraco">Mensal</span>
            <p className="text-xs text-fraco line-through mt-1">{brl(PRECOS.mensal.tabela)}</p>
            <p className="text-2xl">{brl(PRECOS.mensal.promocional)}<span className="text-sm text-fraco">/mês</span></p>
            <button type="button" className="btn-pro w-full mt-3" disabled={carregando !== null}
              onClick={() => assinar("mensal")}>
              {carregando === "mensal" ? "Abrindo checkout..." : "Assinar mensal"}
            </button>
          </div>
          <div className="rounded-xl border-2 border-prioridade/50 p-4 relative overflow-hidden">
            <span className="absolute right-3 top-3 text-[10px] font-semibold tracking-wide uppercase text-prioridade bg-prioridade/10 px-2 py-0.5 rounded-full">
              Recomendado
            </span>
            <span className="text-[10px] font-medium tracking-wide uppercase text-prioridade">Anual</span>
            <p className="text-xs text-fraco line-through mt-1">{brl(PRECOS.anual.tabela)}</p>
            <p className="text-2xl">{brl(PRECOS.anual.promocional)}<span className="text-sm text-fraco">/ano</span></p>
            <button type="button" className="btn-pro w-full mt-3" disabled={carregando !== null}
              onClick={() => assinar("anual")}>
              {carregando === "anual" ? "Abrindo checkout..." : "Assinar anual"}
            </button>
          </div>
        </div>

        <ul className="text-xs text-fraco space-y-1.5">
          {BENEFICIOS.map((b) => (
            <li key={b} className="flex items-center gap-1.5">
              <Check size={13} className="text-prioridade shrink-0" />
              {b}
            </li>
          ))}
        </ul>

        {erro && <p className="text-sm text-alerta">{erro}</p>}
      </div>
    </div>
  );
}
