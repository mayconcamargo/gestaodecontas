import { Cabecalho } from "@/components/layout/Cabecalho";
import { FormPercentuais } from "@/components/configuracoes/FormPercentuais";
import { sair } from "../sessao";
import { criarClienteServidor, usuarioAtual } from "@/lib/supabase/server";
import type { Config } from "@/lib/types";

export default async function Configuracoes() {
  const supabase = await criarClienteServidor();
  const user = await usuarioAtual();
  const { data } = await supabase.from("configuracoes")
    .select("pct_necessidades, pct_desejos, pct_prioridades").maybeSingle();

  const config = (data ?? { pct_necessidades: 50, pct_desejos: 30, pct_prioridades: 20 }) as Config;

  return (
    <div className="space-y-6 max-w-2xl">
      <Cabecalho titulo="Configurações" descricao="Ajuste a divisão da sua renda." />

      <FormPercentuais config={config} />

      <section className="card flex items-center justify-between gap-4">
        <div>
          <p className="text-sm">Conta</p>
          <p className="text-xs text-fraco">{user?.email}</p>
        </div>
        <form action={sair}>
          <button className="btn btn-claro">Sair</button>
        </form>
      </section>
    </div>
  );
}
