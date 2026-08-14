"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check } from "lucide-react";
import { FormAlterarSenha } from "./FormAlterarSenha";
import { SecaoModelo } from "./SecaoModelo";
import { FormMenuItens } from "./FormMenuItens";
import { FormSuporte } from "./FormSuporte";
import { BotaoAssinar } from "./BotaoAssinar";
import { sair } from "@/app/(app)/sessao";
import { dataBR, brl } from "@/lib/format";
import { PRECOS, ROTULO_PLANO, type Assinatura, type Categoria, type Config, type MetaCategoria } from "@/lib/types";

const ROTULO_STATUS: Record<string, string> = {
  ativa: "Ativa",
  pendente: "Pagamento pendente",
  cancelada: "Cancelada",
  atrasada: "Pagamento atrasado",
};

function diasRestantes(iso: string | null): number {
  if (!iso) return 0;
  const ms = new Date(iso).getTime() - Date.now();
  return Math.max(0, Math.ceil(ms / (1000 * 60 * 60 * 24)));
}

type Aba = "perfil" | "modelos" | "menu" | "suporte";

const ABAS: { chave: Aba; nome: string }[] = [
  { chave: "perfil", nome: "Meu perfil" },
  { chave: "modelos", nome: "Modelos" },
  { chave: "menu", nome: "Menu" },
  { chave: "suporte", nome: "Suporte" },
];

export function AbasConfiguracoes({
  email, criadoEm, assinatura, config, categorias, metas, renda, itensOcultos,
}: {
  email: string; criadoEm: string; assinatura: Assinatura; config: Config;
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

          <section className="card">
            <div className="flex items-center justify-between gap-4 mb-1">
              <h2 className="text-base">Plano</h2>
              <span className={`text-xs px-2 py-1 rounded-lg border ${
                assinatura.plano !== "trial" ? "border-prioridade/40 text-prioridade" : "border-linha text-fraco"}`}>
                {ROTULO_PLANO[assinatura.plano]} · {
                  assinatura.plano === "trial"
                    ? `${diasRestantes(assinatura.trial_termina_em)} dias restantes`
                    : ROTULO_STATUS[assinatura.status]
                }
              </span>
            </div>

            {assinatura.plano !== "trial" ? (
              <p className="text-sm text-fraco mt-2">
                Seu plano {ROTULO_PLANO[assinatura.plano].toLowerCase()} está {ROTULO_STATUS[assinatura.status].toLowerCase()}
                {assinatura.proximo_vencimento && assinatura.status === "ativa"
                  ? ` · próxima cobrança em ${dataBR(assinatura.proximo_vencimento.slice(0, 10))}`
                  : ""}.
              </p>
            ) : (
              <>
                <p className="text-sm text-fraco mt-2 mb-4">
                  Você está no período grátis de {diasRestantes(assinatura.trial_termina_em)} dias. Assine agora e garanta o preço promocional.
                </p>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="rounded-xl border border-linha p-4">
                    <span className="text-[10px] font-medium tracking-wide uppercase text-fraco">Mensal</span>
                    <p className="text-sm mt-1 mb-3">Cobrança recorrente todo mês</p>
                    <p className="text-xs text-fraco line-through">{brl(PRECOS.mensal.tabela)}</p>
                    <p className="text-2xl">{brl(PRECOS.mensal.promocional)}</p>
                    <div className="mt-3">
                      <BotaoAssinar periodo="mensal" rotulo="Assinar mensal" />
                    </div>
                  </div>
                  <div className="rounded-xl border-2 border-prioridade/50 p-4 relative overflow-hidden">
                    <span className="absolute right-3 top-3 text-[10px] font-semibold tracking-wide uppercase text-prioridade bg-prioridade/10 px-2 py-0.5 rounded-full">
                      Recomendado
                    </span>
                    <span className="text-[10px] font-medium tracking-wide uppercase text-prioridade">Anual</span>
                    <p className="text-sm mt-1 mb-3">Cobrança recorrente uma vez por ano</p>
                    <p className="text-xs text-fraco line-through">{brl(PRECOS.anual.tabela)}</p>
                    <p className="text-2xl">{brl(PRECOS.anual.promocional)}</p>
                    <div className="mt-3">
                      <BotaoAssinar periodo="anual" rotulo="Assinar anual" />
                    </div>
                  </div>
                </div>
                <ul className="text-xs text-fraco mt-4 space-y-1.5">
                  <li className="flex items-center gap-1.5">
                    <Check size={13} className="text-prioridade shrink-0" />
                    Lançamentos e categorias sem limite
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Check size={13} className="text-prioridade shrink-0" />
                    Evolução mensal e por categorias
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Check size={13} className="text-prioridade shrink-0" />
                    Contas fixas automatizadas, empréstimos e notas fiscais
                  </li>
                </ul>
              </>
            )}
          </section>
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
