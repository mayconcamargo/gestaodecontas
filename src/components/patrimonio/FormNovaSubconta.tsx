"use client";

import { useState, useTransition } from "react";
import { criarSubconta, analisarSaldoOfx } from "@/app/(app)/patrimonio/acoes";
import { CampoArquivo } from "@/components/layout/CampoArquivo";
import { ROTULO_TIPO_SUBCONTA, type TipoSubconta } from "@/lib/types";
import { dataBR } from "@/lib/format";
import { useToast } from "@/components/layout/ToastProvider";

export function FormNovaSubconta({ contaId, onFechar }: { contaId: string; onFechar: () => void }) {
  const [nome, setNome] = useState("");
  const [tipo, setTipo] = useState<TipoSubconta>("conta_corrente");
  const [saldo, setSaldo] = useState("");
  const [dataOfx, setDataOfx] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, iniciar] = useTransition();
  const [importando, iniciarImportacao] = useTransition();
  const mostrarToast = useToast();

  function importarDeOfx(arquivo: File | null) {
    if (!arquivo) return;
    setErro(null);
    setDataOfx(null);

    const formData = new FormData();
    formData.set("arquivo", arquivo);

    iniciarImportacao(async () => {
      const r = await analisarSaldoOfx(formData);
      if (r?.erro || r.saldo === undefined) { setErro(r?.erro ?? "Não foi possível ler o saldo."); return; }
      setSaldo(r.saldo.toFixed(2).replace(".", ","));
      setDataOfx(r.dataEm ?? null);
      mostrarToast("Saldo lido do extrato: confira antes de salvar.");
    });
  }

  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro(null);
    if (!nome.trim()) { setErro("Informe o nome da subconta."); return; }

    const formData = new FormData();
    formData.set("nome", nome);
    formData.set("tipo", tipo);
    formData.set("saldo", saldo || "0");

    iniciar(async () => {
      const r = await criarSubconta(contaId, formData);
      if (r?.erro) { setErro(r.erro); return; }
      mostrarToast("Subconta criada!");
      onFechar();
    });
  }

  return (
    <form onSubmit={enviar} className="rounded-xl border border-linha p-3 space-y-3 bg-papel">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor={`subconta-nome-${contaId}`}>Nome *</label>
          <input id={`subconta-nome-${contaId}`} className="campo" value={nome}
            onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Conta corrente, CDB, Viagem" />
        </div>
        <div>
          <label className="label" htmlFor={`subconta-tipo-${contaId}`}>Tipo</label>
          <select id={`subconta-tipo-${contaId}`} className="campo" value={tipo}
            onChange={(e) => setTipo(e.target.value as TipoSubconta)}>
            {Object.entries(ROTULO_TIPO_SUBCONTA).map(([valor, rotulo]) => (
              <option key={valor} value={valor}>{rotulo}</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="label" htmlFor={`subconta-saldo-${contaId}`}>Saldo atual</label>
        <input id={`subconta-saldo-${contaId}`} className="campo" inputMode="decimal" placeholder="0,00"
          value={saldo} onChange={(e) => { setSaldo(e.target.value); setDataOfx(null); }} />
        {dataOfx && <p className="text-xs text-prioridade mt-1">Saldo do extrato em {dataBR(dataOfx)}.</p>}
      </div>

      <div>
        <p className="label mb-1.5">Ou importar saldo de um extrato (opcional)</p>
        <CampoArquivo label="Escolher arquivo .ofx" accept=".ofx" onChange={importarDeOfx} />
        {importando && <p className="text-xs text-fraco mt-1">Lendo o saldo do arquivo...</p>}
      </div>

      <div className="flex items-center gap-2">
        <button className="btn h-9 text-xs" disabled={salvando}>
          {salvando ? "Salvando..." : "Criar subconta"}
        </button>
        <button type="button" className="btn btn-claro h-9 text-xs" onClick={onFechar}>Cancelar</button>
      </div>
      {erro && <p className="text-xs text-alerta">{erro}</p>}
    </form>
  );
}
