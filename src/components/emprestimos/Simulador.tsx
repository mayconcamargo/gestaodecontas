"use client";

import { useState, useTransition } from "react";
import { Calculator } from "lucide-react";
import { calcularPrestacao, calcularTaxaPelaPrestacao } from "@/lib/emprestimo";
import { criarEmprestimo } from "@/app/(app)/emprestimos/acoes";
import { brl, parseValor } from "@/lib/format";
import { ROTULO_TIPO_EMPRESTIMO, type TipoEmprestimo } from "@/lib/types";
import { useToast } from "@/components/layout/ToastProvider";

type ModoCalculo = "taxa" | "prestacao";

type Resultado = {
  valorPrestacao: number;
  totalJuros: number;
  totalPagar: number;
  taxaMensalPct: number;
};

export function Simulador() {
  const [tipo, setTipo] = useState<TipoEmprestimo>("emprestei");
  const [nome, setNome] = useState("");
  const [valor, setValor] = useState("");
  const [dataInicio, setDataInicio] = useState(() => new Date().toISOString().slice(0, 10));
  const [prazoMeses, setPrazoMeses] = useState("");
  const [modo, setModo] = useState<ModoCalculo>("taxa");
  const [taxaMensalPct, setTaxaMensalPct] = useState("");
  const [valorPrestacaoInformado, setValorPrestacaoInformado] = useState("");
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [msg, setMsg] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [salvando, iniciar] = useTransition();
  const mostrarToast = useToast();

  function calcular() {
    setMsg(null);
    setResultado(null);

    const v = parseValor(valor);
    const prazo = Number(prazoMeses);
    if (!(v > 0) || !(prazo > 0) || !dataInicio) {
      setMsg({ tipo: "erro", texto: "Preencha valor, data de início e prazo." });
      return;
    }

    let taxa: number;
    if (modo === "taxa") {
      const t = parseValor(taxaMensalPct);
      if (!(t >= 0)) { setMsg({ tipo: "erro", texto: "Informe a taxa de juros mensal." }); return; }
      taxa = t / 100;
    } else {
      const prestacaoDesejada = parseValor(valorPrestacaoInformado);
      if (!(prestacaoDesejada > 0)) { setMsg({ tipo: "erro", texto: "Informe o valor da prestação." }); return; }
      const taxaCalculada = calcularTaxaPelaPrestacao(v, prestacaoDesejada, prazo);
      if (taxaCalculada === null) {
        setMsg({ tipo: "erro", texto: "Essa parcela é baixa demais, nem sem juros o valor fecha nesse prazo. Aumente a parcela ou o prazo." });
        return;
      }
      taxa = taxaCalculada;
    }

    const prestacao = calcularPrestacao(v, taxa, prazo);
    const totalPagar = prestacao * prazo;
    setResultado({ valorPrestacao: prestacao, totalJuros: totalPagar - v, totalPagar, taxaMensalPct: taxa * 100 });
  }

  function salvar() {
    if (!resultado) return;
    setMsg(null);
    const v = parseValor(valor);
    const prazo = Number(prazoMeses);

    iniciar(async () => {
      const r = await criarEmprestimo({
        nome: nome.trim() || "Empréstimo sem nome",
        tipo,
        valor: v,
        dataInicio,
        prazoMeses: prazo,
        modoCalculo: modo,
        taxaMensalPct: modo === "taxa" ? parseValor(taxaMensalPct) : undefined,
        valorPrestacao: modo === "prestacao" ? parseValor(valorPrestacaoInformado) : undefined,
      });
      if (r?.erro) { setMsg({ tipo: "erro", texto: r.erro }); return; }
      mostrarToast("Empréstimo criado! Confira na aba Empréstimos.");
      setNome(""); setValor(""); setPrazoMeses(""); setTaxaMensalPct(""); setValorPrestacaoInformado("");
      setResultado(null);
    });
  }

  return (
    <div className={resultado ? "grid lg:grid-cols-[1fr_320px] gap-4 items-start" : "max-w-xl"}>
      <section className="card space-y-4">
        <h2 className="text-base">Dados do Empréstimo</h2>

        <div>
          <p className="label mb-2">Tipo</p>
          <div className="space-y-2">
            {(Object.keys(ROTULO_TIPO_EMPRESTIMO) as TipoEmprestimo[]).map((t) => (
              <label key={t} className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="radio" name="tipo" checked={tipo === t} onChange={() => setTipo(t)} />
                {ROTULO_TIPO_EMPRESTIMO[t].rotulo}
              </label>
            ))}
          </div>
        </div>

        <div>
          <label className="label" htmlFor="emp-nome">{ROTULO_TIPO_EMPRESTIMO[tipo].rotuloNome}</label>
          <input id="emp-nome" className="campo" placeholder="Ex.: João" value={nome}
            onChange={(e) => setNome(e.target.value)} />
        </div>

        <div>
          <label className="label" htmlFor="emp-valor">Valor do Empréstimo</label>
          <input id="emp-valor" className="campo num" inputMode="decimal" placeholder="0,00"
            value={valor} onChange={(e) => setValor(e.target.value)} />
        </div>

        <div>
          <label className="label" htmlFor="emp-data">Data de Início</label>
          <input id="emp-data" type="date" className="campo" value={dataInicio}
            onChange={(e) => setDataInicio(e.target.value)} />
        </div>

        <div>
          <label className="label" htmlFor="emp-prazo">Prazo (meses)</label>
          <input id="emp-prazo" className="campo num" inputMode="numeric" placeholder="Digite quantos meses será o empréstimo"
            value={prazoMeses} onChange={(e) => setPrazoMeses(e.target.value)} />
        </div>

        <div>
          <p className="label mb-2">Modo de Cálculo</p>
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="radio" name="modo" checked={modo === "taxa"} onChange={() => setModo("taxa")} />
              Definir Taxa de Juros
            </label>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="radio" name="modo" checked={modo === "prestacao"} onChange={() => setModo("prestacao")} />
              Definir Valor da Prestação
            </label>
          </div>
        </div>

        {modo === "taxa" ? (
          <div>
            <label className="label" htmlFor="emp-taxa">Taxa Mensal (%)</label>
            <input id="emp-taxa" className="campo num" inputMode="decimal" placeholder="Defina % taxa de juros mensal"
              value={taxaMensalPct} onChange={(e) => setTaxaMensalPct(e.target.value)} />
          </div>
        ) : (
          <div>
            <label className="label" htmlFor="emp-prestacao">Valor da Prestação</label>
            <input id="emp-prestacao" className="campo num" inputMode="decimal" placeholder="0,00"
              value={valorPrestacaoInformado} onChange={(e) => setValorPrestacaoInformado(e.target.value)} />
          </div>
        )}

        <button type="button" className="btn w-full" onClick={calcular}>
          <Calculator size={16} /> Calcular Empréstimo
        </button>

        {msg && <p className={`text-sm ${msg.tipo === "ok" ? "text-prioridade" : "text-alerta"}`}>{msg.texto}</p>}
      </section>

      {resultado && (
        <section className="card space-y-3">
          <h2 className="text-base">Resultado</h2>
          <div>
            <p className="rotulo mb-1">Parcela mensal</p>
            <p className="num text-xl">{brl(resultado.valorPrestacao)}</p>
          </div>
          <div>
            <p className="rotulo mb-1">Total de juros</p>
            <p className="num text-lg text-alerta">{brl(resultado.totalJuros)}</p>
          </div>
          <div>
            <p className="rotulo mb-1">Total a pagar</p>
            <p className="num text-lg">{brl(resultado.totalPagar)}</p>
          </div>
          <div>
            <p className="rotulo mb-1">Taxa mensal</p>
            <p className="num text-sm text-fraco">{resultado.taxaMensalPct.toFixed(2)}% ao mês</p>
          </div>
          <button type="button" className="btn w-full" onClick={salvar} disabled={salvando}>
            {salvando ? "Salvando..." : "Salvar empréstimo"}
          </button>
        </section>
      )}
    </div>
  );
}
