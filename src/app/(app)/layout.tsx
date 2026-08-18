import { redirect } from "next/navigation";
import { usuarioAtual, criarClienteServidor } from "@/lib/supabase/server";
import { AppShell } from "@/components/layout/AppShell";

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const user = await usuarioAtual();
  if (!user) redirect("/entrar");

  const supabase = await criarClienteServidor();
  const { data: config } = await supabase.from("configuracoes")
    .select("menu_itens_ocultos, atualizacoes_vistas_em").eq("user_id", user.id).maybeSingle();

  return (
    <AppShell email={user.email ?? ""} itensOcultos={config?.menu_itens_ocultos ?? []}
      atualizacoesVistasEm={config?.atualizacoes_vistas_em ?? null}>
      {children}
    </AppShell>
  );
}
