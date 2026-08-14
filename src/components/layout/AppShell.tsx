"use client";

import { useEffect, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { confirmarLeituraAtualizacoes } from "@/app/(app)/configuracoes/acoes";
import { ATUALIZACOES } from "@/lib/atualizacoes";
import { BarraLateral } from "./BarraLateral";
import { DialogoAtualizacoes } from "./DialogoAtualizacoes";
import { MenuUsuario } from "./MenuUsuario";
import { SinoAtualizacoes } from "./SinoAtualizacoes";
import { useToast } from "./ToastProvider";

const CHAVE_RECOLHIDO = "camfinx-menu-recolhido";

export function AppShell({ email, itensOcultos, atualizacoesVistasEm, children }: {
  email: string; itensOcultos: string[]; atualizacoesVistasEm: string | null; children: React.ReactNode;
}) {
  const [recolhido, setRecolhido] = useState(false);
  const [dialogoNovidadesAberto, setDialogoNovidadesAberto] = useState(false);
  const [historicoAberto, setHistoricoAberto] = useState(false);
  const [pendente, iniciar] = useTransition();
  const mostrar = useToast();

  const naoVistas = ATUALIZACOES.filter(
    (a) => !atualizacoesVistasEm || new Date(a.data) > new Date(atualizacoesVistasEm)
  );

  useEffect(() => {
    setRecolhido(localStorage.getItem(CHAVE_RECOLHIDO) === "true");
    if (naoVistas.length > 0) setDialogoNovidadesAberto(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function alternar() {
    setRecolhido((atual) => {
      const novo = !atual;
      localStorage.setItem(CHAVE_RECOLHIDO, String(novo));
      return novo;
    });
  }

  function confirmarLeitura() {
    iniciar(async () => {
      const resultado = await confirmarLeituraAtualizacoes();
      if (resultado?.erro) { mostrar(resultado.erro, "erro"); return; }
      mostrar("Novidades confirmadas.");
      setDialogoNovidadesAberto(false);
    });
  }

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-papel lg:overflow-hidden">
      <header className="flex items-center justify-between gap-4 h-16 px-5 lg:px-8 bg-tinta text-white shrink-0">
        <Link href="/dashboard" className="flex items-center gap-3 min-w-0">
          <Image src="/logo-camfinx.png" alt="CamFinx" width={36} height={36} className="rounded-full shrink-0" />
          <span className="flex flex-wrap items-baseline gap-x-2 min-w-0">
            <span className="font-display text-lg leading-tight">CamFinx</span>
            <span className="text-white/50 font-sans text-sm font-normal leading-tight">Gestão de finanças pessoais</span>
          </span>
        </Link>
        <div className="flex items-center gap-3 shrink-0">
          <SinoAtualizacoes qtdNaoVistas={naoVistas.length} onClick={() => setHistoricoAberto(true)} />
          <MenuUsuario email={email} />
        </div>
      </header>

      <div className={`flex-1 lg:grid lg:min-h-0 transition-[grid-template-columns] duration-200 ${
        recolhido ? "lg:grid-cols-[76px_1fr]" : "lg:grid-cols-[232px_1fr]"}`}>
        <BarraLateral itensOcultos={itensOcultos} recolhido={recolhido} aoAlternar={alternar} />
        <main className="p-5 lg:p-8 max-w-[1920px] mx-auto w-full lg:h-full lg:overflow-y-auto">{children}</main>
      </div>

      <DialogoAtualizacoes titulo="Últimas atualizações" itens={naoVistas} aberto={dialogoNovidadesAberto}
        carregando={pendente} onFechar={() => setDialogoNovidadesAberto(false)} onConfirmar={confirmarLeitura} />
      <DialogoAtualizacoes titulo="Todas as atualizações" itens={ATUALIZACOES} aberto={historicoAberto}
        onFechar={() => setHistoricoAberto(false)} />
    </div>
  );
}
