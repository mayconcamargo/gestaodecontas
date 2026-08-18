"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  LayoutDashboard, ListPlus, Tags, Repeat, Wallet, Calculator, FileText, Settings,
  ChevronsLeft, ChevronsRight, LifeBuoy, Landmark, BookOpen,
} from "lucide-react";
import { SeloBeta } from "./SeloBeta";

const ITENS = [
  { href: "/dashboard", nome: "Dashboard", Icone: LayoutDashboard },
  { href: "/lancamentos", nome: "Lançamentos", Icone: ListPlus },
  { href: "/categorias", nome: "Categorias", Icone: Tags },
  { href: "/fixas", nome: "Contas fixas", Icone: Repeat },
  { href: "/renda", nome: "Renda", Icone: Wallet },
  { href: "/emprestimos", nome: "Empréstimos", Icone: Calculator },
  { href: "/notas-fiscais", nome: "Notas Fiscais", Icone: FileText },
  { href: "/patrimonio", nome: "Patrimônio", Icone: Landmark, beta: true },
  { href: "/configuracoes", nome: "Configurações", Icone: Settings },
];

export function BarraLateral({ itensOcultos = [], recolhido = false, aoAlternar }: {
  itensOcultos?: string[]; recolhido?: boolean; aoAlternar?: () => void;
}) {
  const caminho = usePathname();
  const mes = useSearchParams().get("mes");
  const comMes = (href: string) => (mes ? `${href}?mes=${mes}` : href);
  const itens = ITENS.filter((i) => i.href === "/configuracoes" || !itensOcultos.includes(i.href));

  return (
    <aside className="lg:mt-3 lg:h-[calc(100%-0.75rem)] lg:rounded-t-2xl bg-tinta text-white flex lg:flex-col gap-1 p-3 lg:p-5 overflow-x-auto lg:overflow-y-auto transition-[width]">
      <nav className="flex lg:flex-col gap-1 flex-1">
        {itens.map(({ href, nome, Icone, beta }) => {
          const ativo = caminho.startsWith(href);

          return (
            <Link key={href} href={comMes(href)} title={recolhido ? nome : undefined}
              className={`flex items-center gap-2.5 px-3 h-10 rounded-xl text-sm whitespace-nowrap transition
                ${recolhido ? "lg:justify-center lg:px-0" : ""}
                ${ativo ? "bg-white text-tinta font-medium" : "text-white/70 hover:bg-white/10"}`}>
              <Icone size={17} aria-hidden className="shrink-0" />
              <span className={`flex items-center gap-1.5 ${recolhido ? "lg:hidden" : ""}`}>
                {nome}
                {beta && <SeloBeta />}
              </span>
            </Link>
          );
        })}
      </nav>

      <div className="lg:pt-4 lg:mt-1 lg:border-t lg:border-white/10">
        <Link href="/ajuda" title={recolhido ? "Manual" : undefined}
          className={`flex items-center gap-2.5 px-3 h-10 rounded-xl text-sm whitespace-nowrap transition text-white/70 hover:bg-white/10 ${
            recolhido ? "lg:justify-center lg:px-0" : ""}`}>
          <BookOpen size={17} aria-hidden className="shrink-0" />
          <span className={recolhido ? "lg:hidden" : ""}>Manual</span>
        </Link>
        <Link href="/configuracoes?aba=suporte" title={recolhido ? "Suporte" : undefined}
          className={`flex items-center gap-2.5 px-3 h-10 rounded-xl text-sm whitespace-nowrap transition text-white/70 hover:bg-white/10 ${
            recolhido ? "lg:justify-center lg:px-0" : ""}`}>
          <LifeBuoy size={17} aria-hidden className="shrink-0" />
          <span className={recolhido ? "lg:hidden" : ""}>Suporte</span>
        </Link>
      </div>

      {aoAlternar && (
        <div className="lg:pt-4 lg:border-t lg:border-white/10">
          <button type="button" onClick={aoAlternar}
            aria-label={recolhido ? "Expandir barra lateral" : "Recolher barra lateral"}
            title={recolhido ? "Expandir barra lateral" : "Recolher barra lateral"}
            className={`hidden lg:flex items-center gap-2.5 px-3 h-10 rounded-xl text-sm text-white/70 hover:bg-white/10 w-full ${
              recolhido ? "justify-center px-0" : ""}`}>
            {recolhido ? <ChevronsRight size={17} aria-hidden /> : <ChevronsLeft size={17} aria-hidden />}
            <span className={recolhido ? "lg:hidden" : ""}>Recolher</span>
          </button>
        </div>
      )}
    </aside>
  );
}
