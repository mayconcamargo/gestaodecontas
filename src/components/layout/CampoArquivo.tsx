"use client";

import { useId, useRef, useState } from "react";

/**
 * Substitui o `<input type="file">` nativo (cujo rótulo "Choose File" / "No
 * file chosen" vem do idioma do navegador, não da página — apareceu em
 * inglês mesmo com o resto do app em português) por um controle 100% nosso,
 * sempre em português.
 */
export function CampoArquivo({ label, accept, onChange, id }: {
  label: string; accept: string; onChange: (arquivo: File | null) => void; id?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const idGerado = useId();
  const idFinal = id ?? idGerado;
  const [nomeArquivo, setNomeArquivo] = useState<string | null>(null);

  return (
    <div className="campo h-auto min-h-11 flex items-center gap-3 py-1.5">
      <button type="button" onClick={() => inputRef.current?.click()}
        className="h-8 px-3 rounded-lg border border-linha bg-papel text-xs font-medium text-tinta
                   shrink-0 cursor-pointer transition hover:bg-linha/40">
        {label}
      </button>
      <span className="text-sm text-fraco truncate">{nomeArquivo ?? "Nenhum arquivo selecionado"}</span>
      <input ref={inputRef} id={idFinal} type="file" accept={accept} className="sr-only"
        onChange={(e) => {
          const arquivo = e.target.files?.[0] ?? null;
          setNomeArquivo(arquivo?.name ?? null);
          onChange(arquivo);
        }} />
    </div>
  );
}
