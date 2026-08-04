import Image from "next/image";

export function Moldura({ titulo, subtitulo, children }: {
  titulo: string; subtitulo: string; children: React.ReactNode;
}) {
  return (
    <main className="min-h-screen grid lg:grid-cols-2">
      <section className="hidden lg:flex flex-col justify-between bg-tinta text-white p-12">
        <Image src="/logo-camfinx.png" alt="CamFinx" width={80} height={80} className="rounded-full" priority />
        <div className="space-y-8">
          <h1 className="text-5xl leading-[1.05] font-display">
            Seu salário<br />já tem dono.<br />
            <span className="text-white/50">Decida quem é.</span>
          </h1>
          <div className="flex h-3 rounded-full overflow-hidden">
            <span className="bg-necessidade" style={{ width: "50%" }} />
            <span className="bg-desejo" style={{ width: "30%" }} />
            <span className="bg-prioridade" style={{ width: "20%" }} />
          </div>
          <dl className="flex gap-8 text-sm">
            {[["50%", "Necessidades"], ["30%", "Desejos"], ["20%", "Prioridades"]].map(([n, t]) => (
              <div key={t}>
                <dt className="num text-2xl">{n}</dt>
                <dd className="text-white/60">{t}</dd>
              </div>
            ))}
          </dl>
        </div>
        <p className="text-sm text-white/40">Seus dados ficam só na sua conta.</p>
      </section>

      <section className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <h2 className="text-3xl mb-1">{titulo}</h2>
          <p className="text-sm text-fraco mb-7">{subtitulo}</p>
          {children}
        </div>
      </section>
    </main>
  );
}
