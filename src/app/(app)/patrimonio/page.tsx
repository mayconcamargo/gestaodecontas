import { Cabecalho } from "@/components/layout/Cabecalho";
import { FormNovaConta } from "@/components/patrimonio/FormNovaConta";
import { CartaoConta } from "@/components/patrimonio/CartaoConta";
import { criarClienteServidor } from "@/lib/supabase/server";
import { brl } from "@/lib/format";
import type { ContaExterna, SubcontaExterna } from "@/lib/types";

export default async function PatrimonioPage() {
  const supabase = await criarClienteServidor();

  const [{ data: contasData }, { data: subcontasData }, { data: cfgData }] = await Promise.all([
    supabase.from("contas_externas").select("*").order("criado_em"),
    supabase.from("subcontas_externas").select("*").order("criado_em"),
    supabase.from("configuracoes").select("subconta_renda_id").maybeSingle(),
  ]);

  const contas = (contasData ?? []) as ContaExterna[];
  const subcontas = (subcontasData ?? []) as SubcontaExterna[];
  const total = subcontas.reduce((soma, s) => soma + Number(s.saldo), 0);
  const contaRendaId = cfgData?.subconta_renda_id ?? null;

  return (
    <div className="space-y-6">
      <Cabecalho titulo="Patrimônio" beta ajuda="patrimonio"
        descricao="Saldo total fora do mês corrente: contas, investimentos e cofrinhos, atualizados por você."
        acao={<span className="num text-2xl">{brl(total)}</span>} />

      <FormNovaConta />

      {contas.length === 0 ? (
        <section className="card text-center py-12">
          <p className="text-fraco">Nenhuma conta cadastrada ainda.</p>
          <p className="text-fraco text-sm">Adicione seu banco, corretora ou carteira acima pra começar.</p>
        </section>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {contas.map((conta) => (
            <CartaoConta key={conta.id} conta={conta} contaRendaId={contaRendaId}
              subcontas={subcontas.filter((s) => s.conta_id === conta.id)} />
          ))}
        </div>
      )}
    </div>
  );
}
