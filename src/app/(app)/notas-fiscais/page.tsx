import { Cabecalho } from "@/components/layout/Cabecalho";
import { PainelNotasFiscais } from "@/components/notasfiscais/PainelNotasFiscais";
import { criarClienteServidor } from "@/lib/supabase/server";
import type { Categoria, NotaFiscal, ProdutoNota } from "@/lib/types";

export default async function NotasFiscaisPage() {
  const supabase = await criarClienteServidor();

  const [{ data: notasData }, { data: produtosData }, { data: categoriasData }] = await Promise.all([
    supabase.from("notas_fiscais").select("*").order("criado_em", { ascending: false }),
    supabase.from("produtos_nota").select("*, notas_fiscais(estabelecimento, data_compra)").order("criado_em", { ascending: false }),
    supabase.from("categorias").select("*").order("bucket").order("nome"),
  ]);

  const notas = (notasData ?? []) as NotaFiscal[];
  const produtos = (produtosData ?? []) as ProdutoNota[];
  const categorias = (categoriasData ?? []) as Categoria[];

  return (
    <div className="space-y-6">
      <Cabecalho titulo="Notas Fiscais" beta ajuda="notas-fiscais"
        descricao="Gerencie suas notas fiscais importadas e compare preços." />
      <PainelNotasFiscais notas={notas} produtos={produtos} categorias={categorias} bloquearPadrao={false} />
    </div>
  );
}
