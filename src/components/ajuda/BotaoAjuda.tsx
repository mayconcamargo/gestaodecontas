"use client";

import { useState } from "react";
import { HelpCircle } from "lucide-react";
import { DialogoAjuda } from "./DialogoAjuda";
import { secaoManual } from "@/lib/manual";

/** "?" ao lado do título da tela — abre a ajuda daquela tela num diálogo, sem sair da página. */
export function BotaoAjuda({ slug }: { slug: string }) {
  const [aberto, setAberto] = useState(false);
  const secao = secaoManual(slug);
  if (!secao) return null;

  return (
    <>
      <button type="button" onClick={() => setAberto(true)} aria-label={`Ajuda sobre a tela ${secao.titulo}`}
        className="text-fraco hover:text-texto">
        <HelpCircle size={18} />
      </button>
      {aberto && <DialogoAjuda secao={secao} onFechar={() => setAberto(false)} />}
    </>
  );
}
