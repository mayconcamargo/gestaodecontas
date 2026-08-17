import Link from "next/link";
import { Landmark } from "lucide-react";
import { brl } from "@/lib/format";

export function CardPatrimonio({ total, qtdContas }: { total: number; qtdContas: number }) {
  return (
    <Link href="/patrimonio" className="card flex items-center justify-between gap-4 hover:border-tinta/40 transition">
      <div className="flex items-center gap-3">
        <span className="size-9 rounded-lg bg-tinta/10 text-tinta flex items-center justify-center shrink-0">
          <Landmark size={17} aria-hidden />
        </span>
        <div>
          <p className="rotulo">Patrimônio</p>
          <p className="text-sm text-fraco mt-0.5">
            {qtdContas > 0 ? `${qtdContas} conta(s) cadastrada(s)` : "Cadastre suas contas e investimentos"}
          </p>
        </div>
      </div>
      <span className="num text-xl shrink-0">{brl(total)}</span>
    </Link>
  );
}
