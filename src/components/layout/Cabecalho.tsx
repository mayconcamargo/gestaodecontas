import { SeletorMes } from "./SeletorMes";

export function Cabecalho({ titulo, descricao, mes, acao }: {
  titulo: string; descricao: string; mes?: string; acao?: React.ReactNode;
}) {
  return (
    <header className="flex flex-wrap gap-4 items-end justify-between mb-6">
      <div>
        <h1 className="text-3xl">{titulo}</h1>
        <p className="text-sm text-fraco mt-1">{descricao}</p>
      </div>
      <div className="flex gap-2">
        {mes && <SeletorMes mes={mes} />}
        {acao}
      </div>
    </header>
  );
}
