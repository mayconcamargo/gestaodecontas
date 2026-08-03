"use client";

import { CheckCircle2, Circle } from "lucide-react";
import { REGRAS_SENHA } from "@/lib/senha";

export function ChecklistSenha({ senha }: { senha: string }) {
  return (
    <ul className="space-y-1 mt-1.5">
      {REGRAS_SENHA.map((r) => {
        const ok = r.testar(senha);
        return (
          <li key={r.chave} className={`flex items-start gap-1.5 text-xs ${ok ? "text-prioridade" : "text-fraco"}`}>
            {ok ? (
              <CheckCircle2 size={14} className="shrink-0 mt-0.5" aria-hidden />
            ) : (
              <Circle size={14} className="shrink-0 mt-0.5 text-linha" aria-hidden />
            )}
            {r.texto}
          </li>
        );
      })}
    </ul>
  );
}
