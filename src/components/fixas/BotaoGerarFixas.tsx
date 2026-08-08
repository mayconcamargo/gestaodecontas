"use client";

import { useTransition } from "react";
import { Repeat } from "lucide-react";
import { gerarFixasDoMes } from "@/app/(app)/fixas/acoes";
import { useToast } from "@/components/layout/ToastProvider";

export function BotaoGerarFixas({ mes }: { mes: string }) {
  const mostrarToast = useToast();
  const [pendente, iniciar] = useTransition();

  function gerar() {
    iniciar(async () => {
      const r = await gerarFixasDoMes(mes);
      if (r?.erro) { mostrarToast(r.erro, "erro"); return; }
      mostrarToast(
        r.quantidade && r.quantidade > 0
          ? `${r.quantidade} conta(s) do mês gerada(s)!`
          : "Nenhuma conta nova pra gerar — já estava tudo em dia."
      );
    });
  }

  return (
    <button type="button" className="btn" onClick={gerar} disabled={pendente}>
      <Repeat size={16} /> {pendente ? "Gerando..." : "Gerar contas do mês"}
    </button>
  );
}
