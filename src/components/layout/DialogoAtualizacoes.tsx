"use client";

import { Bell, Code2, Database, Palette, ShieldCheck, X } from "lucide-react";
import type { Atualizacao, CategoriaAtualizacao } from "@/lib/atualizacoes";

const CATEGORIAS: Record<CategoriaAtualizacao, { Icone: typeof Bell; cor: string }> = {
  "banco-de-dados": { Icone: Database, cor: "bg-emerald-100 text-emerald-700" },
  seguranca: { Icone: ShieldCheck, cor: "bg-blue-100 text-blue-700" },
  api: { Icone: Code2, cor: "bg-emerald-100 text-emerald-700" },
  interface: { Icone: Palette, cor: "bg-blue-100 text-blue-700" },
};

function formatarData(data: string) {
  return new Date(`${data}T00:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
}

export function DialogoAtualizacoes({ titulo, itens, aberto, carregando, onFechar, onConfirmar }: {
  titulo: string;
  itens: Atualizacao[];
  aberto: boolean;
  carregando?: boolean;
  onFechar: () => void;
  onConfirmar?: () => void;
}) {
  if (!aberto) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onFechar}>
      <div className="w-full max-w-lg bg-superficie rounded-2xl shadow-xl overflow-hidden max-h-[85vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 h-16 border-b border-linha shrink-0">
          <div className="flex items-center gap-2.5">
            <Bell size={19} className="text-texto" aria-hidden />
            <h2 className="text-lg">{titulo}</h2>
          </div>
          <button type="button" onClick={onFechar} aria-label="Fechar" className="text-fraco hover:text-texto">
            <X size={20} />
          </button>
        </div>

        <div className="overflow-y-auto divide-y divide-linha">
          {itens.length === 0 && (
            <p className="px-5 py-8 text-center text-sm text-fraco">Nenhuma novidade por aqui ainda.</p>
          )}
          {itens.map((item) => {
            const { Icone, cor } = CATEGORIAS[item.categoria];
            return (
              <div key={`${item.data}-${item.titulo}`} className="flex gap-3 px-5 py-4">
                <div className={`size-9 rounded-lg flex items-center justify-center shrink-0 ${cor}`}>
                  <Icone size={17} aria-hidden />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="font-medium">{item.titulo}</p>
                    <span className="text-xs text-fraco shrink-0">{formatarData(item.data)}</span>
                  </div>
                  <p className="text-sm text-fraco mt-0.5">{item.descricao}</p>
                </div>
              </div>
            );
          })}
        </div>

        {onConfirmar && (
          <div className="flex gap-2 p-4 border-t border-linha shrink-0">
            <button type="button" onClick={onConfirmar} disabled={carregando}
              className="flex-1 h-10 rounded-xl bg-tinta text-white text-sm font-medium hover:opacity-90 transition disabled:opacity-60">
              Confirmar leitura
            </button>
            <button type="button" onClick={onFechar}
              className="flex-1 h-10 rounded-xl border border-linha text-sm text-texto hover:bg-papel transition">
              Fechar
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
