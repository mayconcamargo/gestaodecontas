"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { criarClienteNavegador } from "@/lib/supabase/client";

const MENSAGENS: Record<string, string> = {
  "Invalid login credentials": "E-mail ou senha não conferem.",
  "User already registered": "Esse e-mail já tem conta. Use a opção de entrar.",
  "Password should be at least 6 characters": "A senha precisa de pelo menos 6 caracteres.",
};

export function FormularioAuth({ modo }: { modo: "entrar" | "criar" }) {
  const router = useRouter();
  const supabase = criarClienteNavegador();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setCarregando(true); setErro(null); setAviso(null);

    const { data, error } =
      modo === "entrar"
        ? await supabase.auth.signInWithPassword({ email, password: senha })
        : await supabase.auth.signUp({
            email, password: senha,
            options: { emailRedirectTo: `${location.origin}/auth/callback` },
          });

    setCarregando(false);
    if (error) { setErro(MENSAGENS[error.message] ?? error.message); return; }
    if (modo === "criar" && !data.session) {
      setAviso("Conta criada. Confirme pelo link que enviamos para o seu e-mail.");
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  // Login com Google desativado por enquanto (provedor não configurado no Supabase).
  // Para reativar: configure o provedor Google em Authentication > Providers no Supabase
  // (veja a seção 5 do guia), descomente a função abaixo e o botão no formulário.
  // async function entrarComGoogle() {
  //   await supabase.auth.signInWithOAuth({
  //     provider: "google",
  //     options: { redirectTo: `${location.origin}/auth/callback` },
  //   });
  // }

  return (
    <form onSubmit={enviar} className="space-y-4">
      <div>
        <label className="label" htmlFor="email">E-mail</label>
        <input id="email" type="email" required autoComplete="email" className="campo"
          value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@email.com" />
      </div>

      <div>
        <label className="label" htmlFor="senha">Senha</label>
        <input id="senha" type="password" required minLength={6} className="campo"
          autoComplete={modo === "entrar" ? "current-password" : "new-password"}
          value={senha} onChange={(e) => setSenha(e.target.value)} placeholder="mínimo 6 caracteres" />
      </div>

      {erro && <p className="text-sm text-alerta">{erro}</p>}
      {aviso && <p className="text-sm text-prioridade">{aviso}</p>}

      <button type="submit" className="btn w-full" disabled={carregando}>
        {carregando ? "Um instante..." : modo === "entrar" ? "Entrar" : "Criar conta"}
      </button>

      {/* <div className="flex items-center gap-3 py-1">
        <span className="h-px flex-1 bg-linha" />
        <span className="text-xs text-fraco">ou</span>
        <span className="h-px flex-1 bg-linha" />
      </div>

      <button type="button" onClick={entrarComGoogle} className="btn btn-claro w-full">
        Continuar com a conta Google
      </button> */}

      <p className="text-sm text-fraco text-center pt-2">
        {modo === "entrar" ? (
          <>Ainda não tem conta? <Link href="/criar-conta" className="text-tinta underline underline-offset-4">Criar agora</Link></>
        ) : (
          <>Já tem conta? <Link href="/entrar" className="text-tinta underline underline-offset-4">Entrar</Link></>
        )}
      </p>
    </form>
  );
}
