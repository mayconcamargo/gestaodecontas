"use client";

import { useState } from "react";
import { criarClienteNavegador } from "@/lib/supabase/client";
import { CampoSenha } from "@/components/auth/CampoSenha";
import { ChecklistSenha } from "@/components/auth/ChecklistSenha";
import { ConferenciaSenha } from "@/components/auth/ConferenciaSenha";
import { validarSenha } from "@/lib/senha";
import { useToast } from "@/components/layout/ToastProvider";

const MENSAGENS: Record<string, string> = {
  "Invalid login credentials": "Senha atual incorreta.",
};

export function FormAlterarSenha({ email }: { email: string }) {
  const supabase = criarClienteNavegador();
  const [senhaAtual, setSenhaAtual] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [msg, setMsg] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [carregando, setCarregando] = useState(false);
  const mostrarToast = useToast();

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);

    if (!senhaAtual) { setMsg({ tipo: "erro", texto: "Informe sua senha atual." }); return; }
    const problema = validarSenha(senha);
    if (problema) { setMsg({ tipo: "erro", texto: "Sua nova senha ainda não atende a todos os requisitos abaixo." }); return; }
    if (senha !== confirmarSenha) { setMsg({ tipo: "erro", texto: "As senhas devem ser iguais." }); return; }

    setCarregando(true);
    const { error: erroLogin } = await supabase.auth.signInWithPassword({ email, password: senhaAtual });
    if (erroLogin) {
      setCarregando(false);
      setMsg({ tipo: "erro", texto: MENSAGENS[erroLogin.message] ?? erroLogin.message });
      return;
    }

    const { error } = await supabase.auth.updateUser({ password: senha });
    setCarregando(false);
    if (error) { setMsg({ tipo: "erro", texto: MENSAGENS[error.message] ?? error.message }); return; }

    setSenhaAtual(""); setSenha(""); setConfirmarSenha("");
    mostrarToast("Senha alterada com sucesso.");
  }

  return (
    <form onSubmit={enviar} className="card space-y-4">
      <h2 className="text-base">Alterar senha</h2>

      <CampoSenha id="senha-atual" label="Senha atual" value={senhaAtual} onChange={setSenhaAtual}
        autoComplete="current-password" placeholder="digite sua senha atual" />

      <div>
        <CampoSenha id="nova-senha-perfil" label="Nova senha" value={senha} onChange={setSenha}
          autoComplete="new-password" placeholder="crie uma senha nova" />
        <ChecklistSenha senha={senha} />
      </div>

      <div>
        <CampoSenha id="confirmar-nova-senha-perfil" label="Confirmar nova senha" value={confirmarSenha} onChange={setConfirmarSenha}
          autoComplete="new-password" placeholder="repita a senha nova" />
        <ConferenciaSenha senha={senha} confirmarSenha={confirmarSenha} />
      </div>

      <div className="flex items-center gap-3">
        <button className="btn" disabled={carregando}>
          {carregando ? "Salvando..." : "Alterar senha"}
        </button>
        {msg && (
          <span className={`text-sm ${msg.tipo === "ok" ? "text-prioridade" : "text-alerta"}`}>{msg.texto}</span>
        )}
      </div>
    </form>
  );
}
