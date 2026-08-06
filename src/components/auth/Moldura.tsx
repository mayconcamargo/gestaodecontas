import Image from "next/image";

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
          <div className="flex h-3 rounded-full overflow-hidden">
            <span className="bg-necessidade" style={{ width: "50%" }} />
            <span className="bg-desejo" style={{ width: "30%" }} />
            <span className="bg-prioridade" style={{ width: "20%" }} />
          </div>
          <dl className="flex justify-center gap-8 text-sm">
            {[["50%", "Necessidades"], ["30%", "Desejos"], ["20%", "Prioridades"]].map(([n, t]) => (
              <div key={t}>
                <dt className="num text-2xl">{n}</dt>
                <dd className="text-white/60">{t}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm bg-white border border-linha rounded-2xl shadow-sm p-6
                        lg:bg-transparent lg:border-0 lg:shadow-none lg:rounded-none lg:p-0">
          {/* versão condensada da vitrine — só no celular, onde o painel escuro fica escondido */}
          <div className="lg:hidden mb-7 flex flex-col items-center text-center">
            <Image src="/logo-camfinx.png" alt="CamFinx" width={36} height={36} className="rounded-full mb-5" />
            <h1 className="text-2xl leading-tight font-display mb-4">
              Seu salário já tem dono.<br />
              <span className="text-fraco">Decida quem é.</span>
            </h1>
            <div className="flex h-2 rounded-full overflow-hidden w-full">
              <span className="bg-necessidade" style={{ width: "50%" }} />
              <span className="bg-desejo" style={{ width: "30%" }} />
              <span className="bg-prioridade" style={{ width: "20%" }} />
            </div>
          </div>

          <h2 className="text-3xl mb-1">{titulo}</h2>
          <p className="text-sm text-fraco mb-7">{subtitulo}</p>
          {children}
        </div>
      </section>
    </main>
  );
}
