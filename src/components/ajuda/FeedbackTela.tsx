"use client";

import { useState, useTransition } from "react";
import { Angry, Frown, Meh, Smile, Laugh, MessageCircle } from "lucide-react";
import { enviarFeedbackTela } from "@/app/(app)/ajuda/acoes";

const NIVEIS = [
  { nota: 1, Icone: Angry, cor: "#EF4444", rotulo: "Péssimo" },
  { nota: 2, Icone: Frown, cor: "#F97316", rotulo: "Ruim" },
  { nota: 3, Icone: Meh, cor: "#EAB308", rotulo: "Neutro" },
  { nota: 4, Icone: Smile, cor: "#84CC16", rotulo: "Bom" },
  { nota: 5, Icone: Laugh, cor: "#22C55E", rotulo: "Ótimo" },
] as const;

const COR_NEUTRA = "#64748B";

/**
 * Botão flutuante de feedback (canto inferior direito de quem o envolve,
 * precisa de `relative` no container pai). Fechado, mostra só um ícone —
 * a carinha já votada, ou um ícone neutro de "feedback" se ainda não votou.
 * Passar o mouse ou clicar abre a escala de 1 a 5 carinhas por cima; marcar
 * uma fecha de novo e grava em feedback_telas.
 */
export function FeedbackTela({ tela, valorInicial = null }: { tela: string; valorInicial?: number | null }) {
  const [nota, setNota] = useState<number | null>(valorInicial);
  const [aberto, setAberto] = useState(false);
  const [pendente, iniciar] = useTransition();

  function marcar(valor: number) {
    setNota(valor);
    setAberto(false);
    iniciar(async () => {
      await enviarFeedbackTela(tela, valor);
    });
  }

  const atual = NIVEIS.find((n) => n.nota === nota);
  const IconePrincipal = atual?.Icone ?? MessageCircle;

  return (
    <div className="absolute -bottom-5 right-4"
      onMouseEnter={() => setAberto(true)} onMouseLeave={() => setAberto(false)}>
      {aberto && (
        // padding-bottom (em vez de margin no pill de dentro) fecha o "buraco"
        // entre o ícone principal e as carinhas — sem isso, o mouse passa por
        // uma faixa que não pertence a nenhum dos dois elementos no caminho
        // até lá, o hover cai e as carinhas somem antes de dar tempo de clicar.
        <div className="absolute bottom-full right-0 pb-2">
          <div className="flex items-center gap-2 bg-superficie border border-linha rounded-full p-1.5 shadow-lg">
            {NIVEIS.map(({ nota: valor, Icone, cor, rotulo }) => (
              <button key={valor} type="button" onClick={() => marcar(valor)} disabled={pendente}
                aria-label={rotulo} aria-pressed={nota === valor}
                style={{ backgroundColor: cor }}
                className={`size-9 rounded-full flex items-center justify-center text-white shadow transition hover:scale-110 disabled:opacity-70 ${
                  nota !== null && nota !== valor ? "opacity-50" : ""}`}>
                <Icone size={16} />
              </button>
            ))}
          </div>
        </div>
      )}

      <button type="button" onClick={() => setAberto((a) => !a)}
        aria-label="Dar feedback sobre essa tela" aria-expanded={aberto}
        style={{ backgroundColor: atual?.cor ?? COR_NEUTRA }}
        className="size-11 rounded-full flex items-center justify-center text-white shadow-lg transition hover:brightness-110">
        <IconePrincipal size={18} />
      </button>
    </div>
  );
}
