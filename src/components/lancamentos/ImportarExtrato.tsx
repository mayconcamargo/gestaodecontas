"use client";

import { useState, useTransition } from "react";
import { Upload, Check } from "lucide-react";
import { analisarExtrato, importarLancamentos, type TransacaoParaRevisao } from "@/app/(app)/lancamentos/importar/acoes";
import { BUCKETS, ROTULO_BUCKET, type Categoria, type SubcontaExterna } from "@/lib/types";
import { brl, dataBR } from "@/lib/format";
import { CampoArquivo } from "@/components/layout/CampoArquivo";
import { SeletorSubconta } from "@/components/patrimonio/SeletorSubconta";
import { useToast } from "@/components/layout/ToastProvider";

type LinhaRevisao = TransacaoParaRevisao & { incluir: boolean; categoriaId: string; pago: boolean };

export function ImportarExtrato({ categorias, subcontas, bloquearPadrao }: {
  categorias: Categoria[]; subcontas: SubcontaExterna[]; bloquearPadrao: boolean;
}) {
  const [fase, setFase] = useState<"upload" | "revisao" | "concluido">("upload");
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [linhas, setLinhas] = useState<LinhaRevisao[]>([]);
  const [subcontaSaidaId, setSubcontaSaidaId] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [resumoImportacao, setResumoImportacao] = useState<number | null>(null);
  const [pendente, iniciar] = useTransition();
  const mostrarToast = useToast();

  function analisar() {
    setErro(null);
    if (!arquivo) { setErro("Selecione um arquivo primeiro."); return; }

    const formData = new FormData();
    formData.set("arquivo", arquivo);

    iniciar(async () => {
      const r = await analisarExtrato(formData);
      if (r?.erro) { setErro(r.erro); return; }
      setLinhas(
        (r.transacoes ?? []).map((t) => ({ ...t, incluir: !t.jaImportado, categoriaId: "", pago: true }))
      );
      setFase("revisao");
    });
  }

  function atualizarLinha(i: number, campo: keyof LinhaRevisao, valor: string | boolean) {
    setLinhas((ls) => ls.map((l, idx) => (idx === i ? { ...l, [campo]: valor } : l)));
  }

  function confirmar() {
    setErro(null);
    const itens = linhas
      .filter((l) => l.incluir)
      .map((l) => ({
        data: l.data, descricao: l.descricao, valor: l.valor,
        categoria_id: l.categoriaId, fitid: l.fitid, pago: l.pago,
      }));

    if (!itens.length) { setErro("Marque pelo menos uma transação pra importar."); return; }
    if (itens.some((i) => !i.categoria_id)) { setErro("Toda transação marcada precisa de uma categoria escolhida."); return; }

    iniciar(async () => {
      const r = await importarLancamentos(itens, subcontaSaidaId || null);
      if (r?.erro) { setErro(r.erro); return; }
      setResumoImportacao(r.ok ?? 0);
      setFase("concluido");
      mostrarToast(`${r.ok ?? 0} lançamento(s) importado(s)!`);
    });
  }

  function recomecar() {
    setFase("upload");
    setArquivo(null);
    setLinhas([]);
    setSubcontaSaidaId("");
    setErro(null);
    setResumoImportacao(null);
  }

  if (fase === "concluido") {
    return (
      <section className="card text-center py-12">
        <Check className="mx-auto text-prioridade" size={28} />
        <p className="text-lg mt-3">{resumoImportacao} lançamento(s) importado(s) com sucesso.</p>
        <button type="button" className="btn btn-claro mt-4" onClick={recomecar}>Importar outro arquivo</button>
      </section>
    );
  }

  if (fase === "upload") {
    return (
      <section className="card">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-64">
            <label className="label" htmlFor="arquivo-extrato">Arquivo (.ofx ou .csv)</label>
            <CampoArquivo id="arquivo-extrato" label="Escolher arquivo" accept=".ofx,.csv" onChange={setArquivo} />
          </div>
          <button type="button" className="btn" onClick={analisar} disabled={pendente}>
            <Upload size={16} /> {pendente ? "Analisando..." : "Analisar arquivo"}
          </button>
        </div>
        {erro && <p className="text-sm text-alerta mt-3">{erro}</p>}
      </section>
    );
  }

  const totalIncluidos = linhas.filter((l) => l.incluir).length;

  return (
    <section className="card">
      <h2 className="text-xl mb-1">Revisar transações</h2>
      <div className="mb-4 max-w-xs">
        <label className="label" htmlFor="subconta-extrato">Débito (opcional; vale pro extrato inteiro)</label>
        <SeletorSubconta id="subconta-extrato" subcontas={subcontas} value={subcontaSaidaId}
          onChange={setSubcontaSaidaId} rotulo="saida" />
      </div>

      <div className="hidden md:grid gap-2 md:grid-cols-[24px_100px_1fr_110px_88px_200px] mb-1">
        <span />
        <span className="label mb-0">Data</span>
        <span className="label mb-0">Descrição</span>
        <span className="label mb-0 text-right">Valor</span>
        <span className="label mb-0">Situação</span>
        <span className="label mb-0">Categoria</span>
      </div>

      <div className="space-y-2">
        {linhas.map((l, i) => (
          <div key={i}
            className={`grid gap-2 items-center grid-cols-[24px_1fr] md:grid-cols-[24px_100px_1fr_110px_88px_200px] ${l.jaImportado ? "opacity-50" : ""}`}>
            <input type="checkbox" checked={l.incluir} disabled={l.jaImportado}
              onChange={(e) => atualizarLinha(i, "incluir", e.target.checked)}
              aria-label={`Incluir ${l.descricao}`} />
            <span className="num text-xs text-fraco">{dataBR(l.data)}</span>
            <div className="col-span-2 md:col-span-1">
              <input className="campo" value={l.descricao} disabled={l.jaImportado}
                onChange={(e) => atualizarLinha(i, "descricao", e.target.value)}
                aria-label="Descrição" />
              {l.jaImportado && <p className="text-xs text-fraco mt-0.5">Já importado antes</p>}
            </div>
            <span className="num text-sm text-right col-span-2 md:col-span-1">{brl(l.valor)}</span>
            <button type="button" disabled={l.jaImportado || !l.incluir}
              className={`text-xs px-2 py-1 rounded-lg border w-fit disabled:opacity-50 col-span-2 md:col-span-1 ${
                l.pago ? "border-prioridade/40 text-prioridade" : "border-linha text-fraco"}`}
              onClick={() => atualizarLinha(i, "pago", !l.pago)}
              aria-label="Situação">
              {l.pago ? "Pago" : "A pagar"}
            </button>
            <select className="campo col-span-2 md:col-span-1" value={l.categoriaId} disabled={l.jaImportado || !l.incluir}
              onChange={(e) => atualizarLinha(i, "categoriaId", e.target.value)}
              aria-label="Categoria">
              <option value="">Categoria...</option>
              {BUCKETS.map((b) => (
                <optgroup key={b} label={ROTULO_BUCKET[b]}>
                  {categorias.filter((c) => c.bucket === b).map((c) => (
                    <option key={c.id} value={c.id} disabled={bloquearPadrao && c.padrao}>
                      {c.nome}{bloquearPadrao && c.padrao ? " 🔒 Pro" : ""}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2 items-center justify-between mt-4">
        <div className="flex flex-wrap gap-2 items-center">
          <button type="button" className="btn" onClick={confirmar} disabled={pendente || totalIncluidos === 0}>
            {pendente ? "Importando..." : "Confirmar importação"}
          </button>
          <button type="button" className="btn btn-claro" onClick={recomecar}>Cancelar</button>
        </div>
        <span className="text-sm text-fraco">{totalIncluidos} de {linhas.length} selecionada(s)</span>
      </div>
      {erro && <p className="text-sm text-alerta mt-3">{erro}</p>}
    </section>
  );
}
