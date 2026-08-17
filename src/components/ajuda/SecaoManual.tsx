import type { SecaoManual as SecaoManualType } from "@/lib/manual";
import { FeedbackTela } from "./FeedbackTela";

export function SecaoManual({ secao, feedbackInicial }: { secao: SecaoManualType; feedbackInicial: number | null }) {
  return (
    <section id={secao.slug} className="relative card scroll-mt-4">
      <h2 className="text-xl">{secao.titulo}</h2>
      <p className="text-sm text-fraco mt-1 mb-4">{secao.resumo}</p>

      <div className="grid md:grid-cols-[1fr_1.3fr] gap-4 items-start">
        <ol className="space-y-2.5 list-decimal list-inside text-sm">
          {secao.passos.map((passo, i) => <li key={i}>{passo}</li>)}
        </ol>
        {/* eslint-disable-next-line @next/next/no-img-element -- print gerado com altura variável, sem next/image pra não distorcer proporção */}
        <img src={`/manual/${secao.imagem}`} alt={`Tela de ${secao.titulo}`}
          className="w-full rounded-xl border border-linha" loading="lazy" />
      </div>

      <FeedbackTela tela={secao.slug} valorInicial={feedbackInicial} />
    </section>
  );
}
