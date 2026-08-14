import Image from "next/image";
import { ListChecks, SlidersHorizontal, TrendingUp } from "lucide-react";

const PROPOSTAS = [
  { Icone: ListChecks, texto: "Lance seus gastos em minutos" },
  { Icone: SlidersHorizontal, texto: "Escolha o método que faz sentido pra você" },
  { Icone: TrendingUp, texto: "Acompanhe pra onde o dinheiro vai" },
];

export function Moldura({ titulo, subtitulo, children }: {
  titulo: string; subtitulo: string; children: React.ReactNode;
}) {
  return (
    <main className="min-h-screen grid lg:grid-cols-2">
      <section className="hidden lg:flex relative flex-col items-center justify-center text-center bg-tinta text-white p-12">
        <Image src="/logo-camfinx.png" alt="CamFinx" width={64} height={64}
          className="rounded-full absolute top-12 left-12" priority />
        <div className="space-y-8 max-w-md">
          <h1 className="text-5xl leading-[1.05] font-display">
            Seu salário<br />já tem dono.<br />
            <span className="text-white/50">Decida quem é.</span>
          </h1>
          <ul className="space-y-3 text-left">
            {PROPOSTAS.map(({ Icone, texto }) => (
              <li key={texto} className="flex items-center gap-3 text-sm text-white/80">
                <Icone size={18} className="shrink-0 text-white/50" aria-hidden />
                {texto}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="relative flex items-center justify-center p-6 bg-tinta lg:bg-transparent">
        <div className="w-full max-w-sm bg-superficie border border-linha rounded-2xl shadow-sm p-6
                        lg:bg-transparent lg:border-0 lg:shadow-none lg:rounded-none lg:p-0">
          {/* versão condensada da vitrine — só no celular, onde o painel escuro fica escondido */}
          <div className="lg:hidden mb-7 flex flex-col items-center text-center">
            <Image src="/logo-camfinx.png" alt="CamFinx" width={36} height={36} className="rounded-full mb-5" />
            <h1 className="text-2xl leading-tight font-display mb-4">
              Seu salário já tem dono.<br />
              <span className="text-fraco">Decida quem é.</span>
            </h1>
          </div>

          <h2 className="text-3xl mb-1">{titulo}</h2>
          <p className="text-sm text-fraco mb-7">{subtitulo}</p>
          {children}
        </div>

        <p className="absolute bottom-4 inset-x-0 text-center text-xs text-white/50 lg:text-fraco">
          © {new Date().getFullYear()} CamFinx. Todos os direitos reservados.
        </p>
      </section>
    </main>
  );
}
