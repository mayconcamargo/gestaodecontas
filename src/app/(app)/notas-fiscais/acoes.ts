"use server";

import { revalidatePath } from "next/cache";
import { criarClienteServidor } from "@/lib/supabase/server";
import { garantirAcesso } from "@/lib/planos";
import { parseNotaFiscal, gerarLancamentosDaNota, type ItemNota, type FormaPagamento } from "@/lib/notaFiscal";

const TAMANHO_MAXIMO = 8 * 1024 * 1024; // 8 MB

export type PreviewNota = {
  nomeArquivo: string;
  estabelecimento: string | null;
  dataCompra: string | null;
  valorTotal: number | null;
  itens: ItemNota[];
};

/** Lê e interpreta o PDF, mas não grava nada — só devolve o resultado pra revisão. */
export async function analisarNota(formData: FormData) {
  const arquivo = formData.get("arquivo");
  if (!(arquivo instanceof File) || arquivo.size === 0) return { erro: "Selecione um arquivo PDF." };
  if (arquivo.size > TAMANHO_MAXIMO) return { erro: "Arquivo muito grande (máximo 8 MB)." };
  if (!arquivo.name.toLowerCase().endsWith(".pdf")) return { erro: "Selecione um arquivo em PDF." };

  let texto: string;
  try {
    const bytes = Buffer.from(await arquivo.arrayBuffer());
    const { PDFParse } = await import("pdf-parse");
    // pdfjs-dist (usado internamente) tenta carregar um worker por um caminho
    // de arquivo relativo — quebra depois do bundle do Next.js/Turbopack, que
    // não copia esse arquivo junto. O pacote expõe o worker embutido como
    // data URL justamente pra esse caso; evita depender de caminho de arquivo.
    const { getData } = await import("pdf-parse/worker");
    PDFParse.setWorker(getData());
    const parser = new PDFParse({ data: bytes });
    try {
      texto = (await parser.getText()).text;
    } finally {
      await parser.destroy();
    }
  } catch (err) {
    console.error("Erro ao ler PDF da nota fiscal:", err);
    return { erro: "Não foi possível ler esse PDF. Confira se o arquivo não está corrompido." };
  }

  const analise = parseNotaFiscal(texto);
  const preview: PreviewNota = {
    nomeArquivo: arquivo.name,
    estabelecimento: analise.estabelecimento,
    dataCompra: analise.dataCompra,
    valorTotal: analise.valorTotal,
    itens: analise.itens,
  };
  return { preview, aviso: analise.erro };
}

export type DadosImportarNota = {
  nomeArquivo: string;
  estabelecimento: string | null;
  dataCompra: string | null;
  valorTotal: number | null;
  itens: ItemNota[];
  gerarLancamento: boolean;
  categoriaId?: string;
  formaPagamento?: FormaPagamento;
  numeroParcelas?: number;
};

export async function importarNota(dados: DadosImportarNota) {
  const permitido = await garantirAcesso();
  if (!permitido.ok) return { erro: permitido.mensagem };

  const supabase = await criarClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { erro: "Sua sessão expirou. Entre de novo." };

  const itensValidos = dados.itens.filter((i) => i.nome.trim() && i.quantidade > 0 && i.valorTotal >= 0);
  if (!itensValidos.length) return { erro: "Adicione pelo menos um produto antes de importar." };

  const valorLancamento = dados.valorTotal ?? itensValidos.reduce((s, i) => s + i.valorTotal, 0);

  // valida e calcula o(s) lançamento(s) ANTES de gravar qualquer coisa — não
  // faz sentido salvar a nota se o lançamento pedido não puder ser criado.
  let lancamentosGerados: ReturnType<typeof gerarLancamentosDaNota> = [];
  if (dados.gerarLancamento) {
    if (!dados.categoriaId) return { erro: "Escolha uma categoria pro lançamento." };
    if (!dados.dataCompra) return { erro: "Informe a data da compra pra gerar o lançamento." };
    if (!(valorLancamento > 0)) return { erro: "O valor total da nota precisa ser maior que zero pra gerar o lançamento." };

    const numeroParcelas = dados.formaPagamento === "parcelado" ? Math.max(1, dados.numeroParcelas ?? 1) : 1;
    const descricaoBase = dados.estabelecimento?.trim() || dados.nomeArquivo;
    lancamentosGerados = gerarLancamentosDaNota(
      valorLancamento, dados.dataCompra, descricaoBase,
      dados.formaPagamento ?? "vista", numeroParcelas
    );
  }

  const { data: nota, error: erroNota } = await supabase.from("notas_fiscais")
    .insert({
      user_id: user.id,
      nome_arquivo: dados.nomeArquivo,
      estabelecimento: dados.estabelecimento?.trim() || null,
      data_compra: dados.dataCompra,
      valor_total: dados.valorTotal,
    })
    .select("id")
    .single();

  if (erroNota || !nota) {
    console.error("Erro ao salvar nota fiscal:", erroNota);
    return { erro: "Não foi possível salvar a nota fiscal." };
  }

  const { error: erroItens } = await supabase.from("produtos_nota").insert(
    itensValidos.map((i) => ({
      user_id: user.id,
      nota_fiscal_id: nota.id,
      nome_produto: i.nome.trim(),
      quantidade: i.quantidade,
      valor_unitario: i.valorUnitario,
      valor_total: i.valorTotal,
    }))
  );

  if (erroItens) {
    console.error("Erro ao salvar produtos da nota fiscal:", erroItens);
    await supabase.from("notas_fiscais").delete().eq("id", nota.id);
    return { erro: "Não foi possível salvar os produtos dessa nota." };
  }

  if (dados.gerarLancamento && lancamentosGerados.length) {
    const { error: erroLancamentos } = await supabase.from("lancamentos").insert(
      lancamentosGerados.map((l, indice) => ({
        user_id: user.id,
        data: l.data,
        descricao: l.descricao,
        valor: l.valor,
        categoria_id: dados.categoriaId,
        tipo: "variavel" as const,
        pago: indice === 0, // a 1ª parcela (ou a compra à vista) já foi cobrada agora; as seguintes são cobranças futuras
        nota_fiscal_id: nota.id,
      }))
    );

    if (erroLancamentos) {
      console.error("Erro ao gerar lançamentos da nota fiscal:", erroLancamentos);
      revalidatePath("/notas-fiscais");
      return { ok: itensValidos.length, avisoLancamento: "A nota foi salva, mas não foi possível gerar o(s) lançamento(s)." };
    }

    revalidatePath("/dashboard");
    revalidatePath("/lancamentos");
  }

  revalidatePath("/notas-fiscais");
  return { ok: itensValidos.length, lancamentosGerados: dados.gerarLancamento ? lancamentosGerados.length : 0 };
}

export async function excluirNota(id: string) {
  const supabase = await criarClienteServidor();
  const { error } = await supabase.from("notas_fiscais").delete().eq("id", id);
  if (error) return { erro: "Não foi possível excluir a nota fiscal." };
  revalidatePath("/notas-fiscais");
  return { ok: true };
}
