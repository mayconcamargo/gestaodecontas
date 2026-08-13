"use client";

import { useEffect, useState } from "react";
import { BarraLateral } from "./BarraLateral";
import { MenuUsuario } from "./MenuUsuario";

const CHAVE_RECOLHIDO = "camfinx-menu-recolhido";

export function AppShell({ email, itensOcultos, children }: {
  email: string; itensOcultos: string[]; children: React.ReactNode;
}) {
  const [recolhido, setRecolhido] = useState(false);

  useEffect(() => {
    setRecolhido(localStorage.getItem(CHAVE_RECOLHIDO) === "true");
  }, []);

  function alternar() {
    setRecolhido((atual) => {
      const novo = !atual;
      localStorage.setItem(CHAVE_RECOLHIDO, String(novo));
      return novo;
    });
  }

  return (
    <div className={`min-h-screen lg:grid transition-[grid-template-columns] duration-200 ${
      recolhido ? "lg:grid-cols-[76px_1fr]" : "lg:grid-cols-[232px_1fr]"}`}>
      <BarraLateral itensOcultos={itensOcultos} recolhido={recolhido} aoAlternar={alternar} />
      <div className="flex flex-col min-h-screen">
        <div className="flex justify-end px-5 lg:px-8 pt-4">
          <MenuUsuario email={email} />
        </div>
        <main className="flex-1 p-5 lg:p-8 pt-2 max-w-[1600px] mx-auto w-full">{children}</main>
      </div>
    </div>
  );
}
