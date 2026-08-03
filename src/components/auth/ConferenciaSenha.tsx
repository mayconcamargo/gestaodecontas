"use client";

import { CheckCircle2, XCircle } from "lucide-react";

/** Feedback ao vivo comparando a senha com a confirmação. Só aparece depois que a pessoa começa a digitar a confirmação. */
export function ConferenciaSenha({ senha, confirmarSenha }: { senha: string; confirmarSenha: string }) {
  if (!confirmarSenha) return null;

  const iguais = senha === confirmarSenha;

  return (
    <p className={`flex items-center gap-1.5 text-xs mt-1.5 ${iguais ? "text-prioridade" : "text-alerta"}`}>
      {iguais ? <CheckCircle2 size={14} aria-hidden /> : <XCircle size={14} aria-hidden />}
      {iguais ? "As senhas são iguais" : "As senhas devem ser iguais"}
    </p>
  );
}
