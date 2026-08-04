import { Cabecalho } from "@/components/layout/Cabecalho";
import { FormNovaReceita } from "@/components/renda/FormNovaReceita";
import { LinhaReceita } from "@/components/renda/LinhaReceita";
import { carregarMes } from "@/lib/dados";
import { obterAssinatura, LIMITE_GRATIS, LIMITES_ATIVOS } from "@/lib/planos";
import { brl, competenciaAtual, nomeMes } from "@/lib/format";

export default async function Renda({
  searchParams,
}: { searchParams: Promise<{ mes?: string }> }) {
  const { mes = competenciaAtual() } = await searchParams;
  const [{ receitas, renda, config }, assinatura] = await Promise.all([
    carregarMes(mes),
    obterAssinatura(),
  ]);

  const metas = [
    ["Necessidades", (renda * config.pct_necessidades) / 100],
    ["Desejos", (renda * config.pct_desejos) / 100],
    ["Prioridades", (renda * config.pct_prioridades) / 100],
  ] as const;

  const limite = !LIMITES_ATIVOS || assinatura.plano === "pro"
    ? null
    : `${receitas.length}/${LIMITE_GRATIS.rendasPorMes} fonte de renda no plano grátis`;

  return (
    <div className="space-y-6">
      <Cabecalho titulo="Renda"
        descricao={`${brl(renda)} disponíveis em ${nomeMes(mes)}${limite ? ` · ${limite}` : ""}`} mes={mes} />

      <FormNovaReceita mes={mes} />

      <div className="grid md:grid-cols-2 gap-4">
        <section className="card">
          <h2 className="text-base mb-3">Entradas de {nomeMes(mes)}</h2>
          {receitas.length === 0 ? (
            <p className="text-sm text-fraco py-4">Nada cadastrado para este mês.</p>
          ) : (
            <ul className="divide-y divide-linha">
              {receitas.map((r) => (
                <LinhaReceita key={r.id} receita={r} />
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <h2 className="text-base mb-1">Suas metas com essa renda</h2>
          <p className="text-xs text-fraco mb-4">É isso que o método reserva para cada grupo.</p>
          <dl className="space-y-3">
            {metas.map(([nome, valor]) => (
              <div key={nome} className="flex items-baseline justify-between border-b border-linha/70 pb-2">
                <dt className="text-sm">{nome}</dt>
                <dd className="num">{brl(valor)}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </div>
  );
}
