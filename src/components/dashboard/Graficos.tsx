"use client";

import { useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, LabelList,
} from "recharts";
import { COR_BUCKET } from "@/lib/types";
import { brl } from "@/lib/format";
import { SeloBeta } from "@/components/layout/SeloBeta";

type Ponto = { rotulo: string; necessidade: number; desejo: number; prioridade: number };
type Fatia = { nome: string; valor: number; cor: string };
type CategoriaContagem = { nome: string; cor: string; quantidade: number };

function formatarEixoValor(v: number) {
  return v ? brl(v) : "R$ 0";
}

export function EvolucaoMensal({ dados }: { dados: Ponto[] }) {
  return (
    <section className="card">
      <p className="rotulo">Últimos 6 meses</p>
      <h2 className="text-xl mb-4">Evolução por grupo</h2>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={dados} margin={{ left: 0, right: 4 }}>
            <XAxis dataKey="rotulo" tickLine={false} axisLine={false}
              tick={{ fontSize: 12, fill: "var(--color-fraco)" }} />
            <YAxis tickFormatter={formatarEixoValor} tickLine={false} axisLine={false}
              width={92} tick={{ fontSize: 11, fill: "var(--color-fraco)" }} />
            <Tooltip formatter={(v) => brl(Number(v))} cursor={{ fill: "var(--color-papel)" }}
              contentStyle={{ borderRadius: 12, border: "1px solid var(--color-linha)", fontSize: 13,
                background: "var(--color-superficie)", color: "var(--color-texto)" }} />
            <Bar dataKey="necessidade" name="Necessidades" stackId="a" fill={COR_BUCKET.necessidade} />
            <Bar dataKey="desejo" name="Desejos" stackId="a" fill={COR_BUCKET.desejo} />
            <Bar dataKey="prioridade" name="Prioridades" stackId="a" fill={COR_BUCKET.prioridade}
              radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

export function PizzaCategorias({ dados }: { dados: Fatia[] }) {
  // clicar numa categoria da legenda isola só ela na pizza; clicar de novo (ou
  // numa categoria diferente) volta ao normal / troca o isolamento.
  const [isolada, setIsolada] = useState<string | null>(null);

  if (!dados.length) {
    return (
      <section className="card flex flex-col justify-center items-center text-center min-h-72">
        <p className="text-sm text-fraco">Nenhum gasto neste mês ainda.</p>
        <p className="text-sm text-fraco">Lance o primeiro na aba Lançamentos.</p>
      </section>
    );
  }

  const exibidos = isolada ? dados.filter((d) => d.nome === isolada) : dados;

  return (
    <section className="card">
      <div className="flex items-baseline justify-between gap-2 mb-2">
        <div>
          <p className="rotulo">No mês</p>
          <h2 className="text-xl">Para onde foi, por categoria</h2>
        </div>
        {isolada && (
          <button type="button" className="text-xs text-fraco underline underline-offset-4 hover:text-texto"
            onClick={() => setIsolada(null)}>
            Mostrar todas
          </button>
        )}
      </div>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={exibidos} dataKey="valor" nameKey="nome" innerRadius="55%" outerRadius="85%"
              paddingAngle={2} stroke="none">
              {exibidos.map((d) => <Cell key={d.nome} fill={d.cor} />)}
            </Pie>
            <Tooltip formatter={(v) => brl(Number(v))}
              contentStyle={{ borderRadius: 12, border: "1px solid var(--color-linha)", fontSize: 13,
                background: "var(--color-superficie)", color: "var(--color-texto)" }} />
            <Legend iconType="circle" iconSize={8}
              onClick={(entrada) => setIsolada((atual) => (atual === entrada.value ? null : entrada.value ?? null))}
              formatter={(v) => (
                <span
                  style={{
                    fontSize: 12, cursor: "pointer",
                    color: isolada && isolada !== v ? "var(--color-fraco)" : "var(--color-texto)",
                  }}
                >
                  {v}
                </span>
              )} />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

/** Quantos lançamentos do mês estão pagos vs. em aberto (contagem, não valor). */
export function LancamentosPorStatus({ dados }: { dados: Fatia[] }) {
  if (!dados.length) {
    return (
      <section className="card flex flex-col justify-center items-center text-center min-h-72">
        <p className="text-sm text-fraco">Nenhum lançamento neste mês ainda.</p>
      </section>
    );
  }

  return (
    <section className="card">
      <p className="rotulo">No mês</p>
      <h2 className="text-xl mb-2 flex items-center gap-2">Lançamentos por status <SeloBeta /></h2>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={dados} dataKey="valor" nameKey="nome" outerRadius="85%"
              paddingAngle={2} stroke="none">
              {dados.map((d) => <Cell key={d.nome} fill={d.cor} />)}
            </Pie>
            <Tooltip formatter={(v) => `${v} lançamento(s)`}
              contentStyle={{ borderRadius: 12, border: "1px solid var(--color-linha)", fontSize: 13,
                background: "var(--color-superficie)", color: "var(--color-texto)" }} />
            <Legend iconType="circle" iconSize={8}
              formatter={(v) => <span style={{ fontSize: 12, color: "var(--color-texto)" }}>{v}</span>} />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

/** Quantos lançamentos (contagem, não valor) caíram em cada categoria no mês. */
export function LancamentosPorCategoria({ dados }: { dados: CategoriaContagem[] }) {
  if (!dados.length) {
    return (
      <section className="card flex flex-col justify-center items-center text-center min-h-72">
        <p className="text-sm text-fraco">Nenhum lançamento neste mês ainda.</p>
      </section>
    );
  }

  const total = dados.reduce((s, d) => s + d.quantidade, 0);

  return (
    <section className="card">
      <p className="rotulo">No mês</p>
      <h2 className="text-xl mb-2 flex items-center gap-2">Lançamentos por categoria <SeloBeta /></h2>
      <div style={{ height: Math.max(200, dados.length * 34) }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={dados} layout="vertical" margin={{ left: 0, right: 56, top: 4, bottom: 4 }}>
            <XAxis type="number" hide />
            <YAxis type="category" dataKey="nome" width={110} tickLine={false} axisLine={false}
              tick={{ fontSize: 12, fill: "var(--color-fraco)" }} />
            <Tooltip formatter={(v) => `${v} lançamento(s)`} cursor={{ fill: "var(--color-papel)" }}
              contentStyle={{ borderRadius: 12, border: "1px solid var(--color-linha)", fontSize: 13,
                background: "var(--color-superficie)", color: "var(--color-texto)" }} />
            <Bar dataKey="quantidade" radius={[0, 6, 6, 0]}>
              {dados.map((d) => <Cell key={d.nome} fill={d.cor} />)}
              <LabelList dataKey="quantidade" position="right"
                formatter={(v) => { const n = Number(v) || 0; return `${n} (${((n / total) * 100).toFixed(1)}%)`; }}
                style={{ fontSize: 12, fill: "var(--color-texto)" }} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
