"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { criarClienteNavegador } from "@/lib/supabase/client";
import { CampoSenha } from "./CampoSenha";
import { ChecklistSenha } from "./ChecklistSenha";
import { ConferenciaSenha } from "./ConferenciaSenha";
import { validarSenha } from "@/lib/senha";

type Etapa = "email" | "codigo" | "nova-senha";

const MENSAGENS: Record<string, string> = {
  "Token has expired or is invalid": "Código inválido ou expirado. Confira o e-mail ou peça um novo código.",
};

export function FormularioEsqueciSenha() {
  const router = useRouter();
  const supabase = criarClienteNavegador();
  const [etapa, setEtapa] = useState<Etapa>("email");
  const [email, setEmail] = useState("");
  const [codigo, setCodigo] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  async function enviarEmail(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    if (!email.trim()) { setErro("Preencha o e-mail."); return; }
    setCarregando(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    setCarregando(false);
    if (error) { setErro(MENSAGENS[error.message] ?? error.message); return; }
    setEtapa("codigo");
  }

  async function confirmarCodigo(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    setCarregando(true);
    const { error } = await supabase.auth.verifyOtp({ email, token: codigo, type: "recovery" });
    setCarregando(false);
    if (error) { setErro(MENSAGENS[error.message] ?? error.message); return; }
    setEtapa("nova-senha");
  }

  async function salvarNovaSenha(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);

    const problema = validarSenha(senha);
    if (problema) { setErro("Sua senha ainda não atende a todos os requisitos abaixo."); return; }
    if (senha !== confirmarSenha) { return; }

    setCarregando(true);
    const { error } = await supabase.auth.updateUser({ password: senha });
    setCarregando(false);
    if (error) { setErro(MENSAGENS[error.message] ?? error.message); return; }
    router.push("/dashboard");
    router.refresh();
  }

  if (etapa === "email") {
    return (
      <form onSubmit={enviarEmail} noValidate className="space-y-4">
        <div>
          <label className="label" htmlFor="email">E-mail</label>
          <input id="email" type="email" required autoComplete="email" className="campo"
            value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@email.com" />
        </div>

        {erro && <p className="text-sm text-alerta">{erro}</p>}

        <button type="submit" className="btn w-full" disabled={carregando}>
          {carregando ? "Enviando..." : "Enviar código"}
        </button>

        <p className="text-sm text-fraco text-center pt-2">
          <Link href="/entrar" className="text-tinta underline underline-offset-4">Voltar para entrar</Link>
        </p>
      </form>
    );
  }

  if (etapa === "codigo") {
    return (
      <form onSubmit={confirmarCodigo} className="space-y-4">
        <p className="text-sm text-fraco -mt-1">
          Enviamos um código para <strong className="text-tinta">{email}</strong>. Confira sua caixa de entrada (e o spam).
        </p>

        <div>
          <label className="label" htmlFor="codigo">Código recebido por e-mail</label>
          <input id="codigo" required inputMode="numeric" autoComplete="one-time-code"
            className="campo num text-center text-lg tracking-[0.2em]"
            value={codigo} onChange={(e) => setCodigo(e.target.value)} placeholder="00000000" maxLength={10} />
        </div>

        {erro && <p className="text-sm text-alerta">{erro}</p>}

        <button type="submit" className="btn w-full" disabled={carregando}>
          {carregando ? "Confirmando..." : "Confirmar código"}
        </button>

        <button type="button" onClick={() => setEtapa("email")} className="btn btn-claro w-full">
          Usar outro e-mail
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={salvarNovaSenha} className="space-y-4">
      <div>
        <CampoSenha id="nova-senha" label="Nova senha" value={senha} onChange={setSenha}
          required autoComplete="new-password" placeholder="crie uma senha nova" />
        <ChecklistSenha senha={senha} />
      </div>

      <div>
        <CampoSenha id="confirmar-nova-senha" label="Confirmar nova senha" value={confirmarSenha} onChange={setConfirmarSenha}
          required autoComplete="new-password" placeholder="repita a senha" />
        <ConferenciaSenha senha={senha} confirmarSenha={confirmarSenha} />
      </div>

      {erro && <p className="text-sm text-alerta">{erro}</p>}

      <button type="submit" className="btn w-full" disabled={carregando}>
        {carregando ? "Salvando..." : "Salvar nova senha"}
      </button>
    </form>
  );
}
