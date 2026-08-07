"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { criarClienteNavegador } from "@/lib/supabase/client";
import { CampoSenha } from "./CampoSenha";
import { ChecklistSenha } from "./ChecklistSenha";
import { ConferenciaSenha } from "./ConferenciaSenha";
import { validarSenha } from "@/lib/senha";

const MENSAGENS: Record<string, string> = {
  "Invalid login credentials": "E-mail ou senha não conferem.",
  "User already registered": "Esse e-mail já tem conta. Use a opção de entrar.",
  "Password should be at least 6 characters": "A senha precisa de pelo menos 6 caracteres.",
  "Email not confirmed": "Confirme seu e-mail antes de entrar (olha também a caixa de spam).",
  "Signup requires a valid password": "Digite uma senha válida.",
  "Unable to validate email address: invalid format": "Esse e-mail não parece válido.",
};

/**
 * O Supabase Auth (GoTrue) devolve mensagens genéricas em inglês pra falhas
 * do lado do servidor (gatilho do banco, envio de e-mail, limite de taxa) —
 * mapeamos os casos conhecidos e, pro resto, mostramos o motivo original
 * (em vez de esconder tudo atrás de "algo deu errado") pra dar pra
 * diagnosticar o que aconteceu.
 */
function mensagemErro(mensagem: string | undefined | null): string {
  if (!mensagem || typeof mensagem !== "string") {
    return "Não foi possível concluir agora por um erro inesperado. Tente novamente em instantes.";
  }
  if (MENSAGENS[mensagem]) return MENSAGENS[mensagem];
  if (/rate limit|too many requests/i.test(mensagem)) {
    return "Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente de novo.";
  }
  if (/database error/i.test(mensagem)) {
    return `Não foi possível concluir o cadastro por um erro interno ("${mensagem}"). Tente de novo em instantes; se continuar, avise o suporte com essa mensagem.`;
  }
  if (/confirmation email|error sending/i.test(mensagem)) {
    return `Sua conta pode ter sido criada, mas o e-mail de confirmação não foi enviado ("${mensagem}"). Tente entrar; se não conseguir, avise o suporte.`;
  }
  return mensagem;
}

export function FormularioAuth({ modo }: { modo: "entrar" | "criar" }) {
  const router = useRouter();
  const supabase = criarClienteNavegador();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null); setAviso(null);

    if (!email.trim()) { setErro("Preencha o e-mail."); return; }

    if (modo === "criar") {
      const problema = validarSenha(senha);
      if (problema) { setErro("Sua senha ainda não atende a todos os requisitos abaixo."); return; }
      if (senha !== confirmarSenha) { return; }
    }

    setCarregando(true);

    try {
      const { data, error } =
        modo === "entrar"
          ? await supabase.auth.signInWithPassword({ email, password: senha })
          : await supabase.auth.signUp({
              email, password: senha,
              options: { emailRedirectTo: `${location.origin}/auth/callback` },
            });

      if (error) {
        console.error("Erro ao autenticar:", error);
        setErro(mensagemErro(error.message));
        return;
      }
      if (modo === "criar" && !data.session) {
        setAviso("Conta criada. Confirme pelo link que enviamos para o seu e-mail.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      console.error("Falha inesperada ao autenticar:", err);
      setErro("Não foi possível concluir agora. Verifique sua conexão e tente novamente.");
    } finally {
      setCarregando(false);
    }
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
    <form onSubmit={enviar} noValidate className="space-y-4">
      <div>
        <label className="label" htmlFor="email">E-mail</label>
        <input id="email" type="email" required autoComplete="email" className="campo"
          value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@email.com" />
      </div>

      <div>
        <CampoSenha
          id="senha"
          label="Senha"
          value={senha}
          onChange={setSenha}
          required
          autoComplete={modo === "entrar" ? "current-password" : "new-password"}
          placeholder={modo === "criar" ? "crie uma senha" : "sua senha"}
        />
        {modo === "criar" && <ChecklistSenha senha={senha} />}
        {modo === "entrar" && (
          <p className="text-right mt-1.5">
            <Link href="/esqueci-senha" className="text-xs text-fraco underline underline-offset-4 hover:text-tinta">
              Esqueci minha senha
            </Link>
          </p>
        )}
      </div>

      {modo === "criar" && (
        <div>
          <CampoSenha
            id="confirmar-senha"
            label="Confirmar senha"
            value={confirmarSenha}
            onChange={setConfirmarSenha}
            required
            autoComplete="new-password"
            placeholder="repita a senha"
          />
          <ConferenciaSenha senha={senha} confirmarSenha={confirmarSenha} />
        </div>
      )}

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
