"use client";

import { useState, useTransition } from "react";
import { Pencil, Trash2, Star, Landmark, Coins, TrendingUp, PiggyBank, CircleDollarSign } from "lucide-react";
import { editarSubconta, excluirSubconta, analisarSaldoOfx, marcarContaRenda } from "@/app/(app)/patrimonio/acoes";
import { CampoArquivo } from "@/components/layout/CampoArquivo";
import { ROTULO_TIPO_SUBCONTA, type TipoSubconta, type SubcontaExterna } from "@/lib/types";
import { brl, dataBR, parseValor } from "@/lib/format";
import { useToast } from "@/components/layout/ToastProvider";

const ICONE_TIPO: Record<TipoSubconta, typeof Landmark> = {
  conta_corrente: Landmark,
  poupanca: Coins,
  investimento: TrendingUp,
  cofrinho: PiggyBank,
  outro: CircleDollarSign,
};

export function LinhaSubconta({ subconta, ehContaRenda }: { subconta: SubcontaExterna; ehContaRenda: boolean }) {
  const [editando, setEditando] = useState(false);
  const [nome, setNome] = useState(subconta.nome);
  const [tipo, setTipo] = useState(subconta.tipo);
  const [saldo, setSaldo] = useState(String(subconta.saldo));
  const [dataOfx, setDataOfx] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();
  const [importando, iniciarImportacao] = useTransition();
  const mostrarToast = useToast();
  const Icone = ICONE_TIPO[subconta.tipo];

  function cancelar() {
    setEditando(false);
    setNome(subconta.nome);
    setTipo(subconta.tipo);
    setSaldo(String(subconta.saldo));
    setDataOfx(null);
    setErro(null);
  }

  function importarDeOfx(arquivo: File | null) {
    if (!arquivo) return;
    setErro(null);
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

  function salvar() {
    setErro(null);
    if (!nome.trim()) { setErro("Campo obrigatório."); return; }
    if (!Number.isFinite(parseValor(saldo))) { setErro("Saldo inválido."); return; }

    iniciar(async () => {
      const r = await editarSubconta(subconta.id, { nome, tipo, saldo });
      if (r?.erro) { setErro(r.erro); return; }
      setEditando(false);
      mostrarToast("Subconta atualizada!");
    });
  }

  function excluir() {
    setErro(null);
    iniciar(async () => {
      const r = await excluirSubconta(subconta.id);
      if (r?.erro) { setErro(r.erro); return; }
      mostrarToast("Subconta excluída.");
    });
  }

  function alternarContaRenda() {
    setErro(null);
    iniciar(async () => {
      const r = await marcarContaRenda(ehContaRenda ? null : subconta.id);
      if (r?.erro) { setErro(r.erro); return; }
      mostrarToast(ehContaRenda ? "Não é mais a conta de renda." : "Marcada como sua conta de renda!");
    });
  }

  if (editando) {
    return (
      <li className="py-2.5 border-b border-linha/60 last:border-0 space-y-2">
        <div className="grid gap-2 sm:grid-cols-2">
          <input className="campo text-sm" value={nome} onChange={(e) => setNome(e.target.value)}
            aria-label={`Nome de ${subconta.nome}`} />
          <select className="campo text-sm" value={tipo} onChange={(e) => setTipo(e.target.value as TipoSubconta)}
            aria-label={`Tipo de ${subconta.nome}`}>
            {Object.entries(ROTULO_TIPO_SUBCONTA).map(([valor, rotulo]) => (
              <option key={valor} value={valor}>{rotulo}</option>
            ))}
          </select>
        </div>
        <div>
          <input className="campo text-sm" inputMode="decimal" value={saldo}
            onChange={(e) => { setSaldo(e.target.value); setDataOfx(null); }}
            aria-label={`Saldo de ${subconta.nome}`} />
          {dataOfx && <p className="text-xs text-prioridade mt-1">Saldo do extrato em {dataBR(dataOfx)}.</p>}
        </div>
        <CampoArquivo label="Importar saldo de .ofx" accept=".ofx" onChange={importarDeOfx} />
        {importando && <p className="text-xs text-fraco">Lendo o saldo do arquivo...</p>}
        <div className="flex items-center gap-2">
          <button type="button" className="btn h-8 text-xs" onClick={salvar} disabled={pendente}>
            {pendente ? "Salvando..." : "Salvar"}
          </button>
          <button type="button" className="btn btn-claro h-8 text-xs" onClick={cancelar}>Cancelar</button>
        </div>
        {erro && <p className="text-xs text-alerta">{erro}</p>}
      </li>
    );
  }

  return (
    <li className="flex items-center justify-between gap-2 py-2 border-b border-linha/60 last:border-0">
      <span className="flex items-center gap-2 text-sm min-w-0">
        <Icone size={15} className="text-fraco shrink-0" aria-hidden />
        <span className="truncate">{subconta.nome}</span>
        <span className="text-xs text-fraco shrink-0">· {ROTULO_TIPO_SUBCONTA[subconta.tipo]}</span>
        {ehContaRenda && (
          <span className="text-[10px] px-1.5 py-0.5 rounded border border-prioridade/40 text-prioridade shrink-0">Conta de renda</span>
        )}
      </span>
      <span className="flex items-center gap-3 shrink-0">
        <span className="num text-sm">{brl(subconta.saldo)}</span>
        <span className="flex items-center gap-1 relative">
          <button type="button" className={`btn btn-fantasma ${ehContaRenda ? "text-prioridade" : ""}`}
            aria-label={ehContaRenda ? `Desmarcar ${subconta.nome} como conta de renda` : `Marcar ${subconta.nome} como conta de renda`}
            onClick={alternarContaRenda} disabled={pendente}>
            <Star size={14} fill={ehContaRenda ? "currentColor" : "none"} />
          </button>
          <button type="button" className="btn btn-fantasma" aria-label={`Editar ${subconta.nome}`} onClick={() => setEditando(true)}>
            <Pencil size={14} />
          </button>
          <button type="button" className="btn btn-fantasma" aria-label={`Excluir ${subconta.nome}`} onClick={excluir} disabled={pendente}>
            <Trash2 size={14} />
          </button>
          {erro && (
            <span className="absolute right-0 top-full mt-1 z-10 w-52 text-xs text-alerta bg-superficie border border-linha rounded-lg p-2 shadow-sm">
              {erro}
            </span>
          )}
        </span>
      </span>
    </li>
  );
}
