"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { FormAlterarSenha } from "./FormAlterarSenha";
import { SecaoModelo } from "./SecaoModelo";
import { FormMenuItens } from "./FormMenuItens";
import { FormSuporte } from "./FormSuporte";
import { sair } from "@/app/(app)/sessao";
import { dataBR } from "@/lib/format";
import type { Categoria, Config, MetaCategoria } from "@/lib/types";

type Aba = "perfil" | "modelos" | "menu" | "suporte";

const ABAS: { chave: Aba; nome: string }[] = [
  { chave: "perfil", nome: "Meu perfil" },
  { chave: "modelos", nome: "Modelos" },
  { chave: "menu", nome: "Menu" },
  { chave: "suporte", nome: "Suporte" },
];

export function AbasConfiguracoes({
  email, criadoEm, config, categorias, metas, renda, itensOcultos,
}: {
  email: string; criadoEm: string; config: Config;
  categorias: Categoria[]; metas: MetaCategoria[]; renda: number; itensOcultos: string[];
}) {
  const paramAba = useSearchParams().get("aba");
  const abaInicial = ABAS.some((a) => a.chave === paramAba) ? (paramAba as Aba) : "perfil";
  const [aba, setAba] = useState<Aba>(abaInicial);

  return (
    <div className="space-y-4">
      <div className="flex gap-1 border-b border-linha">
        {ABAS.map((a) => (
          <button key={a.chave} type="button" onClick={() => setAba(a.chave)}
            className={`px-4 h-10 text-sm border-b-2 -mb-px transition ${
              aba === a.chave ? "border-tinta text-texto font-medium" : "border-transparent text-fraco hover:text-texto"}`}>
            {a.nome}
          </button>
        ))}
      </div>

      {aba === "perfil" && (
        <div className="space-y-6">
          <section className="card flex items-center justify-between gap-4">
            <div>
              <p className="text-sm">{email}</p>
              <p className="text-xs text-fraco mt-0.5">Cadastrado em {dataBR(criadoEm.slice(0, 10))}</p>
            </div>
            <form action={sair}>
              <button className="btn btn-claro">Sair</button>
            </form>
          </section>

          <FormAlterarSenha email={email} />
        </div>
      )}

      {aba === "modelos" && (
        <SecaoModelo config={config} categorias={categorias} metas={metas} renda={renda} />
      )}

      {aba === "menu" && <FormMenuItens itensOcultos={itensOcultos} />}

      {aba === "suporte" && <FormSuporte email={email} />}
    </div>
  );
}
