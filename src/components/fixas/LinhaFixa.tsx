"use client";

import { useState, useTransition } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { editarFixa, alternarFixa, excluirFixa } from "@/app/(app)/fixas/acoes";
import { agruparCategoriasParaSelect, COR_BUCKET, type Categoria, type DespesaFixa } from "@/lib/types";
import { brl, competenciaAtual, excedeuUltimaParcela, parcelaDoMes, parseValor } from "@/lib/format";
import { useToast } from "@/components/layout/ToastProvider";
import { Select } from "@/components/ui/Select";

export function LinhaFixa({ fixa, categorias, bloquearPadrao, mes, ocorrenciasGeradas }: {
  fixa: DespesaFixa; categorias: Categoria[]; bloquearPadrao: boolean; mes: string; ocorrenciasGeradas: number;
}) {
  const [editando, setEditando] = useState(false);
  const [descricao, setDescricao] = useState(fixa.descricao);
  const [valor, setValor] = useState(String(fixa.valor).replace(".", ","));
  const [dia, setDia] = useState(String(fixa.dia_vencimento));
  const [categoriaId, setCategoriaId] = useState(fixa.categoria_id);
  const [parcelado, setParcelado] = useState(fixa.parcelas_total != null);
  const [parcelasTotal, setParcelasTotal] = useState(fixa.parcelas_total ? String(fixa.parcelas_total) : "");
  const [parcelasInicial, setParcelasInicial] = useState(String(fixa.parcelas_inicial || 1));
  const [parcelasMesInicio, setParcelasMesInicio] = useState(fixa.parcelas_mes_inicio?.slice(0, 7) ?? competenciaAtual());
  const [limitado, setLimitado] = useState(fixa.limite_ocorrencias != null);
  const [limiteOcorrencias, setLimiteOcorrencias] = useState(fixa.limite_ocorrencias ? String(fixa.limite_ocorrencias) : "");
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();
  const mostrarToast = useToast();

  function aoMarcarParcelado(v: boolean) {
    setParcelado(v);
    if (v) setLimitado(false);
  }
  function aoMarcarLimitado(v: boolean) {
    setLimitado(v);
    if (v) setParcelado(false);
  }

  function cancelar() {
    setEditando(false);
    setDescricao(fixa.descricao);
    setValor(String(fixa.valor).replace(".", ","));
    setDia(String(fixa.dia_vencimento));
    setCategoriaId(fixa.categoria_id);
    setParcelado(fixa.parcelas_total != null);
    setParcelasTotal(fixa.parcelas_total ? String(fixa.parcelas_total) : "");
    setParcelasInicial(String(fixa.parcelas_inicial || 1));
    setParcelasMesInicio(fixa.parcelas_mes_inicio?.slice(0, 7) ?? competenciaAtual());
    setLimitado(fixa.limite_ocorrencias != null);
    setLimiteOcorrencias(fixa.limite_ocorrencias ? String(fixa.limite_ocorrencias) : "");
    setErro(null);
  }

  function salvar() {
    setErro(null);
    const valorNum = parseValor(valor);
    if (!descricao.trim() || !(valorNum >= 0) || !categoriaId) {
      setErro("Preencha descrição, valor e categoria.");
      return;
    }
    if (parcelado && !parcelasTotal.trim()) {
      setErro("Informe o total de parcelas.");
      return;
    }
    if (limitado && !limiteOcorrencias.trim()) {
      setErro("Informe a quantidade de meses do contrato.");
      return;
    }
    iniciar(async () => {
      const r = await editarFixa(fixa.id, {
        descricao, valor: valorNum, dia_vencimento: Number(dia), categoria_id: categoriaId,
        parcelas_total: parcelado ? Number(parcelasTotal) : null,
        parcelas_inicial: parcelado ? Number(parcelasInicial || 1) : 1,
        parcelas_mes_inicio: parcelado ? `${parcelasMesInicio}-01` : null,
        limite_ocorrencias: limitado ? Number(limiteOcorrencias) : null,
      });
      if (r?.erro) { setErro(r.erro); return; }
      setEditando(false);
      mostrarToast("Conta fixa atualizada!");
    });
  }

  function alternar() {
    iniciar(async () => {
      const r = await alternarFixa(fixa.id, !fixa.ativo);
      if (r?.erro) { mostrarToast(r.erro, "erro"); return; }
      mostrarToast(fixa.ativo ? "Conta fixa pausada." : "Conta fixa reativada!");
    });
  }

  function excluir() {
    iniciar(async () => {
      const r = await excluirFixa(fixa.id);
      if (r?.erro) { mostrarToast(r.erro, "erro"); return; }
      mostrarToast("Conta fixa excluída.");
    });
  }

  if (editando) {
    return (
      <li className="py-3 space-y-2">
        <div className="grid gap-2 lg:grid-cols-[1fr_140px_110px_200px]">
          <input className="campo text-sm" value={descricao} onChange={(e) => setDescricao(e.target.value)}
            aria-label={`Descrição de ${fixa.descricao}`} />
          <input className="campo num text-sm" inputMode="decimal" value={valor}
            onChange={(e) => setValor(e.target.value)} aria-label={`Valor de ${fixa.descricao}`} />
          <input type="number" min={1} max={31} className="campo num text-sm" value={dia}
            onChange={(e) => setDia(e.target.value)} aria-label={`Dia de vencimento de ${fixa.descricao}`} />
          <Select grupos={agruparCategoriasParaSelect(categorias, bloquearPadrao)} value={categoriaId}
            onChange={setCategoriaId} ariaLabel={`Categoria de ${fixa.descricao}`} className="text-sm" />
        </div>

        <div className="flex flex-wrap gap-x-4 gap-y-1">
          <label className={`flex items-center gap-2 text-xs w-fit ${limitado ? "cursor-not-allowed text-fraco/60" : "cursor-pointer"}`}>
            <input type="checkbox" checked={parcelado} disabled={limitado} onChange={(e) => aoMarcarParcelado(e.target.checked)} />
            Parcelado
          </label>
          <label className={`flex items-center gap-2 text-xs w-fit ${parcelado ? "cursor-not-allowed text-fraco/60" : "cursor-pointer"}`}>
            <input type="checkbox" checked={limitado} disabled={parcelado} onChange={(e) => aoMarcarLimitado(e.target.checked)} />
            Contrato com prazo
          </label>
        </div>

        {parcelado && (
          <div className="grid gap-2 sm:grid-cols-[100px_130px_1fr] max-w-lg">
            <input type="number" min={1} className="campo num text-sm" placeholder="Parcelas"
              value={parcelasTotal} onChange={(e) => setParcelasTotal(e.target.value)}
              aria-label={`Total de parcelas de ${fixa.descricao}`} />
            <input type="number" min={1} className="campo num text-sm" placeholder="Parcela inicial"
              value={parcelasInicial} onChange={(e) => setParcelasInicial(e.target.value)}
              aria-label={`Parcela inicial de ${fixa.descricao}`} />
            <input type="month" className="campo text-sm [&::-webkit-calendar-picker-indicator]:p-0 [&::-webkit-calendar-picker-indicator]:ml-1"
              value={parcelasMesInicio} onChange={(e) => setParcelasMesInicio(e.target.value)}
              aria-label={`Mês inicial das parcelas de ${fixa.descricao}`} />
          </div>
        )}

        {limitado && (
          <input type="number" min={1} className="campo num text-sm max-w-[120px]" placeholder="Meses"
            value={limiteOcorrencias} onChange={(e) => setLimiteOcorrencias(e.target.value)}
            aria-label={`Meses de contrato de ${fixa.descricao}`} />
        )}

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

  const ehParcelado = fixa.parcelas_total != null && fixa.parcelas_mes_inicio != null;
  const parcelaNesteMes = ehParcelado
    ? parcelaDoMes(mes, fixa.parcelas_mes_inicio!, fixa.parcelas_inicial, fixa.parcelas_total!)
    : null;
  const quitada = ehParcelado
    && excedeuUltimaParcela(mes, fixa.parcelas_mes_inicio!, fixa.parcelas_inicial, fixa.parcelas_total!);
  const numeroExibido = parcelaNesteMes ?? (quitada ? fixa.parcelas_total : fixa.parcelas_inicial);
  const contratoEncerrado = fixa.limite_ocorrencias != null && ocorrenciasGeradas >= fixa.limite_ocorrencias;

  return (
    <li className="flex flex-wrap items-center gap-3 py-3">
      <span className="size-2.5 rounded-full shrink-0"
        style={{ backgroundColor: fixa.categorias ? COR_BUCKET[fixa.categorias.bucket] : "#DDE3EC" }} />
      <div className="flex-1 min-w-40">
        <p className={`text-sm ${fixa.ativo ? "" : "line-through text-fraco"}`}>{fixa.descricao}</p>
        <p className="text-xs text-fraco flex items-center gap-1.5 flex-wrap">
          Dia {fixa.dia_vencimento} · {fixa.categorias?.nome}
          {ehParcelado && (
            <>
              · Parcela {numeroExibido}/{fixa.parcelas_total} (início{" "}
              {fixa.parcelas_mes_inicio!.slice(5, 7)}/{fixa.parcelas_mes_inicio!.slice(0, 4)})
              {quitada && (
                <span className="text-[10px] px-1.5 py-0.5 rounded border border-linha text-fraco">Quitado</span>
              )}
            </>
          )}
          {fixa.limite_ocorrencias != null && (
            <>
              · Contrato: {ocorrenciasGeradas}/{fixa.limite_ocorrencias}
              {contratoEncerrado && (
                <span className="text-[10px] px-1.5 py-0.5 rounded border border-linha text-fraco">Encerrado</span>
              )}
            </>
          )}
        </p>
      </div>
      <span className="num text-sm">{brl(Number(fixa.valor))}</span>

      <button type="button" className="btn btn-claro h-9 text-xs" aria-label={`Editar ${fixa.descricao}`}
        onClick={() => setEditando(true)}>
        <Pencil size={14} />
      </button>

      <button type="button" className="btn btn-claro h-9 text-xs" onClick={alternar} disabled={pendente}>
        {fixa.ativo ? "Pausar" : "Reativar"}
      </button>

      <button type="button" className="btn btn-fantasma" aria-label={`Excluir ${fixa.descricao}`}
        onClick={excluir} disabled={pendente}>
        <Trash2 size={15} />
      </button>
    </li>
  );
}
