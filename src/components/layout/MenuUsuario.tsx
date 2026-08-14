"use client";

import { useEffect, useRef, useState } from "react";
import { KeyRound, LogOut, X } from "lucide-react";
import { sair } from "@/app/(app)/sessao";
import { AlternadorTema } from "./AlternadorTema";
import { FormAlterarSenha } from "@/components/configuracoes/FormAlterarSenha";

/** Avatar + menu da conta, sempre no canto superior direito — troca de senha e sair, sem precisar ir em Configurações. */
export function MenuUsuario({ email }: { email: string }) {
  const [aberto, setAberto] = useState(false);
  const [modalSenha, setModalSenha] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const inicial = (email.trim().charAt(0) || "?").toUpperCase();

  useEffect(() => {
    if (!aberto) return;
    function aoClicarFora(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setAberto(false);
    }
    document.addEventListener("mousedown", aoClicarFora);
    return () => document.removeEventListener("mousedown", aoClicarFora);
  }, [aberto]);

  return (
    <>
      <div ref={ref} className="relative inline-block">
        <button type="button" onClick={() => setAberto((v) => !v)}
          aria-label="Opções da conta" aria-expanded={aberto} aria-haspopup="menu"
          className="size-8 rounded-full bg-white text-tinta flex items-center justify-center text-xs font-medium shadow-md hover:opacity-90 transition">
          {inicial}
        </button>

        {aberto && (
          <div className="absolute right-0 mt-2 w-56 z-40 bg-superficie rounded-xl border border-linha shadow-lg overflow-hidden">
            <p className="px-4 py-3 text-xs text-fraco truncate border-b border-linha">{email}</p>
            <button type="button" onClick={() => { setModalSenha(true); setAberto(false); }}
              className="w-full flex items-center gap-2.5 px-4 h-11 text-sm text-texto hover:bg-papel text-left">
              <KeyRound size={16} aria-hidden /> Alterar senha
            </button>
            <AlternadorTema />
            <form action={sair}>
              <button className="w-full flex items-center gap-2.5 px-4 h-11 text-sm text-texto hover:bg-papel text-left">
                <LogOut size={16} aria-hidden /> Sair
              </button>
            </form>
          </div>
        )}
      </div>

      {modalSenha && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setModalSenha(false)}>
          <div className="w-full max-w-md relative" onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => setModalSenha(false)} aria-label="Fechar"
              className="absolute -top-3 -right-3 size-8 rounded-full bg-superficie border border-linha shadow flex items-center justify-center text-fraco hover:text-texto z-10">
              <X size={16} />
            </button>
            <FormAlterarSenha email={email} />
          </div>
        </div>
      )}
    </>
  );
}
