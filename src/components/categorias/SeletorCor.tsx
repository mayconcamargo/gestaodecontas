"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

// Paleta fixa (não é "escolha livre" tipo <input type=color>) — grade de
// swatches por matiz (colunas) x tom (linhas), no formato de picker tipo
// Google Workspace: 1 tom "puro" no topo de cada matiz, 4 tons claros logo
// abaixo e 5 tons escuros até quase preto. Gerada por HSL (não centenas de
// hex fixos à mão) pra cobrir bem mais opções que a paleta antiga de 16 cores.
const MATIZES: (number | null)[] = [null, 350, 20, 40, 145, 165, 190, 215, 255, 290];

function hexDeHsl(h: number, s: number, l: number): string {
  s /= 100; l /= 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const toHex = (n: number) => Math.round(f(n) * 255).toString(16).padStart(2, "0");
  return `#${toHex(0)}${toHex(8)}${toHex(4)}`;
}

/** Uma coluna da paleta: [puro, claro×4, escuro×5] — 10 tons no total. */
function coluna(matiz: number | null): string[] {
  if (matiz === null) {
    return [10, 96, 90, 82, 72, 60, 48, 36, 24, 14].map((l) => hexDeHsl(0, 0, l));
  }
  const puro = hexDeHsl(matiz, 78, 50);
  const claros = [94, 87, 79, 70].map((l) => hexDeHsl(matiz, 70, l));
  const escuros = [40, 32, 24, 17, 10].map((l) => hexDeHsl(matiz, 75, l));
  return [puro, ...claros, ...escuros];
}

const PALETA = MATIZES.map(coluna); // PALETA[coluna][linha], 10 linhas
const LINHAS = PALETA[0].length;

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
        <div className="absolute z-20 mt-1 p-3 bg-superficie border border-linha rounded-xl shadow-lg w-80">
          <p className="rotulo mb-2">Cores</p>
          <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${PALETA.length}, minmax(0, 1fr))` }}>
            {Array.from({ length: LINHAS }, (_, linha) =>
              PALETA.map((col, coluna) => {
                const cor = col[linha];
                return (
                  <button key={`${coluna}-${linha}`} type="button" aria-label={`Cor ${cor}`}
                    className="size-6 rounded-md border border-linha/60 flex items-center justify-center transition hover:scale-110"
                    style={{ backgroundColor: cor }}
                    onClick={() => { onChange(cor); setAberto(false); }}>
                    {value.toLowerCase() === cor.toLowerCase() && (
                      <Check size={12} className={linha === 0 || linha >= 5 ? "text-white drop-shadow" : "text-black/70"} />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
