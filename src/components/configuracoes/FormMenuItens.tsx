"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LayoutDashboard, ListPlus, Tags, Repeat, Wallet, Calculator, FileText, Landmark } from "lucide-react";
import { salvarMenuItens } from "@/app/(app)/configuracoes/acoes";
import { useToast } from "@/components/layout/ToastProvider";

const ITENS = [
  { href: "/dashboard", nome: "Dashboard", Icone: LayoutDashboard },
  { href: "/lancamentos", nome: "Lançamentos", Icone: ListPlus },
  { href: "/categorias", nome: "Categorias", Icone: Tags },
  { href: "/fixas", nome: "Contas fixas", Icone: Repeat },
  { href: "/renda", nome: "Renda", Icone: Wallet },
  { href: "/emprestimos", nome: "Empréstimos", Icone: Calculator },
  { href: "/notas-fiscais", nome: "Notas Fiscais", Icone: FileText },
  { href: "/patrimonio", nome: "Patrimônio", Icone: Landmark },
];

export function FormMenuItens({ itensOcultos }: { itensOcultos: string[] }) {
  const router = useRouter();
  const [ocultos, setOcultos] = useState<Set<string>>(new Set(itensOcultos));
  const [msg, setMsg] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [salvando, iniciar] = useTransition();
  const mostrarToast = useToast();

  function alternar(href: string) {
    setMsg(null);
    setOcultos((atual) => {
      const novo = new Set(atual);
      if (novo.has(href)) novo.delete(href); else novo.add(href);
      return novo;
    });
  }

  function salvar() {
    setMsg(null);
    iniciar(async () => {
      const r = await salvarMenuItens([...ocultos]);
      if (r?.erro) { setMsg({ tipo: "erro", texto: r.erro }); return; }
      mostrarToast("Menu atualizado.");
      router.refresh();
    });
  }

  return (
    <section className="card space-y-1">
      <div className="mb-3">
        <h2 className="text-base">Menu lateral</h2>
        <p className="text-sm text-fraco mt-1">Escolha quais itens exibir no menu. Configurações continua sempre visível.</p>
      </div>

      {ITENS.map(({ href, nome, Icone }) => {
        const visivel = !ocultos.has(href);
        return (
          <div key={href} className="flex items-center justify-between gap-3 py-2.5 border-b border-linha/60 last:border-0">
            <span className="flex items-center gap-2.5 text-sm">
              <Icone size={17} className="text-fraco" aria-hidden />
              {nome}
            </span>
            <button type="button" role="switch" aria-checked={visivel} aria-label={`Mostrar ${nome} no menu`}
              onClick={() => alternar(href)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition shrink-0 ${
                visivel ? "bg-tinta" : "bg-linha"}`}>
              <span className={`inline-block size-4 transform rounded-full bg-white transition ${
                visivel ? "translate-x-6" : "translate-x-1"}`} />
            </button>
          </div>
        );
      })}

      <div className="flex items-center gap-3 pt-4">
        <button type="button" className="btn" onClick={salvar} disabled={salvando}>
          {salvando ? "Salvando..." : "Salvar"}
        </button>
        {msg && (
          <span className={`text-sm ${msg.tipo === "ok" ? "text-prioridade" : "text-alerta"}`}>{msg.texto}</span>
        )}
      </div>
    </section>
  );
}
