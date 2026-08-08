"use client";

import { useTransition } from "react";
import { Trash2, FileText } from "lucide-react";
import { excluirNota } from "@/app/(app)/notas-fiscais/acoes";
import { brl, dataBR } from "@/lib/format";
import type { NotaFiscal, ProdutoNota } from "@/lib/types";
import { useToast } from "@/components/layout/ToastProvider";

export function ListaNotas({ notas, produtos }: { notas: NotaFiscal[]; produtos: ProdutoNota[] }) {
  const [pendente, iniciar] = useTransition();
  const mostrarToast = useToast();

  function excluir(id: string) {
    iniciar(async () => {
      const r = await excluirNota(id);
      if (r?.erro) { mostrarToast(r.erro, "erro"); return; }
      mostrarToast("Nota fiscal excluída.");
    });
  }

  if (!notas.length) {
    return (
      <div className="text-center py-12">
        <FileText size={32} className="mx-auto text-fraco mb-3" />
        <p className="text-sm font-medium">Nenhuma nota importada ainda</p>
        <p className="text-xs text-fraco mt-1">Importe uma nota fiscal para começar a rastrear preços</p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-linha">
      {notas.map((nota) => {
        const qtdProdutos = produtos.filter((p) => p.nota_fiscal_id === nota.id).length;
        return (
          <li key={nota.id} className="py-3 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium">{nota.estabelecimento || nota.nome_arquivo}</p>
              <p className="text-xs text-fraco mt-0.5">
                {nota.data_compra ? dataBR(nota.data_compra) : "Data não identificada"} · {qtdProdutos} produto{qtdProdutos !== 1 ? "s" : ""}
                {nota.valor_total !== null && <> · <span className="num">{brl(nota.valor_total)}</span></>}
              </p>
            </div>
            <button type="button" className="btn btn-fantasma" disabled={pendente}
              aria-label={`Excluir nota de ${nota.estabelecimento || nota.nome_arquivo}`}
              onClick={() => excluir(nota.id)}>
              <Trash2 size={15} />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
