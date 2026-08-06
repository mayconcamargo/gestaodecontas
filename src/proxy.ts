import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const ROTAS_AUTH = ["/entrar", "/criar-conta"];
// "/esqueci-senha" é pública mas fica de fora de ROTAS_AUTH: ao confirmar o código,
// o usuário passa a ter uma sessão válida (recovery) e ainda precisa ver a etapa
// de nova senha antes de ser redirecionado para o dashboard.
const PUBLICAS = [...ROTAS_AUTH, "/auth", "/esqueci-senha"];

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();
  const { pathname } = request.nextUrl;

  if (!user && !PUBLICAS.some((r) => pathname.startsWith(r))) {
    const url = request.nextUrl.clone();
    url.pathname = "/entrar";
    return NextResponse.redirect(url);
  }

  if (user && ROTAS_AUTH.some((r) => pathname.startsWith(r))) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  // /api fora do proxy: rotas de API cuidam da própria autenticação (o
  // webhook do Mercado Pago, por exemplo, é uma chamada servidor-a-servidor
  // sem cookie de sessão nenhum — cair aqui redirecionava para /entrar e o
  // pagamento nunca era confirmado). manifest.webmanifest e sw.js também
  // ficam de fora pelo mesmo motivo: o navegador busca os dois sem sessão
  // nenhuma pra decidir se o app é "instalável" — mesmo bug, mesma causa.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|api/|manifest\\.webmanifest$|sw\\.js$|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
