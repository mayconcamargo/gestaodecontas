import { redirect } from "next/navigation";
import { usuarioAtual } from "@/lib/supabase/server";
import { BarraLateral } from "@/components/layout/BarraLateral";

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const user = await usuarioAtual();
  if (!user) redirect("/entrar");

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[232px_1fr]">
      <BarraLateral email={user.email ?? ""} />
      <main className="p-5 lg:p-8 max-w-[1180px] mx-auto w-full">{children}</main>
    </div>
  );
}
