"use client";

import { useState, useTransition } from "react";
import { Check } from "lucide-react";
import { salvarModeloOrcamento } from "@/app/(app)/configuracoes/acoes";
import { FormPercentuais } from "./FormPercentuais";
import { FormMetasCategoria } from "./FormMetasCategoria";
import { SeloBeta } from "@/components/layout/SeloBeta";
import { useToast } from "@/components/layout/ToastProvider";
import { ROTULO_MODELO, type Categoria, type Config, type MetaCategoria, type ModeloOrcamento } from "@/lib/types";

const MODELOS: ModeloOrcamento[] = ["50-30-20", "base-zero"];

export function SecaoModelo({ config, categorias, metas, renda }: {
  config: Config; categorias: Categoria[]; metas: MetaCategoria[]; renda: number;
}) {
  const [modelo, setModelo] = useState<ModeloOrcamento>(config.modelo_orcamento);
  const [, iniciar] = useTransition();
  const mostrarToast = useToast();

  function escolher(novo: ModeloOrcamento) {
    if (novo === modelo) return;
    setModelo(novo);
    iniciar(async () => {
      await salvarModeloOrcamento(novo);
      mostrarToast(`Modelo alterado para ${ROTULO_MODELO[novo].nome}!`);
    });
  }

  return (
    <div className="space-y-4">
      <div className="grid sm:grid-cols-2 gap-3">
        {MODELOS.map((m) => {
          const ativo = modelo === m;
          const info = ROTULO_MODELO[m];
          return (
            <button key={m} type="button" onClick={() => escolher(m)} aria-pressed={ativo}
              className={`text-left rounded-xl border p-4 transition ${
                ativo ? "border-tinta ring-1 ring-tinta" : "border-linha hover:border-tinta/40"}`}>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="flex items-center gap-1.5">
                  <span className="text-sm font-medium">{info.nome}</span>
                  {m === "base-zero" && <SeloBeta />}
                </span>
                {ativo && (
                  <span className="inline-flex items-center justify-center size-5 rounded-full bg-tinta text-white shrink-0">
                    <Check size={12} />
                  </span>
                )}
              </div>
              <p className="text-xs text-fraco">{info.descricao}</p>
            </button>
          );
        })}
      </div>

      <div className="space-y-2">
        <p className="rotulo">Método 50/30/20</p>
        <FormPercentuais config={config} disabled={modelo !== "50-30-20"} />
      </div>

      <div className="space-y-2">
        <p className="rotulo flex items-center gap-1.5">
          Orçamento Base Zero <SeloBeta />
        </p>
        <FormMetasCategoria categorias={categorias} metas={metas} renda={renda} disabled={modelo !== "base-zero"} />
      </div>
    </div>
  );
}
