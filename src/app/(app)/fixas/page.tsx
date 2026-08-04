import { Repeat } from "lucide-react";
import { Cabecalho } from "@/components/layout/Cabecalho";
import { FormNovaFixa } from "@/components/fixas/FormNovaFixa";
import { LinhaFixa } from "@/components/fixas/LinhaFixa";
import { gerarFixasDoMes } from "./acoes";
import { criarClienteServidor } from "@/lib/supabase/server";
import { obterAssinatura, LIMITES_ATIVOS } from "@/lib/planos";
import { type Categoria, type DespesaFixa } from "@/lib/types";
import { brl, competenciaAtual, nomeMes } from "@/lib/format";

export default async function Fixas({
  searchParams,
}: { searchParams: Promise<{ mes?: string }> }) {
  const { mes = competenciaAtual() } = await searchParams;
  const supabase = await criarClienteServidor();

  const [{ data: fixasData }, { data: catsData }, assinatura] = await Promise.all([
    supabase.from("despesas_fixas")
      .select("*, categorias(id, nome, bucket, cor)").order("dia_vencimento"),
    supabase.from("categorias").select("*").order("nome"),
    obterAssinatura(),
  ]);

  const fixas = (fixasData ?? []) as DespesaFixa[];
  const categorias = (catsData ?? []) as Categoria[];
  const bloquearPadrao = LIMITES_ATIVOS && assinatura.plano !== "pro";
  const totalAtivo = fixas.filter((f) => f.ativo).reduce((s, f) => s + Number(f.valor), 0);

  return (
    <div className="space-y-6">
      <Cabecalho titulo="Contas fixas"
        descricao={`${brl(totalAtivo)} por mês em contas ativas`} mes={mes}
        acao={
          <form action={gerarFixasDoMes}>
            <input type="hidden" name="mes" value={mes} />
            <button className="btn"><Repeat size={16} /> Gerar contas do mês</button>
          </form>
        } />

      {categorias.length === 0 && (
        <p className="text-sm text-alerta">
          Nenhuma categoria cadastrada ainda. Crie uma na página Categorias antes de adicionar uma conta fixa.
        </p>
      )}

      <FormNovaFixa categorias={categorias} bloquearPadrao={bloquearPadrao} />

      <section className="card">
        {fixas.length === 0 ? (
          <p className="text-fraco text-sm py-6 text-center">
            Cadastre aqui aluguel, energia, internet, escola... tudo que chega todo mês.
          </p>
        ) : (
          <ul className="divide-y divide-linha">
            {fixas.map((f) => (
              <LinhaFixa key={f.id} fixa={f} categorias={categorias} bloquearPadrao={bloquearPadrao} />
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
