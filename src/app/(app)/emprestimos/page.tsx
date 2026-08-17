import { Cabecalho } from "@/components/layout/Cabecalho";
import { AbasEmprestimo } from "@/components/emprestimos/AbasEmprestimo";
import { criarClienteServidor } from "@/lib/supabase/server";
import type { Emprestimo, ParcelaEmprestimo } from "@/lib/types";

export default async function EmprestimosPage() {
  const supabase = await criarClienteServidor();

  const [{ data: empData }, { data: parcData }] = await Promise.all([
    supabase.from("emprestimos").select("*").order("criado_em", { ascending: false }),
    supabase.from("parcelas_emprestimo").select("*, emprestimos(nome)").order("data_vencimento"),
  ]);

  const emprestimos = (empData ?? []) as Emprestimo[];
  const parcelas = (parcData ?? []) as ParcelaEmprestimo[];

  return (
    <div className="space-y-6">
      <Cabecalho titulo="Simulador de Empréstimo" beta ajuda="emprestimos"
        descricao="Simule, registre e acompanhe empréstimos que você fez pra alguém ou pegou emprestado." />
      <AbasEmprestimo emprestimos={emprestimos} parcelas={parcelas} />
    </div>
  );
}
