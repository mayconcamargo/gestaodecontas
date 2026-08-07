"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  LayoutDashboard, ListPlus, Tags, Repeat, Wallet, Calculator, FileText, Settings, LogOut,
} from "lucide-react";
import { sair } from "@/app/(app)/sessao";

const ITENS = [
  { href: "/dashboard", nome: "Dashboard", Icone: LayoutDashboard },
  { href: "/lancamentos", nome: "Lançamentos", Icone: ListPlus },
  { href: "/categorias", nome: "Categorias", Icone: Tags },
  { href: "/fixas", nome: "Contas fixas", Icone: Repeat },
  { href: "/renda", nome: "Renda", Icone: Wallet },
  { href: "/emprestimos", nome: "Empréstimos", Icone: Calculator },
  { href: "/notas-fiscais", nome: "Notas Fiscais", Icone: FileText },
  { href: "/configuracoes", nome: "Configurações", Icone: Settings },
];

export function BarraLateral({ email, itensOcultos = [] }: { email: string; itensOcultos?: string[] }) {
  const caminho = usePathname();
  const mes = useSearchParams().get("mes");
  const comMes = (href: string) => (mes ? `${href}?mes=${mes}` : href);
  const itens = ITENS.filter((i) => i.href === "/configuracoes" || !itensOcultos.includes(i.href));

  return (
    <aside className="lg:h-screen lg:sticky lg:top-0 bg-tinta text-white flex lg:flex-col gap-1 p-3 lg:p-5 overflow-x-auto">
      <Link href="/dashboard" className="hidden lg:block mb-6">
        <Image src="/logo-camfinx.png" alt="CamFinx" width={44} height={44} className="rounded-full" />
      </Link>

      <nav className="flex lg:flex-col gap-1 flex-1">
        {itens.map(({ href, nome, Icone }) => {
          const ativo = caminho.startsWith(href);
          return (
            <Link key={href} href={comMes(href)}
              className={`flex items-center gap-2.5 px-3 h-10 rounded-xl text-sm whitespace-nowrap transition
                ${ativo ? "bg-white text-tinta font-medium" : "text-white/70 hover:bg-white/10"}`}>
              <Icone size={17} aria-hidden />
              {nome}
            </Link>
          );
        })}
      </nav>

      <form action={sair} className="lg:pt-4 lg:border-t lg:border-white/10">
        <p className="hidden lg:block text-xs text-white/40 truncate mb-2">{email}</p>
        <button className="flex items-center gap-2.5 px-3 h-10 rounded-xl text-sm text-white/70 hover:bg-white/10 w-full">
          <LogOut size={17} aria-hidden /> Sair
        </button>
      </form>
    </aside>
  );
}
