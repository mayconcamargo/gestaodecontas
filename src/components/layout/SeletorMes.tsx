"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { nomeMes, somarMeses, competenciaAtual } from "@/lib/format";

export function SeletorMes({ mes }: { mes: string }) {
  const router = useRouter();
  const caminho = usePathname();
  const params = useSearchParams();

  function ir(novo: string) {
    const p = new URLSearchParams(params);
    p.set("mes", novo);
    router.push(`${caminho}?${p.toString()}`);
  }

  return (
    <div className="flex items-center gap-1">
      <button onClick={() => ir(somarMeses(mes, -1))} aria-label="Mês anterior"
        className="btn btn-claro w-10 px-0"><ChevronLeft size={18} /></button>

      <span className="px-3 h-11 inline-flex items-center rounded-xl bg-superficie text-texto border border-linha text-sm font-medium capitalize min-w-44 justify-center">
        {nomeMes(mes)}
      </span>

      <button onClick={() => ir(somarMeses(mes, 1))} aria-label="Próximo mês"
        className="btn btn-claro w-10 px-0"><ChevronRight size={18} /></button>

      {mes !== competenciaAtual() && (
        <button onClick={() => ir(competenciaAtual())} className="btn btn-claro ml-1">Hoje</button>
      )}
    </div>
  );
}
