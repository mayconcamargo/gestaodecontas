"use client";

import { useMemo } from "react";
import { Package, TrendingDown, TrendingUp } from "lucide-react";
import { brl, dataBR } from "@/lib/format";
import type { ProdutoNota } from "@/lib/types";

export function ListaProdutos({ produtos }: { produtos: ProdutoNota[] }) {
  const grupos = useMemo(() => {
    const mapa = new Map<string, ProdutoNota[]>();
    for (const p of produtos) {
      const chave = p.nome_produto.trim().toLowerCase();
      if (!mapa.has(chave)) mapa.set(chave, []);
      mapa.get(chave)!.push(p);
    }
    return [...mapa.entries()]
      .map(([, itens]) => ({
        nome: itens[0].nome_produto,
        itens: [...itens].sort((a, b) => (b.notas_fiscais?.data_compra ?? "").localeCompare(a.notas_fiscais?.data_compra ?? "")),
      }))
      .sort((a, b) => a.nome.localeCompare(b.nome));
  }, [produtos]);

  if (!grupos.length) {
    return (
      <div className="text-center py-12">
        <Package size={32} className="mx-auto text-fraco mb-3" />
        <p className="text-sm font-medium">Nenhum produto importado ainda</p>
        <p className="text-xs text-fraco mt-1">Os produtos aparecem aqui depois que você importar uma nota fiscal</p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-linha">
      {grupos.map((grupo) => {
        const ultimo = grupo.itens[0];
        const anterior = grupo.itens[1];
        const variacao = anterior ? ultimo.valor_unitario - anterior.valor_unitario : null;

        return (
          <li key={grupo.nome} className="py-3">
            <div className="flex items-center justify-between gap-4">
              <p className="text-sm font-medium">{grupo.nome}</p>
              <div className="flex items-center gap-1.5">
                {variacao !== null && Math.abs(variacao) >= 0.01 && (
                  variacao > 0
                    ? <TrendingUp size={14} className="text-alerta" />
                    : <TrendingDown size={14} className="text-prioridade" />
                )}
                <span className="num text-sm">{brl(ultimo.valor_unitario)}</span>
              </div>
            </div>
            {grupo.itens.length > 1 && (
              <p className="text-xs text-fraco mt-1">
                {grupo.itens.length} compras · última em {ultimo.notas_fiscais?.data_compra ? dataBR(ultimo.notas_fiscais.data_compra) : "—"}
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}
