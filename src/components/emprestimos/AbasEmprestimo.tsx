"use client";

import { useState } from "react";
import { Simulador } from "./Simulador";
import { ListaEmprestimos } from "./ListaEmprestimos";
import { GerenciarPagamentos } from "./GerenciarPagamentos";
import { ParcelasPendentes } from "./ParcelasPendentes";
import type { Emprestimo, ParcelaEmprestimo } from "@/lib/types";

type Aba = "simulador" | "emprestimos" | "pagamentos" | "parcelas";

const ABAS: { chave: Aba; nome: string }[] = [
  { chave: "simulador", nome: "Simulador" },
  { chave: "emprestimos", nome: "Empréstimos" },
  { chave: "pagamentos", nome: "Pagamentos" },
  { chave: "parcelas", nome: "Parcelas" },
];

export function AbasEmprestimo({ emprestimos, parcelas }: { emprestimos: Emprestimo[]; parcelas: ParcelaEmprestimo[] }) {
  const [aba, setAba] = useState<Aba>("simulador");

  return (
    <div className="space-y-4">
      <div className="flex gap-1 border-b border-linha overflow-x-auto">
        {ABAS.map((a) => (
          <button key={a.chave} type="button" onClick={() => setAba(a.chave)}
            className={`px-4 h-10 text-sm border-b-2 -mb-px whitespace-nowrap transition ${
              aba === a.chave ? "border-tinta text-tinta font-medium" : "border-transparent text-fraco hover:text-tinta"}`}>
            {a.nome}
          </button>
        ))}
      </div>

      {aba === "simulador" && <Simulador />}
      {aba === "emprestimos" && <ListaEmprestimos emprestimos={emprestimos} parcelas={parcelas} />}
      {aba === "pagamentos" && <GerenciarPagamentos emprestimos={emprestimos} parcelas={parcelas} />}
      {aba === "parcelas" && <ParcelasPendentes parcelas={parcelas} emprestimos={emprestimos} />}
    </div>
  );
}
