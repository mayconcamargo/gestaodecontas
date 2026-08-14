"use client";

import { useRef, useState, useTransition } from "react";
import { Paperclip, X } from "lucide-react";
import { enviarSuporte } from "@/app/(app)/configuracoes/acoes";
import { useToast } from "@/components/layout/ToastProvider";

const TIPOS = [
  { valor: "problema", nome: "Reportar um problema" },
  { valor: "melhoria", nome: "Sugerir uma melhoria" },
  { valor: "duvida", nome: "Tirar uma dúvida" },
];

const MAX_ANEXOS = 10;
const ANEXO_TAMANHO_MAXIMO_TOTAL = 17 * 1024 * 1024;

export function FormSuporte({ email }: { email: string }) {
  const [tipo, setTipo] = useState("problema");
  const [mensagem, setMensagem] = useState("");
  const [anexos, setAnexos] = useState<File[]>([]);
  const [msg, setMsg] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [enviando, iniciar] = useTransition();
  const inputAnexoRef = useRef<HTMLInputElement>(null);
  const mostrarToast = useToast();

  function escolherAnexos(e: React.ChangeEvent<HTMLInputElement>) {
    const novos = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (novos.length === 0) return;
    setMsg(null);

    if (novos.some((f) => !/^(image|video)\//.test(f.type))) {
      setMsg({ tipo: "erro", texto: "Cada anexo precisa ser uma imagem ou um vídeo." });
      return;
    }

    const combinados = [...anexos, ...novos];
    if (combinados.length > MAX_ANEXOS) {
      setMsg({ tipo: "erro", texto: `Você pode enviar no máximo ${MAX_ANEXOS} anexos.` });
      return;
    }
    if (combinados.reduce((soma, f) => soma + f.size, 0) > ANEXO_TAMANHO_MAXIMO_TOTAL) {
      setMsg({ tipo: "erro", texto: "O total dos anexos precisa ficar até 17 MB (limite de envio por email)." });
      return;
    }

    setAnexos(combinados);
  }

  function removerAnexo(indice: number) {
    setAnexos((atual) => atual.filter((_, i) => i !== indice));
  }

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);

    if (mensagem.trim().length < 10) {
      setMsg({ tipo: "erro", texto: "Descreva com mais detalhes (mínimo 10 caracteres)." });
      return;
    }

    const formData = new FormData();
    formData.set("tipo", tipo);
    formData.set("mensagem", mensagem);
    anexos.forEach((arquivo) => formData.append("anexo", arquivo));

    iniciar(async () => {
      const r = await enviarSuporte(formData);
      if (r?.erro) { setMsg({ tipo: "erro", texto: r.erro }); return; }
      mostrarToast("Mensagem enviada! Vamos responder no seu email em breve.");
      setMensagem("");
      setAnexos([]);
    });
  }

  return (
    <form onSubmit={enviar} className="card space-y-4">
      <div>
        <h2 className="text-base">Fale com o suporte</h2>
        <p className="text-sm text-fraco mt-1">
          Relate um problema ou sugira uma melhoria. Respondemos no seu email ({email}).
        </p>
      </div>

      <div>
        <label className="label" htmlFor="suporte-tipo">Tipo</label>
        <select id="suporte-tipo" className="campo" value={tipo} onChange={(e) => setTipo(e.target.value)}>
          {TIPOS.map((t) => (
            <option key={t.valor} value={t.valor}>{t.nome}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="label" htmlFor="suporte-mensagem">Mensagem</label>
        <textarea id="suporte-mensagem" className="campo min-h-32 py-2.5" value={mensagem}
          onChange={(e) => setMensagem(e.target.value)}
          placeholder="Descreva o problema ou a ideia de melhoria..." />
      </div>

      <div>
        <label className="label" htmlFor="suporte-anexo">Anexos (opcional)</label>
        <input ref={inputAnexoRef} id="suporte-anexo" type="file" accept="image/*,video/*" multiple
          onChange={escolherAnexos} className="hidden" />

        {anexos.length > 0 && (
          <ul className="space-y-1.5 mb-2">
            {anexos.map((arquivo, i) => (
              <li key={`${arquivo.name}-${i}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-linha px-3 h-11 text-sm">
                <span className="flex items-center gap-2 truncate">
                  <Paperclip size={15} className="text-fraco shrink-0" aria-hidden />
                  <span className="truncate">{arquivo.name}</span>
                </span>
                <button type="button" onClick={() => removerAnexo(i)} aria-label={`Remover ${arquivo.name}`}
                  className="text-fraco hover:text-alerta shrink-0">
                  <X size={15} />
                </button>
              </li>
            ))}
          </ul>
        )}

        {anexos.length < MAX_ANEXOS && (
          <button type="button" onClick={() => inputAnexoRef.current?.click()} className="btn btn-claro w-full uppercase">
            <Paperclip size={15} aria-hidden /> Inserir anexo
          </button>
        )}
        <p className="text-xs text-fraco mt-1.5">Imagem ou vídeo, até {MAX_ANEXOS} arquivos e 17 MB no total.</p>
      </div>

      <div className="flex items-center gap-3">
        <button className="btn" disabled={enviando}>
          {enviando ? "Enviando..." : "Enviar mensagem"}
        </button>
        {msg && (
          <span className={`text-sm ${msg.tipo === "ok" ? "text-prioridade" : "text-alerta"}`}>{msg.texto}</span>
        )}
      </div>
    </form>
  );
}
