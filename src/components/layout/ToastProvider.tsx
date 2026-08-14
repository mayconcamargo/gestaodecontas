"use client";

import { createContext, useCallback, useContext, useState } from "react";
import { Check, AlertCircle, X } from "lucide-react";

type TipoToast = "sucesso" | "erro";
type Toast = { id: number; mensagem: string; tipo: TipoToast };

const ToastContext = createContext<((mensagem: string, tipo?: TipoToast) => void) | null>(null);

let proximoId = 0;

/**
 * Notificação global (topo/centro da tela) pra confirmar qualquer
 * cadastro/edição/remoção — sem isso, ações como "Gerar contas do mês" ou
 * excluir um lançamento não davam nenhum retorno visual de que funcionaram.
 */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const mostrarToast = useCallback((mensagem: string, tipo: TipoToast = "sucesso") => {
    const id = proximoId++;
    setToasts((ts) => [...ts, { id, mensagem, tipo }]);
    setTimeout(() => setToasts((ts) => ts.filter((t) => t.id !== id)), 4000);
  }, []);

  const remover = (id: number) => setToasts((ts) => ts.filter((t) => t.id !== id));

  return (
    <ToastContext.Provider value={mostrarToast}>
      {children}
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 items-center pointer-events-none px-4">
        {toasts.map((t) => (
          <div key={t.id} role="status"
            className={`pointer-events-auto flex items-center gap-2.5 bg-superficie rounded-xl shadow-lg border-l-4 pl-3 pr-2 py-2.5 text-sm max-w-sm ${
              t.tipo === "sucesso" ? "border-prioridade" : "border-alerta"}`}>
            {t.tipo === "sucesso" ? (
              <span className="shrink-0 size-5 rounded-full bg-prioridade text-white flex items-center justify-center">
                <Check size={12} />
              </span>
            ) : (
              <AlertCircle size={18} className="text-alerta shrink-0" />
            )}
            <span className="text-texto">{t.mensagem}</span>
            <button type="button" onClick={() => remover(t.id)} aria-label="Fechar"
              className="text-fraco hover:text-texto ml-1 shrink-0">
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast precisa estar dentro de <ToastProvider>.");
  return ctx;
}
