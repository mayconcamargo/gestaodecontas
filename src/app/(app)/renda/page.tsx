import { Cabecalho } from "@/components/layout/Cabecalho";
import { FormNovaReceita } from "@/components/renda/FormNovaReceita";
import { LinhaReceita } from "@/components/renda/LinhaReceita";
import { AlternadorRendaPatrimonio } from "@/components/renda/AlternadorRendaPatrimonio";
import { carregarMes } from "@/lib/dados";
import { brl, competenciaAtual, nomeMes } from "@/lib/format";
import { criarClienteServidor } from "@/lib/supabase/server";
import type { SubcontaExterna } from "@/lib/types";

export default async function Renda({
  searchParams,
}: { searchParams: Promise<{ mes?: string }> }) {
  const { mes = competenciaAtual() } = await searchParams;
  const supabase = await criarClienteServidor();

  const [{ receitas, renda, config }, { data: subcontasData }] = await Promise.all([
    carregarMes(mes),
    supabase.from("subcontas_externas").select("*, contas_externas(nome)").order("nome"),
  ]);
  const subcontas = (subcontasData ?? []) as SubcontaExterna[];
  const totalPatrimonio = subcontas.reduce((soma, s) => soma + Number(s.saldo), 0);

  const metas = [
    ["Necessidades", (renda * config.pct_necessidades) / 100],
    ["Desejos", (renda * config.pct_desejos) / 100],
    ["Prioridades", (renda * config.pct_prioridades) / 100],
  ] as const;

  return (
    <div className="space-y-6">
      <Cabecalho titulo="Renda" ajuda="renda"
        descricao={`${brl(renda)} disponíveis em ${nomeMes(mes)}`} mes={mes} />

      <AlternadorRendaPatrimonio ativo={config.usar_patrimonio_como_renda} totalPatrimonio={totalPatrimonio} />

      <FormNovaReceita mes={mes} subcontas={subcontas} />

      <div className="grid md:grid-cols-2 gap-4">
        <section className="card">
          <h2 className="text-base mb-1">Entradas de {nomeMes(mes)}</h2>
          {config.usar_patrimonio_como_renda && (
            <p className="text-xs text-fraco mb-3">Só registro: com o saldo do Patrimônio ligado acima, essas entradas não contam pro cálculo do método.</p>
          )}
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
