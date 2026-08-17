"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { SeletorSubconta } from "@/components/patrimonio/SeletorSubconta";
import { brl } from "@/lib/format";
import type { SubcontaExterna } from "@/lib/types";

type Tipo = "credito" | "debito";

/**
 * Abre no momento de marcar um lançamento como pago. Com uma "conta de
 * renda" definida (ver Patrimônio — estrela numa subconta), a renda é
 * sempre a origem do dinheiro aqui — Lançamentos é sempre gasto, quem
 * credita a própria renda é a tela de Renda, não essa. O que muda entre
 * Débito e Crédito é só se esse gasto também credita outra conta sua:
 * - Débito: gasto normal, sai da renda e pronto — nada mais pra escolher.
 * - Crédito: transferência/investimento — sai da renda E credita a conta
 *   escolhida (ex.: aplicação, guardar num cofrinho).
 * Sem conta de renda definida, cai no modo antigo (escolher saída e entrada
 * livremente, os dois independentes).
 *
 * Renderizado via portal pra document.body — quem usa isso (LinhaLancamento)
 * fica dentro de uma <tr>, onde um <div fixed> como filho direto seria HTML
 * inválido (e quebraria a hidratação).
 */
export function DialogoPagamento({ descricao, valor, subcontas, contaRenda, saidaInicial, entradaInicial, pendente, onConfirmar, onFechar }: {
  descricao: string; valor: number; subcontas: SubcontaExterna[]; contaRenda: SubcontaExterna | null;
  saidaInicial: string; entradaInicial: string; pendente: boolean;
  onConfirmar: (saida: string, entrada: string) => void; onFechar: () => void;
}) {
  const [tipo, setTipo] = useState<Tipo>(entradaInicial ? "credito" : "debito");
  const [outraConta, setOutraConta] = useState(entradaInicial);
  const [saidaLivre, setSaidaLivre] = useState(saidaInicial);
  const [entradaLivre, setEntradaLivre] = useState(entradaInicial);

  function confirmar() {
    if (!contaRenda) { onConfirmar(saidaLivre, entradaLivre); return; }
    onConfirmar(contaRenda.id, tipo === "credito" ? (outraConta || "") : "");
  }

  const outrasContas = subcontas.filter((s) => s.id !== contaRenda?.id);

  return createPortal(
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onFechar}>
      <div className="w-full max-w-md bg-superficie rounded-2xl shadow-xl p-5 space-y-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="text-lg">Marcar como pago</h2>
          <button type="button" onClick={onFechar} aria-label="Fechar" className="text-fraco hover:text-texto">
            <X size={20} />
          </button>
        </div>

        <p className="text-sm text-fraco">{descricao} · {brl(valor)}</p>

        {!contaRenda ? (
          <>
            <p className="text-xs text-fraco -mt-2">
              Você ainda não marcou uma conta de renda em Patrimônio (ícone de estrela): por enquanto, escolha
              livremente de onde saiu e/ou pra onde foi esse dinheiro.
            </p>
            <div>
              <label className="label">Débito: de onde sai</label>
              <SeletorSubconta subcontas={subcontas} value={saidaLivre} onChange={setSaidaLivre} rotulo="saida" />
            </div>
            <div>
              <label className="label">Crédito: pra onde vai</label>
              <SeletorSubconta subcontas={subcontas} value={entradaLivre} onChange={setEntradaLivre} rotulo="entrada" />
            </div>
          </>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label className={`rounded-xl border p-3 cursor-pointer transition ${
                tipo === "debito" ? "border-tinta bg-tinta/5" : "border-linha hover:bg-papel"}`}>
                <span className="flex items-center gap-2 text-sm font-medium whitespace-nowrap">
                  <input type="radio" name="tipo-pagamento" checked={tipo === "debito"}
                    onChange={() => setTipo("debito")} className="accent-[#10233A] shrink-0" />
                  Débito
                </span>
                <span className="text-xs text-fraco block mt-0.5">Gasto normal</span>
              </label>
              <label className={`rounded-xl border p-3 cursor-pointer transition ${
                tipo === "credito" ? "border-tinta bg-tinta/5" : "border-linha hover:bg-papel"}`}>
                <span className="flex items-center gap-2 text-sm font-medium whitespace-nowrap">
                  <input type="radio" name="tipo-pagamento" checked={tipo === "credito"}
                    onChange={() => setTipo("credito")} className="accent-[#10233A] shrink-0" />
                  Crédito
                </span>
                <span className="text-xs text-fraco block mt-0.5">Transferência/investimento</span>
              </label>
            </div>
            <p className="text-xs text-fraco -mt-2">Sai de {contaRenda.nome}.</p>

            <div>
              <label className="label">Conta</label>
              <SeletorSubconta subcontas={outrasContas} value={tipo === "credito" ? outraConta : ""}
                onChange={setOutraConta} disabled={tipo === "debito"} rotulo="entrada"
                placeholder={tipo === "debito" ? "Nenhuma" : "Selecionar conta..."} />
            </div>
          </>
        )}

        <div className="flex items-center gap-2">
          <button type="button" className="btn flex-1" onClick={confirmar} disabled={pendente}>
            {pendente ? "Salvando..." : "Confirmar pagamento"}
          </button>
          <button type="button" className="btn btn-claro" onClick={onFechar} disabled={pendente}>Cancelar</button>
        </div>
      </div>
    </div>,
    document.body
  );
}
