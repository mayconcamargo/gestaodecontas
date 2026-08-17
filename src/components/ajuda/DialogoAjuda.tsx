"use client";

import { X } from "lucide-react";
import { FeedbackTela } from "./FeedbackTela";
import type { SecaoManual } from "@/lib/manual";

/** Ajuda contextual da própria tela — mesmo conteúdo do Manual, sem sair daqui. */
export function DialogoAjuda({ secao, onFechar }: { secao: SecaoManual; onFechar: () => void }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onFechar}>
      <div className="relative w-full max-w-lg bg-superficie rounded-2xl shadow-xl max-h-[85vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 h-16 border-b border-linha shrink-0">
          <h2 className="text-lg">{secao.titulo}</h2>
          <button type="button" onClick={onFechar} aria-label="Fechar" className="text-fraco hover:text-texto">
            <X size={20} />
          </button>
        </div>

        <div className="overflow-y-auto p-5 pb-8 space-y-4">
          <p className="text-sm text-fraco">{secao.resumo}</p>
          <ol className="space-y-2 list-decimal list-inside text-sm">
            {secao.passos.map((passo, i) => <li key={i}>{passo}</li>)}
          </ol>
          {/* eslint-disable-next-line @next/next/no-img-element -- print gerado com altura variável, sem next/image pra não distorcer proporção */}
          <img src={`/manual/${secao.imagem}`} alt={`Tela de ${secao.titulo}`}
            className="w-full rounded-xl border border-linha" />
        </div>

        <FeedbackTela tela={secao.slug} />
      </div>
    </div>
  );
}
