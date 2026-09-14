"use client";

import { useState, useTransition } from "react";
import { criarFixa } from "@/app/(app)/fixas/acoes";
import { agruparCategoriasParaSelect, type Categoria } from "@/lib/types";
import { competenciaAtual } from "@/lib/format";
import { useToast } from "@/components/layout/ToastProvider";
import { Select } from "@/components/ui/Select";

export function FormNovaFixa({ categorias, bloquearPadrao }: {
  categorias: Categoria[]; bloquearPadrao: boolean;
}) {
  const [descricao, setDescricao] = useState("");
  const [valor, setValor] = useState("");
  const [dia, setDia] = useState("10");
  const [categoriaId, setCategoriaId] = useState("");
  const [parcelado, setParcelado] = useState(false);
  const [parcelasTotal, setParcelasTotal] = useState("");
  const [parcelasInicial, setParcelasInicial] = useState("1");
  const [parcelasMesInicio, setParcelasMesInicio] = useState(competenciaAtual());
  const [limitado, setLimitado] = useState(false);
  const [limiteOcorrencias, setLimiteOcorrencias] = useState("");
  const [tentouSalvar, setTentouSalvar] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, iniciar] = useTransition();
  const mostrarToast = useToast();

  const semDescricao = tentouSalvar && !descricao.trim();
  const semValor = tentouSalvar && !valor.trim();
  const semCategoria = tentouSalvar && !categoriaId;
  const semParcelasTotal = tentouSalvar && parcelado && !parcelasTotal.trim();
  const semLimiteOcorrencias = tentouSalvar && limitado && !limiteOcorrencias.trim();

  function aoMarcarParcelado(v: boolean) {
    setParcelado(v);
    if (v) setLimitado(false);
  }
  function aoMarcarLimitado(v: boolean) {
    setLimitado(v);
    if (v) setParcelado(false);
  }

  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setTentouSalvar(true);
    setErro(null);
    if (!descricao.trim() || !valor.trim() || !categoriaId) return;
    if (parcelado && !parcelasTotal.trim()) return;
    if (limitado && !limiteOcorrencias.trim()) return;

    const formData = new FormData();
    formData.set("descricao", descricao);
    formData.set("valor", valor);
    formData.set("dia_vencimento", dia);
    formData.set("categoria_id", categoriaId);
    if (parcelado) {
      formData.set("parcelado", "on");
      formData.set("parcelas_total", parcelasTotal);
      formData.set("parcelas_inicial", parcelasInicial || "1");
      formData.set("parcelas_mes_inicio", parcelasMesInicio);
    } else if (limitado) {
      formData.set("limitado", "on");
      formData.set("limite_ocorrencias", limiteOcorrencias);
    }

    iniciar(async () => {
      const r = await criarFixa(formData);
      if (r?.erro) { setErro(r.erro); return; }
      setDescricao("");
      setValor("");
      setParcelado(false);
      setParcelasTotal("");
      setParcelasInicial("1");
      setLimitado(false);
      setLimiteOcorrencias("");
      setTentouSalvar(false);
      mostrarToast("Conta fixa criada!");
    });
  }

  return (
    <form onSubmit={enviar} className="card space-y-3">
      <div className="grid gap-3 lg:grid-cols-[1fr_140px_110px_200px_auto] lg:items-end">
        <div className="relative">
          <label className="label" htmlFor="descricao">Descrição *</label>
          <input id="descricao" className={`campo ${semDescricao ? "border-alerta" : ""}`}
            value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="Ex.: Aluguel" />
          {semDescricao && <p className="absolute left-0 top-full mt-0.5 text-xs text-alerta whitespace-nowrap">Campo obrigatório.</p>}
        </div>
        <div className="relative">
          <label className="label" htmlFor="valor">Valor *</label>
          <input id="valor" inputMode="decimal" className={`campo num ${semValor ? "border-alerta" : ""}`}
            value={valor} onChange={(e) => setValor(e.target.value)} placeholder="0,00" />
          {semValor && <p className="absolute left-0 top-full mt-0.5 text-xs text-alerta whitespace-nowrap">Campo obrigatório.</p>}
        </div>
        <div>
          <label className="label" htmlFor="dia">Vence dia</label>
          <input id="dia" type="number" min={1} max={31} className="campo num"
            value={dia} onChange={(e) => setDia(e.target.value)} />
        </div>
        <div className="relative">
          <label className="label" htmlFor="categoria">Categoria *</label>
          <Select id="categoria" grupos={agruparCategoriasParaSelect(categorias, bloquearPadrao)} value={categoriaId}
            onChange={setCategoriaId} placeholder="Selecione..." className={semCategoria ? "border-alerta" : ""} />
          {semCategoria && <p className="absolute left-0 top-full mt-0.5 text-xs text-alerta whitespace-nowrap">Campo obrigatório.</p>}
        </div>
        <button className="btn" disabled={categorias.length === 0 || salvando}>
          {salvando ? "Adicionando..." : "Adicionar conta fixa"}
        </button>
      </div>

      <div className="flex flex-wrap gap-x-5 gap-y-2">
        <label className={`flex items-center gap-2 text-sm w-fit ${limitado ? "cursor-not-allowed text-fraco/60" : "cursor-pointer"}`}>
          <input type="checkbox" checked={parcelado} disabled={limitado} onChange={(e) => aoMarcarParcelado(e.target.checked)} />
          Parcelado (ex.: Compra financiada em várias vezes)
        </label>
        <label className={`flex items-center gap-2 text-sm w-fit ${parcelado ? "cursor-not-allowed text-fraco/60" : "cursor-pointer"}`}>
          <input type="checkbox" checked={limitado} disabled={parcelado} onChange={(e) => aoMarcarLimitado(e.target.checked)} />
          Contrato com prazo (ex.: Aluguel de 12 meses)
        </label>
      </div>

      {parcelado && (
        <div className="grid gap-3 sm:grid-cols-[100px_130px_1fr] max-w-lg">
          <div className="relative">
            <label className="label" htmlFor="parcelas-total">Parcelas *</label>
            <input id="parcelas-total" type="number" min={1} className={`campo num ${semParcelasTotal ? "border-alerta" : ""}`}
              value={parcelasTotal} onChange={(e) => setParcelasTotal(e.target.value)} placeholder="Ex.: 10" />
            {semParcelasTotal && <p className="absolute left-0 top-full mt-0.5 text-xs text-alerta whitespace-nowrap">Campo obrigatório.</p>}
          </div>
          <div>
            <label className="label" htmlFor="parcelas-inicial">Parcela inicial</label>
            <input id="parcelas-inicial" type="number" min={1} className="campo num"
              value={parcelasInicial} onChange={(e) => setParcelasInicial(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="parcelas-mes-inicio">Mês inicial</label>
            <input id="parcelas-mes-inicio" type="month" className="campo [&::-webkit-calendar-picker-indicator]:p-0 [&::-webkit-calendar-picker-indicator]:ml-1"
              value={parcelasMesInicio} onChange={(e) => setParcelasMesInicio(e.target.value)} />
          </div>
        </div>
      )}

      {limitado && (
        <div className="relative max-w-[120px]">
          <label className="label" htmlFor="limite-ocorrencias">Meses de contrato *</label>
          <input id="limite-ocorrencias" type="number" min={1} className={`campo num ${semLimiteOcorrencias ? "border-alerta" : ""}`}
            value={limiteOcorrencias} onChange={(e) => setLimiteOcorrencias(e.target.value)} placeholder="Ex.: 12" />
          {semLimiteOcorrencias && <p className="absolute left-0 top-full mt-0.5 text-xs text-alerta whitespace-nowrap">Campo obrigatório.</p>}
        </div>
      )}

      {erro && <p className="text-sm text-alerta">{erro}</p>}
    </form>
  );
}
