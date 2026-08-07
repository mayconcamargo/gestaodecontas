"use client";

import { useState } from "react";
import { Upload, FileText, Package } from "lucide-react";
import { ModalImportarNota } from "./ModalImportarNota";
import { ListaNotas } from "./ListaNotas";
import { ListaProdutos } from "./ListaProdutos";
import type { Categoria, NotaFiscal, ProdutoNota } from "@/lib/types";

type Aba = "notas" | "produtos";

export function PainelNotasFiscais({ notas, produtos, categorias, bloquearPadrao }: {
  notas: NotaFiscal[]; produtos: ProdutoNota[]; categorias: Categoria[]; bloquearPadrao: boolean;
}) {
  const [aba, setAba] = useState<Aba>("notas");
  const [modalAberto, setModalAberto] = useState(false);

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button type="button" className="btn" onClick={() => setModalAberto(true)}>
          <Upload size={16} /> Importar Nota Fiscal
        </button>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <div className="card">
          <p className="text-2xl">{notas.length}</p>
          <p className="text-sm text-fraco mt-1">Notas Importadas</p>
        </div>
        <div className="card">
          <p className="text-2xl">{produtos.length}</p>
          <p className="text-sm text-fraco mt-1">Produtos Importados</p>
        </div>
      </div>

      <div className="flex gap-1 border border-linha rounded-xl p-1 w-fit">
        <button type="button" onClick={() => setAba("notas")}
          className={`h-9 px-4 rounded-lg text-sm flex items-center gap-1.5 transition ${
            aba === "notas" ? "bg-tinta text-white" : "text-fraco hover:bg-papel"}`}>
          <FileText size={14} /> Notas Importadas
        </button>
        <button type="button" onClick={() => setAba("produtos")}
          className={`h-9 px-4 rounded-lg text-sm flex items-center gap-1.5 transition ${
            aba === "produtos" ? "bg-tinta text-white" : "text-fraco hover:bg-papel"}`}>
          <Package size={14} /> Produtos Importados
        </button>
      </div>

      <section className="card">
        {aba === "notas" ? <ListaNotas notas={notas} produtos={produtos} /> : <ListaProdutos produtos={produtos} />}
      </section>

      {modalAberto && (
        <ModalImportarNota onFechar={() => setModalAberto(false)} categorias={categorias} bloquearPadrao={bloquearPadrao} />
      )}
    </div>
  );
}
