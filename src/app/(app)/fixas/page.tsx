import { Cabecalho } from "@/components/layout/Cabecalho";
import { FormNovaFixa } from "@/components/fixas/FormNovaFixa";
import { LinhaFixa } from "@/components/fixas/LinhaFixa";
import { BotaoGerarFixas } from "@/components/fixas/BotaoGerarFixas";
import { criarClienteServidor } from "@/lib/supabase/server";
import { type Categoria, type DespesaFixa, type SubcontaExterna } from "@/lib/types";
import { brl, competenciaAtual, nomeMes } from "@/lib/format";

export default async function Fixas({
  searchParams,
}: { searchParams: Promise<{ mes?: string }> }) {
  const { mes = competenciaAtual() } = await searchParams;
  const supabase = await criarClienteServidor();

  const [{ data: fixasData }, { data: catsData }, { data: subcontasData }] = await Promise.all([
    supabase.from("despesas_fixas")
      .select("*, categorias(id, nome, bucket, cor)").order("dia_vencimento"),
    supabase.from("categorias").select("*").order("nome"),
    supabase.from("subcontas_externas").select("*, contas_externas(nome)").order("nome"),
  ]);

  const fixas = (fixasData ?? []) as DespesaFixa[];
  const categorias = (catsData ?? []) as Categoria[];
  const subcontas = (subcontasData ?? []) as SubcontaExterna[];
  const totalAtivo = fixas.filter((f) => f.ativo).reduce((s, f) => s + Number(f.valor), 0);

  return (
    <div className="space-y-6">
      <Cabecalho titulo="Contas fixas" ajuda="contas-fixas"
        descricao={`${brl(totalAtivo)} por mês em contas ativas`} mes={mes}
        acao={<BotaoGerarFixas mes={mes} />} />

      {categorias.length === 0 && (
        <p className="text-sm text-alerta">
          Nenhuma categoria cadastrada ainda. Crie uma na página Categorias antes de adicionar uma conta fixa.
        </p>
      )}

      <FormNovaFixa categorias={categorias} subcontas={subcontas} bloquearPadrao={false} />

      <section className="card">
        {fixas.length === 0 ? (
          <p className="text-fraco text-sm py-6 text-center">
            Cadastre aqui aluguel, energia, internet, escola... tudo que chega todo mês.
          </p>
        ) : (
          <ul className="divide-y divide-linha">
            {fixas.map((f) => (
              <LinhaFixa key={f.id} fixa={f} categorias={categorias} subcontas={subcontas} bloquearPadrao={false} />
            ))}
          </ul>
        )}
        <p className="text-xs text-fraco mt-4">
          Gerar as contas de {nomeMes(mes)} cria os lançamentos como &quot;A pagar&quot;.{" "}
          Rodar de novo não duplica nada.
        </p>
      </section>
    </div>
  );
}
