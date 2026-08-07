import { redirect } from "next/navigation";
import { usuarioAtual, criarClienteServidor } from "@/lib/supabase/server";
import { BarraLateral } from "@/components/layout/BarraLateral";
import { GatePlano } from "@/components/layout/GatePlano";
import { obterAssinatura, acessoLiberado, trialExpirado, sincronizarStatusConta, contaSemBloqueio } from "@/lib/planos";
import type { StatusConta } from "@/lib/types";

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const user = await usuarioAtual();
  if (!user) redirect("/entrar");

  const supabase = await criarClienteServidor();
  const [{ data: config }, { data: perfil }, assinatura] = await Promise.all([
    supabase.from("configuracoes").select("menu_itens_ocultos").eq("user_id", user.id).maybeSingle(),
    supabase.from("perfis").select("status").eq("user_id", user.id).maybeSingle(),
    obterAssinatura(),
  ]);

  // sincronizarStatusConta só mantém `perfis.status` em dia como cache (uso
  // futuro/administrativo) — quem decide o bloqueio de verdade é sempre
  // acessoLiberado(assinatura), que já embute a rede de segurança do trial.
  if (!contaSemBloqueio(user.email)) {
    const statusAtual = ((perfil?.status as StatusConta | undefined) ?? "ativo");
    await sincronizarStatusConta(assinatura, statusAtual);
  }

  if (!contaSemBloqueio(user.email) && !acessoLiberado(assinatura)) {
    const motivo = trialExpirado(assinatura)
      ? "Seus 30 dias grátis terminaram. Escolha um plano para continuar."
      : "Sua assinatura não está ativa no momento. Escolha um plano para continuar.";
    return <GatePlano email={user.email ?? ""} motivo={motivo} />;
  }

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[232px_1fr]">
      <BarraLateral email={user.email ?? ""} itensOcultos={config?.menu_itens_ocultos ?? []} />
      <main className="p-5 lg:p-8 max-w-[1180px] mx-auto w-full">{children}</main>
    </div>
  );
}
