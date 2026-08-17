import type { SubcontaExterna } from "@/lib/types";

const ARIA_LABEL = { saida: "Débito", entrada: "Crédito" };

/** Select de subconta do Patrimônio — usado em Lançamentos, Contas Fixas e Renda, sempre opcional. */
export function SeletorSubconta({ id, subcontas, value, onChange, className = "campo", rotulo = "saida", placeholder, disabled }: {
  id?: string; subcontas: SubcontaExterna[]; value: string; onChange: (v: string) => void;
  className?: string; rotulo?: "saida" | "entrada"; placeholder?: string; disabled?: boolean;
}) {
  const porConta = new Map<string, SubcontaExterna[]>();
  for (const s of subcontas) {
    const nomeConta = s.contas_externas?.nome ?? "Outras";
    porConta.set(nomeConta, [...(porConta.get(nomeConta) ?? []), s]);
  }

  return (
    <select id={id} className={`${className} ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
      value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled}
      aria-label={ARIA_LABEL[rotulo]}>
      <option value="">{placeholder ?? "Não afeta saldo"}</option>
      {[...porConta.entries()].map(([nomeConta, itens]) => (
        <optgroup key={nomeConta} label={nomeConta}>
          {itens.map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}
        </optgroup>
      ))}
    </select>
  );
}
