"use client";

import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from "recharts";
import { COR_BUCKET } from "@/lib/types";
import { brl } from "@/lib/format";

type Ponto = { rotulo: string; necessidade: number; desejo: number; prioridade: number };
type Fatia = { nome: string; valor: number; cor: string };

function formatarEixoValor(v: number) {
  if (!v) return "R$ 0";
  if (Math.abs(v) >= 1000) {
    return `R$ ${(v / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}k`;
  }
  return brl(v);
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
              tick={{ fontSize: 12, fill: "#5A6B7F" }} />
            <YAxis tickFormatter={formatarEixoValor} tickLine={false} axisLine={false}
              width={64} tick={{ fontSize: 11, fill: "#5A6B7F" }} />
            <Tooltip formatter={(v) => brl(Number(v))} cursor={{ fill: "#EEF1F5" }}
              contentStyle={{ borderRadius: 12, border: "1px solid #DDE3EC", fontSize: 13 }} />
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
  if (!dados.length) {
    return (
      <section className="card flex flex-col justify-center items-center text-center min-h-72">
        <p className="text-sm text-fraco">Nenhum gasto neste mês ainda.</p>
        <p className="text-sm text-fraco">Lance o primeiro na aba Lançamentos.</p>
      </section>
    );
  }

  return (
    <section className="card">
      <p className="rotulo">No mês</p>
      <h2 className="text-xl mb-2">Para onde foi, por categoria</h2>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={dados} dataKey="valor" nameKey="nome" innerRadius="55%" outerRadius="85%"
              paddingAngle={2} stroke="none">
              {dados.map((d) => <Cell key={d.nome} fill={d.cor} />)}
            </Pie>
            <Tooltip formatter={(v) => brl(Number(v))}
              contentStyle={{ borderRadius: 12, border: "1px solid #DDE3EC", fontSize: 13 }} />
            <Legend iconType="circle" iconSize={8}
              formatter={(v) => <span style={{ fontSize: 12, color: "#10233A" }}>{v}</span>} />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
