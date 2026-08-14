"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

const CHAVE_TEMA = "camfinx-tema";
type Tema = "light" | "dark";

export function AlternadorTema() {
  const [tema, setTema] = useState<Tema>("light");

  useEffect(() => {
    const salvo = localStorage.getItem(CHAVE_TEMA) as Tema | null;
    if (salvo) {
      document.documentElement.setAttribute("data-theme", salvo);
      setTema(salvo);
    } else {
      setTema(window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    }
  }, []);

  function alternar() {
    const novo: Tema = tema === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", novo);
    localStorage.setItem(CHAVE_TEMA, novo);
    setTema(novo);
  }

  return (
    <button type="button" onClick={alternar}
      className="w-full flex items-center gap-2.5 px-4 h-11 text-sm text-texto hover:bg-papel text-left">
      {tema === "dark" ? <Sun size={16} aria-hidden /> : <Moon size={16} aria-hidden />}
      {tema === "dark" ? "Modo claro" : "Modo escuro"}
    </button>
  );
}
