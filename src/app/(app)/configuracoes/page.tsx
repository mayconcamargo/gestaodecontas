import { Check, Lock } from "lucide-react";
import { Cabecalho } from "@/components/layout/Cabecalho";
import { FormPercentuais } from "@/components/configuracoes/FormPercentuais";
import { BotaoUpgrade } from "@/components/configuracoes/BotaoUpgrade";
import { sair } from "../sessao";
import { criarClienteServidor, usuarioAtual } from "@/lib/supabase/server";
import { obterAssinatura, LIMITE_GRATIS, PRECO_PRO, PRECO_TABELA_PRO } from "@/lib/planos";
import { brl } from "@/lib/format";
import type { Config } from "@/lib/types";

const ROTULO_STATUS: Record<string, string> = {
  ativa: "Ativa",
  pendente: "Pagamento pendente",
  cancelada: "Cancelada",
  atrasada: "Pagamento atrasado",
};

export default async function Configuracoes() {
  const supabase = await criarClienteServidor();
  const [user, { data }, assinatura] = await Promise.all([
    usuarioAtual(),
    supabase.from("configuracoes")
      .select("pct_necessidades, pct_desejos, pct_prioridades").maybeSingle(),
    obterAssinatura(),
  ]);

  const config = (data ?? { pct_necessidades: 50, pct_desejos: 30, pct_prioridades: 20 }) as Config;

  return (
    <div className="space-y-6 max-w-2xl">
      <Cabecalho titulo="Configurações" descricao="Ajuste a divisão da sua renda." />

      <section className="card">
        <div className="flex items-center justify-between gap-4 mb-1">
          <h2 className="text-base">Plano</h2>
          <span className={`text-xs px-2 py-1 rounded-lg border ${
            assinatura.plano === "pro" ? "border-prioridade/40 text-prioridade" : "border-linha text-fraco"}`}>
            {assinatura.plano === "pro" ? "Vitalício" : "Grátis"} · {ROTULO_STATUS[assinatura.status]}
          </span>
        </div>

        {assinatura.plano === "pro" ? (
          <p className="text-sm text-fraco mt-2">
            Seu acesso Pro está {assinatura.status === "ativa" ? "ativo, para sempre" : ROTULO_STATUS[assinatura.status].toLowerCase()}.
            Lançamentos e categorias sem limite, incluindo as 15 categorias padrão do método.
          </p>
        ) : (
          <>
            <p className="text-sm text-fraco mt-2 mb-4">
              Grátis para experimentar, pago uma única vez para não largar mais — sem mensalidade.
            </p>
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="rounded-xl border border-linha p-4">
                <span className="text-[10px] font-medium tracking-wide uppercase text-fraco">Grátis</span>
                <p className="text-sm mt-1 mb-3">Modo de experimentação</p>
                <p className="text-2xl">{brl(0)}</p>
                <ul className="text-xs text-fraco mt-3 space-y-1.5">
                  <li className="flex items-center gap-1.5">
                    <Check size={13} className="text-prioridade shrink-0" />
                    Até {LIMITE_GRATIS.lancamentosPorMes} lançamentos por mês
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Check size={13} className="text-prioridade shrink-0" />
                    Até {LIMITE_GRATIS.categoriasPersonalizadas} categorias próprias
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Check size={13} className="text-prioridade shrink-0" />
                    Dashboard básico - Trilho e cards
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Lock size={13} className="text-fraco shrink-0" />
                    Categorias padrões bloqueadas
                  </li>
                </ul>
              </div>
              <div className="rounded-xl border-2 border-prioridade/50 p-4 relative overflow-hidden">
                <span className="absolute right-3 top-3 text-[10px] font-semibold tracking-wide uppercase text-prioridade bg-prioridade/10 px-2 py-0.5 rounded-full">
                  Recomendado
                </span>
                <span className="text-[10px] font-medium tracking-wide uppercase text-prioridade">Vitalício</span>
                <p className="text-sm mt-1 mb-3">Tudo liberado, para sempre</p>
                <p className="text-xs text-fraco line-through">{brl(PRECO_TABELA_PRO)}</p>
                <p className="text-2xl">{brl(PRECO_PRO)}</p>
                <ul className="text-xs text-fraco mt-3 space-y-1.5">
                  <li className="flex items-center gap-1.5">
                    <Check size={13} className="text-prioridade shrink-0" />
                    Lançamentos e categorias sem limite
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Check size={13} className="text-prioridade shrink-0" />
                    Evolução mensal e por categorias
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Check size={13} className="text-prioridade shrink-0" />
                    Contas fixas automatizadas sem limite
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Check size={13} className="text-prioridade shrink-0" />
                    Múltiplas contas/rendas
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Check size={13} className="text-prioridade shrink-0" />
                    Cobrança única · vitalícia (sem mensalidade)
                  </li>
                </ul>
              </div>
            </div>
            <div className="mt-4">
              <BotaoUpgrade />
            </div>
          </>
        )}
      </section>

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
