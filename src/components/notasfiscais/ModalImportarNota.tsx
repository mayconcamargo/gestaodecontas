"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { X, Upload, QrCode, Plus, Trash2 } from "lucide-react";
import { analisarNota, importarNota, type PreviewNota } from "@/app/(app)/notas-fiscais/acoes";
import type { ItemNota, FormaPagamento } from "@/lib/notaFiscal";
import { parseValor } from "@/lib/format";
import { BUCKETS, ROTULO_BUCKET, type Categoria } from "@/lib/types";
import { CampoArquivo } from "@/components/layout/CampoArquivo";
import { useToast } from "@/components/layout/ToastProvider";

type ItemEditavel = ItemNota & { chave: number };
let proximaChave = 0;
const novaChave = () => proximaChave++;

export function ModalImportarNota({ onFechar, categorias, bloquearPadrao }: {
  onFechar: () => void; categorias: Categoria[]; bloquearPadrao: boolean;
}) {
  const router = useRouter();
  const mostrarToast = useToast();
  const [abaOrigem, setAbaOrigem] = useState<"pdf" | "qrcode">("pdf");
  const [fase, setFase] = useState<"upload" | "revisao">("upload");
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [nomeArquivo, setNomeArquivo] = useState("");
  const [estabelecimento, setEstabelecimento] = useState("");
  const [dataCompra, setDataCompra] = useState("");
  const [valorTotal, setValorTotal] = useState("");
  const [itens, setItens] = useState<ItemEditavel[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();

  const [gerarLancamento, setGerarLancamento] = useState(true);
  const [categoriaId, setCategoriaId] = useState("");
  const [formaPagamento, setFormaPagamento] = useState<FormaPagamento>("vista");
  const [numeroParcelas, setNumeroParcelas] = useState("2");

  function processar() {
    setErro(null);
    if (!arquivo) { setErro("Selecione um arquivo PDF primeiro."); return; }

    const formData = new FormData();
    formData.set("arquivo", arquivo);

    iniciar(async () => {
      const r = await analisarNota(formData);
      if (r?.erro) { setErro(r.erro); return; }
      const p = r.preview as PreviewNota;
      setNomeArquivo(p.nomeArquivo);
      setEstabelecimento(p.estabelecimento ?? "");
      setDataCompra(p.dataCompra ?? "");
      setValorTotal(p.valorTotal !== null ? String(p.valorTotal).replace(".", ",") : "");
      setItens(p.itens.map((i) => ({ ...i, chave: novaChave() })));
      setAviso(r.aviso ?? null);
      setFase("revisao");
    });
  }

  function atualizarItem(chave: number, campo: keyof ItemNota, valor: string) {
    setItens((ls) => ls.map((l) => {
      if (l.chave !== chave) return l;
      if (campo === "nome") return { ...l, nome: valor };
      const num = parseValor(valor) || 0;
      const atualizado = { ...l, [campo]: num };
      if (campo === "quantidade" || campo === "valorUnitario") {
        atualizado.valorTotal = Math.round(atualizado.quantidade * atualizado.valorUnitario * 100) / 100;
      }
      return atualizado;
    }));
  }

  function removerItem(chave: number) {
    setItens((ls) => ls.filter((l) => l.chave !== chave));
  }

  function adicionarItem() {
    setItens((ls) => [...ls, { chave: novaChave(), nome: "", quantidade: 1, valorUnitario: 0, valorTotal: 0 }]);
  }

  function confirmar() {
    setErro(null);
    if (!itens.some((i) => i.nome.trim())) { setErro("Adicione pelo menos um produto."); return; }
    if (gerarLancamento && !categoriaId) { setErro("Escolha uma categoria pro lançamento, ou desmarque \"Criar lançamento\"."); return; }
    if (gerarLancamento && formaPagamento === "parcelado" && !(Number(numeroParcelas) >= 2)) {
      setErro("Parcelado precisa de pelo menos 2 parcelas.");
      return;
    }

    iniciar(async () => {
      const r = await importarNota({
        nomeArquivo,
        estabelecimento: estabelecimento || null,
        dataCompra: dataCompra || null,
        valorTotal: parseValor(valorTotal) || null,
        itens: itens.map(({ nome, quantidade, valorUnitario, valorTotal }) => ({ nome, quantidade, valorUnitario, valorTotal })),
        gerarLancamento,
        categoriaId: gerarLancamento ? categoriaId : undefined,
        formaPagamento: gerarLancamento ? formaPagamento : undefined,
        numeroParcelas: gerarLancamento && formaPagamento === "parcelado" ? Number(numeroParcelas) : undefined,
      });
      if (r?.erro) { setErro(r.erro); return; }
      if (r.avisoLancamento) {
        mostrarToast(r.avisoLancamento, "erro");
      } else {
        mostrarToast(
          r.lancamentosGerados ? "Nota fiscal importada e lançamento gerado!" : "Nota fiscal importada!"
        );
      }
      router.refresh();
      onFechar();
    });
  }

  return (
    <div className="fixed inset-0 z-40 bg-black/40 flex items-center justify-center p-4" onClick={onFechar}>
      <div className="bg-white rounded-2xl shadow-lg w-full max-w-lg max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 pb-0">
          <h2 className="text-xl flex items-center gap-2">
            <Upload size={18} /> Importar Nota Fiscal
          </h2>
          <button type="button" onClick={onFechar} className="text-fraco hover:text-tinta" aria-label="Fechar">
            <X size={20} />
          </button>
        </div>

        <div className="p-5">
          {fase === "upload" && (
            <>
              <div className="flex gap-1 border border-linha rounded-xl p-1 mb-4">
                <button type="button" onClick={() => setAbaOrigem("pdf")}
                  className={`flex-1 h-9 rounded-lg text-sm flex items-center justify-center gap-1.5 transition ${
                    abaOrigem === "pdf" ? "bg-tinta text-white" : "text-fraco hover:bg-papel"}`}>
                  <Upload size={14} /> Upload PDF
                </button>
                <button type="button" onClick={() => setAbaOrigem("qrcode")}
                  className={`flex-1 h-9 rounded-lg text-sm flex items-center justify-center gap-1.5 transition ${
                    abaOrigem === "qrcode" ? "bg-tinta text-white" : "text-fraco hover:bg-papel"}`}>
                  <QrCode size={14} /> Scan QR Code
                </button>
              </div>

              {abaOrigem === "pdf" ? (
                <>
                  <label className="label" htmlFor="arquivo-nota">Arquivo PDF da Nota Fiscal</label>
                  <div className="flex gap-2">
                    <div className="flex-1">
                      <CampoArquivo id="arquivo-nota" label="Escolher arquivo" accept=".pdf" onChange={setArquivo} />
                    </div>
                    <button type="button" className="btn shrink-0" onClick={processar} disabled={pendente}>
                      {pendente ? "Processando..." : "Processar"}
                    </button>
                  </div>
                  <div className="mt-4 rounded-xl bg-papel p-3 text-xs text-fraco space-y-1">
                    <p className="font-medium text-tinta mb-1">Como funciona?</p>
                    <p>• Faça upload de uma nota fiscal em PDF (NFC-e, NF-e)</p>
                    <p>• O sistema tenta extrair os produtos e preços automaticamente</p>
                    <p>• Você revisa e ajusta antes de confirmar a importação</p>
                    <p>• Pode gerar um lançamento nos seus gastos, à vista ou parcelado</p>
                  </div>
                </>
              ) : (
                <div className="rounded-xl border border-dashed border-linha p-6 text-center">
                  <QrCode size={32} className="mx-auto text-fraco mb-3" />
                  <p className="text-sm font-medium">Escanear QR Code — em breve</p>
                  <p className="text-xs text-fraco mt-1">
                    Consulta automática na SEFAZ ainda não está disponível. Por enquanto, use o upload de PDF.
                  </p>
                </div>
              )}
              {erro && <p className="text-sm text-alerta mt-3">{erro}</p>}
            </>
          )}

          {fase === "revisao" && (
            <>
              {aviso && <p className="text-sm text-desejo bg-desejo/10 rounded-lg px-3 py-2 mb-3">{aviso}</p>}

              <div className="grid grid-cols-2 gap-3 mb-4">
                <div>
                  <label className="label" htmlFor="nota-estabelecimento">Estabelecimento</label>
                  <input id="nota-estabelecimento" className="campo" value={estabelecimento}
                    onChange={(e) => setEstabelecimento(e.target.value)} placeholder="Nome da loja" />
                </div>
                <div>
                  <label className="label" htmlFor="nota-data">Data da compra</label>
                  <input id="nota-data" type="date" className="campo" value={dataCompra}
                    onChange={(e) => setDataCompra(e.target.value)} />
                </div>
              </div>

              <div className="space-y-2 mb-3">
                {itens.map((item) => (
                  <div key={item.chave} className="grid grid-cols-[1fr_70px_80px_80px_28px] gap-1.5 items-center">
                    <input className="campo text-sm" value={item.nome} placeholder="Produto"
                      onChange={(e) => atualizarItem(item.chave, "nome", e.target.value)} aria-label="Nome do produto" />
                    <input className="campo num text-sm" value={item.quantidade} inputMode="decimal"
                      onChange={(e) => atualizarItem(item.chave, "quantidade", e.target.value)} aria-label="Quantidade" />
                    <input className="campo num text-sm" value={item.valorUnitario} inputMode="decimal"
                      onChange={(e) => atualizarItem(item.chave, "valorUnitario", e.target.value)} aria-label="Valor unitário" />
                    <input className="campo num text-sm" value={item.valorTotal} inputMode="decimal"
                      onChange={(e) => atualizarItem(item.chave, "valorTotal", e.target.value)} aria-label="Valor total" />
                    <button type="button" className="text-fraco hover:text-alerta" onClick={() => removerItem(item.chave)}
                      aria-label={`Remover ${item.nome || "produto"}`}>
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>

              <button type="button" className="btn btn-claro text-xs h-8 mb-4" onClick={adicionarItem}>
                <Plus size={14} /> Adicionar produto
              </button>

              <div className="border-t border-linha pt-4 space-y-3">
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input type="checkbox" checked={gerarLancamento} onChange={(e) => setGerarLancamento(e.target.checked)} />
                  Criar lançamento nos meus gastos
                </label>

                {gerarLancamento && (
                  <>
                    <div>
                      <label className="label" htmlFor="nota-categoria">Categoria *</label>
                      <select id="nota-categoria" className="campo" value={categoriaId}
                        onChange={(e) => setCategoriaId(e.target.value)} aria-label="Categoria">
                        <option value="">Categoria...</option>
                        {BUCKETS.map((b) => (
                          <optgroup key={b} label={ROTULO_BUCKET[b]}>
                            {categorias.filter((c) => c.bucket === b).map((c) => (
                              <option key={c.id} value={c.id} disabled={bloquearPadrao && c.padrao}>
                                {c.nome}{bloquearPadrao && c.padrao ? " 🔒 Pro" : ""}
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                    </div>

                    <div>
                      <p className="label mb-2">Forma de pagamento</p>
                      <div className="flex gap-4">
                        <label className="flex items-center gap-2 text-sm cursor-pointer">
                          <input type="radio" name="forma-pagamento" checked={formaPagamento === "vista"}
                            onChange={() => setFormaPagamento("vista")} />
                          À vista
                        </label>
                        <label className="flex items-center gap-2 text-sm cursor-pointer">
                          <input type="radio" name="forma-pagamento" checked={formaPagamento === "parcelado"}
                            onChange={() => setFormaPagamento("parcelado")} />
                          Parcelado
                        </label>
                      </div>
                    </div>

                    {formaPagamento === "parcelado" && (
                      <div>
                        <label className="label" htmlFor="nota-parcelas">Número de parcelas</label>
                        <input id="nota-parcelas" className="campo num w-24" inputMode="numeric" value={numeroParcelas}
                          onChange={(e) => setNumeroParcelas(e.target.value.replace(/\D/g, ""))} />
                      </div>
                    )}
                  </>
                )}
              </div>

              {erro && <p className="text-sm text-alerta mt-3 mb-3">{erro}</p>}

              <div className="flex gap-2 mt-4">
                <button type="button" className="btn" onClick={confirmar} disabled={pendente}>
                  {pendente ? "Importando..." : "Confirmar importação"}
                </button>
                <button type="button" className="btn btn-claro" onClick={() => setFase("upload")}>Voltar</button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
