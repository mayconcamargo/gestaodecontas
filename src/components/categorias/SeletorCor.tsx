"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

// Paleta fixa (não é "escolha livre" tipo <input type=color>) — combina com o
// popover de cores do Word: grade de swatches, sem picker nativo do SO.
const PALETA = [
  "#1F6FEB", "#0EA5E9", "#14B8A6", "#2F9E5E", "#84CC16", "#F59E0B",
  "#F08A24", "#D64545", "#EC4899", "#A855F7", "#8B5CF6", "#6366F1",
  "#64748B", "#0F172A", "#EF4444", "#10B981",
];

export function SeletorCor({ id, value, onChange, compacto = false }: {
  id?: string; value: string; onChange: (cor: string) => void; compacto?: boolean;
}) {
  const [aberto, setAberto] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!aberto) return;
    function aoClicarFora(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setAberto(false);
    }
    document.addEventListener("mousedown", aoClicarFora);
    return () => document.removeEventListener("mousedown", aoClicarFora);
  }, [aberto]);

  return (
    <div className="relative" ref={ref}>
      <button type="button" id={id} aria-label="Escolher cor" aria-expanded={aberto}
        onClick={() => setAberto((a) => !a)}
        className={compacto
          ? "size-9 rounded-lg border border-linha shrink-0 cursor-pointer"
          : "campo w-full flex items-center gap-2 px-2 cursor-pointer"}
        style={compacto ? { backgroundColor: value } : undefined}>
        {!compacto && (
          <>
            <span className="size-5 rounded-md border border-linha shrink-0" style={{ backgroundColor: value }} />
            <ChevronDown size={14} className="text-fraco ml-auto" />
          </>
        )}
      </button>

      {aberto && (
        <div className="absolute z-20 mt-1 p-3 bg-superficie border border-linha rounded-xl shadow-lg w-56">
          <p className="rotulo mb-2">Cores</p>
          <div className="grid grid-cols-8 gap-1.5">
            {PALETA.map((c) => (
              <button key={c} type="button" aria-label={`Cor ${c}`}
                className="size-6 rounded-md border border-linha/60 flex items-center justify-center transition hover:scale-110"
                style={{ backgroundColor: c }}
                onClick={() => { onChange(c); setAberto(false); }}>
                {value.toLowerCase() === c.toLowerCase() && <Check size={13} className="text-white drop-shadow" />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
