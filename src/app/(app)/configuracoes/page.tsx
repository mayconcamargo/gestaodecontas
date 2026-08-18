import { Cabecalho } from "@/components/layout/Cabecalho";
import { AbasConfiguracoes } from "@/components/configuracoes/AbasConfiguracoes";
import { criarClienteServidor, usuarioAtual } from "@/lib/supabase/server";
import { carregarMes } from "@/lib/dados";
import { competenciaAtual } from "@/lib/format";
import type { MetaCategoria } from "@/lib/types";

export default async function Configuracoes() {
  const supabase = await criarClienteServidor();

  const [user, { categorias, renda, config }, { data: metasData }] = await Promise.all([
    usuarioAtual(),
    carregarMes(competenciaAtual()),
    supabase.from("metas_categoria").select("*"),
  ]);

  const metas = (metasData ?? []) as MetaCategoria[];

  return (
    <div className="space-y-6 max-w-4xl">
      <Cabecalho titulo="Configurações" ajuda="configuracoes" descricao="Gerencie sua conta, o modelo de orçamento e o menu." />
      <AbasConfiguracoes
        email={user?.email ?? ""}
        criadoEm={user?.created_at ?? new Date().toISOString()}
        config={config}
        categorias={categorias}
        metas={metas}
        renda={renda}
        itensOcultos={config.menu_itens_ocultos}
      />
    </div>
  );
}
