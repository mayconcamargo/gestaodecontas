"use client";

import { useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export function CampoSenha({
  id, label, value, onChange, autoComplete, placeholder, required,
}: {
  id?: string; label: string; value: string; onChange: (v: string) => void;
  autoComplete?: string; placeholder?: string; required?: boolean;
}) {
  const idGerado = useId();
  const campoId = id ?? idGerado;
  const [visivel, setVisivel] = useState(false);

  return (
    <div>
      <label className="label" htmlFor={campoId}>{label}</label>
      <div className="relative">
        <input
          id={campoId}
          type={visivel ? "text" : "password"}
          required={required}
          autoComplete={autoComplete}
          className="campo pr-11"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
        />
        <button
          type="button"
          onClick={() => setVisivel((v) => !v)}
          aria-label={visivel ? "Esconder senha" : "Mostrar senha"}
          className="absolute right-0 top-0 h-11 w-11 flex items-center justify-center text-fraco hover:text-texto"
        >
          {visivel ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
        </button>
      </div>
    </div>
  );
}
