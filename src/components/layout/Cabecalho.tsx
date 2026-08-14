import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { SeletorMes } from "./SeletorMes";
import { SeloBeta } from "./SeloBeta";

export function Cabecalho({ titulo, descricao, mes, acao, voltarPara, beta }: {
  titulo: string; descricao: string; mes?: string; acao?: React.ReactNode; voltarPara?: string; beta?: boolean;
}) {
  return (
    <header className="flex flex-col sm:flex-row sm:flex-wrap gap-4 sm:items-end justify-between mb-6">
      <div>
        {voltarPara && (
          <Link href={voltarPara}
            className="inline-flex items-center gap-1 text-sm text-fraco hover:text-texto mb-2">
            <ArrowLeft size={15} /> Voltar
          </Link>
        )}
        <div className="flex items-center gap-2">
          <h1 className="text-3xl">{titulo}</h1>
          {beta && <SeloBeta />}
        </div>
        <p className="text-sm text-fraco mt-1">{descricao}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {mes && <SeletorMes mes={mes} />}
        {acao}
      </div>
    </header>
  );
}
