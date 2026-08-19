"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";
import type { OpcaoSelect, GrupoSelect } from "@/lib/types";

type Posicao = { left: number; width: number; top?: number; bottom?: number };

const ALTURA_ESTIMADA_PAINEL = 280;

/**
 * Dropdown customizado (não um <select> nativo) — resolve o menu feio do
 * navegador. Sempre portala pro document.body: a posição já precisa ser
 * calculada via getBoundingClientRect() do gatilho de qualquer forma (pra
 * decidir abrir pra cima/baixo), então portalar de graça evita ser cortado
 * por overflow/z-index de containers pais (ex.: dentro de uma <tr>, caso de
 * LinhaLancamento — um <select> nativo escapa do layout da tabela "de
 * graça", um popover absolute não escaparia sem isso).
 */
export function Select({
  id, value, onChange, opcoes, grupos, placeholder = "Selecione...", ariaLabel, className = "", disabled,
}: {
  id?: string; value: string; onChange: (v: string) => void;
  opcoes?: OpcaoSelect[]; grupos?: GrupoSelect[];
  placeholder?: string; ariaLabel?: string; className?: string; disabled?: boolean;
}) {
  const baseId = useId();
  const [aberto, setAberto] = useState(false);
  const [posicao, setPosicao] = useState<Posicao | null>(null);
  const [ativo, setAtivo] = useState(0);
  const gatilhoRef = useRef<HTMLButtonElement>(null);
  const painelRef = useRef<HTMLDivElement>(null);
  const buscaRef = useRef("");
  const buscaTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const gruposEfetivos: GrupoSelect[] = grupos ?? [{ rotulo: "", opcoes: opcoes ?? [] }];
  const itens = gruposEfetivos.flatMap((g) => g.opcoes);
  const selecionado = itens.find((o) => o.value === value);

  function calcularPosicao() {
    const rect = gatilhoRef.current?.getBoundingClientRect();
    if (!rect) return;
    const espacoAbaixo = window.innerHeight - rect.bottom;
    const cabeEmbaixo = espacoAbaixo >= ALTURA_ESTIMADA_PAINEL || rect.top < ALTURA_ESTIMADA_PAINEL;
    setPosicao(
      cabeEmbaixo
        ? { left: rect.left, width: rect.width, top: rect.bottom + 4 }
        : { left: rect.left, width: rect.width, bottom: window.innerHeight - rect.top + 4 }
    );
  }

  function abrir() {
    if (disabled || !itens.length) return;
    calcularPosicao();
    const idxAtual = itens.findIndex((o) => o.value === value);
    setAtivo(idxAtual >= 0 ? idxAtual : 0);
    setAberto(true);
  }

  function fechar() {
    setAberto(false);
  }

  function selecionar(v: string) {
    onChange(v);
    fechar();
    gatilhoRef.current?.focus();
  }

  useEffect(() => {
    if (!aberto) return;

    function aoClicarFora(e: MouseEvent) {
      const alvo = e.target as Node;
      if (gatilhoRef.current?.contains(alvo) || painelRef.current?.contains(alvo)) return;
      fechar();
    }
    function aoRolar(e: Event) {
      if (painelRef.current && e.target instanceof Node && painelRef.current.contains(e.target)) return;
      fechar();
    }
    document.addEventListener("mousedown", aoClicarFora);
    window.addEventListener("scroll", aoRolar, true);
    window.addEventListener("resize", fechar);
    return () => {
      document.removeEventListener("mousedown", aoClicarFora);
      window.removeEventListener("scroll", aoRolar, true);
      window.removeEventListener("resize", fechar);
    };
  }, [aberto]);

  useEffect(() => () => { if (buscaTimeoutRef.current) clearTimeout(buscaTimeoutRef.current); }, []);

  function moverAtivo(delta: number) {
    if (!itens.length) return;
    setAtivo((atual) => {
      let proximo = atual;
      for (let i = 0; i < itens.length; i++) {
        proximo = (proximo + delta + itens.length) % itens.length;
        if (!itens[proximo].disabled) return proximo;
      }
      return atual;
    });
  }

  function aoTeclar(e: React.KeyboardEvent) {
    if (disabled) return;
    if (!aberto) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) { e.preventDefault(); abrir(); }
      return;
    }
    switch (e.key) {
      case "ArrowDown": e.preventDefault(); moverAtivo(1); break;
      case "ArrowUp": e.preventDefault(); moverAtivo(-1); break;
      case "Home": e.preventDefault(); setAtivo(0); break;
      case "End": e.preventDefault(); setAtivo(itens.length - 1); break;
      case "Enter":
      case " ":
        e.preventDefault();
        if (itens[ativo] && !itens[ativo].disabled) selecionar(itens[ativo].value);
        break;
      case "Escape":
        e.preventDefault();
        fechar();
        break;
      case "Tab":
        fechar();
        break;
      default:
        if (e.key.length === 1) {
          if (buscaTimeoutRef.current) clearTimeout(buscaTimeoutRef.current);
          buscaRef.current += e.key.toLowerCase();
          const idx = itens.findIndex((o) => o.label.toLowerCase().startsWith(buscaRef.current));
          if (idx >= 0) setAtivo(idx);
          buscaTimeoutRef.current = setTimeout(() => { buscaRef.current = ""; }, 600);
        }
    }
  }

  return (
    <>
      <button type="button" id={id} ref={gatilhoRef} disabled={disabled}
        role="combobox" aria-haspopup="listbox" aria-expanded={aberto} aria-label={ariaLabel}
        aria-controls={`${baseId}-listbox`} aria-activedescendant={aberto ? `${baseId}-${ativo}` : undefined}
        onClick={() => (aberto ? fechar() : abrir())} onKeyDown={aoTeclar}
        className={`campo w-full flex items-center gap-2 text-left ${
          disabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer"} ${className}`}>
        <span className={`flex-1 truncate ${selecionado ? "" : "text-fraco"}`}>
          {selecionado ? selecionado.label : placeholder}
        </span>
        <ChevronDown size={16} className="text-fraco shrink-0" aria-hidden />
      </button>

      {aberto && posicao && createPortal(
        <div ref={painelRef} id={`${baseId}-listbox`} role="listbox" tabIndex={-1} onKeyDown={aoTeclar}
          style={{ position: "fixed", left: posicao.left, width: posicao.width, top: posicao.top, bottom: posicao.bottom }}
          className="z-50 max-h-72 overflow-y-auto bg-superficie border border-linha rounded-xl shadow-lg py-1">
          {itens.length === 0 && <p className="px-3 py-2 text-sm text-fraco">Nenhuma opção.</p>}
          {gruposEfetivos.map((grupo, gi) => grupo.opcoes.length === 0 ? null : (
            <div key={gi}>
              {grupo.rotulo && (
                <p className="px-3 pt-2 pb-1 text-[10px] font-medium uppercase tracking-wide text-fraco">{grupo.rotulo}</p>
              )}
              {grupo.opcoes.map((opcao) => {
                const idx = itens.indexOf(opcao);
                const ehAtivo = idx === ativo;
                const ehSelecionado = opcao.value === value;
                return (
                  <button key={opcao.value} type="button" id={`${baseId}-${idx}`} role="option"
                    aria-selected={ehSelecionado} disabled={opcao.disabled}
                    onMouseEnter={() => setAtivo(idx)}
                    onClick={() => !opcao.disabled && selecionar(opcao.value)}
                    className={`w-full flex items-center gap-2 px-3 py-2 text-sm text-left transition ${
                      opcao.disabled ? "text-fraco/60 cursor-not-allowed" : "cursor-pointer"} ${
                      ehAtivo && !opcao.disabled ? "bg-tinta/10" : ""} ${
                      ehSelecionado ? "text-tinta font-medium" : "text-texto"}`}>
                    <span className="flex-1 truncate">{opcao.label}</span>
                    {ehSelecionado && <Check size={14} className="shrink-0" aria-hidden />}
                  </button>
                );
              })}
            </div>
          ))}
        </div>,
        document.body
      )}
    </>
  );
}
