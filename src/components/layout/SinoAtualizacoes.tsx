"use client";

import { Bell } from "lucide-react";

export function SinoAtualizacoes({ qtdNaoVistas, onClick }: { qtdNaoVistas: number; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label="Ver atualizações do sistema"
      className="relative size-10 rounded-xl bg-gradient-to-br from-sky-500 to-tinta flex items-center justify-center shadow-md hover:opacity-90 transition">
      <Bell size={18} className="text-white" aria-hidden />
      {qtdNaoVistas > 0 && (
        <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-medium flex items-center justify-center">
          {qtdNaoVistas}
        </span>
      )}
    </button>
  );
}
