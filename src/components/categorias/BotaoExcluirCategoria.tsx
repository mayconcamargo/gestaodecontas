"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { excluirCategoria } from "@/app/(app)/categorias/acoes";

export function BotaoExcluirCategoria({ id, nome }: { id: string; nome: string }) {
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();

  function excluir() {
    setErro(null);
    iniciar(async () => {
      const r = await excluirCategoria(id);
      if (r?.erro) setErro(r.erro);
    });
  }

  return (
    <span className="relative">
      <button type="button" onClick={excluir} disabled={pendente}
        className="btn btn-fantasma" aria-label={`Excluir ${nome}`}>
        <Trash2 size={14} />
      </button>
      {erro && (
        <span className="absolute right-0 top-full mt-1 z-10 w-52 text-xs text-alerta bg-white border border-linha rounded-lg p-2 shadow-sm">
          {erro}
        </span>
      )}
    </span>
  );
}
