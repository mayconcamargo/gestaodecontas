import { Select } from "@/components/ui/Select";
import type { GrupoSelect, SubcontaExterna } from "@/lib/types";

const ARIA_LABEL = { saida: "Débito", entrada: "Crédito" };

/** Select de subconta do Patrimônio — usado em Lançamentos, Contas Fixas e Renda, sempre opcional. */
export function SeletorSubconta({ id, subcontas, value, onChange, className = "", rotulo = "saida", placeholder, disabled }: {
  id?: string; subcontas: SubcontaExterna[]; value: string; onChange: (v: string) => void;
  className?: string; rotulo?: "saida" | "entrada"; placeholder?: string; disabled?: boolean;
}) {
  const porConta = new Map<string, SubcontaExterna[]>();
  for (const s of subcontas) {
    const nomeConta = s.contas_externas?.nome ?? "Outras";
    porConta.set(nomeConta, [...(porConta.get(nomeConta) ?? []), s]);
  }
  const grupos: GrupoSelect[] = [...porConta.entries()].map(([nomeConta, itens]) => ({
    rotulo: nomeConta,
    opcoes: itens.map((s) => ({ value: s.id, label: s.nome })),
  }));

  return (
    <Select id={id} grupos={grupos} value={value} onChange={onChange} disabled={disabled}
      ariaLabel={ARIA_LABEL[rotulo]} placeholder={placeholder ?? "Não afeta saldo"} className={className} />
  );
}
