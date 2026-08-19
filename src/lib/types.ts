export type Bucket = "necessidade" | "desejo" | "prioridade";

export type Categoria = { id: string; nome: string; bucket: Bucket; cor: string; padrao?: boolean };

export type Receita = {
  id: string; descricao: string; valor: number;
  competencia: string; recorrente: boolean;
};

export type DespesaFixa = {
  id: string; descricao: string; valor: number; dia_vencimento: number;
  categoria_id: string; ativo: boolean; categorias?: Categoria | null;
  parcelas_total: number | null; parcelas_inicial: number; parcelas_mes_inicio: string | null;
  limite_ocorrencias: number | null;
};

export type Lancamento = {
  id: string; data: string; descricao: string; valor: number;
  categoria_id: string; tipo: "fixa" | "variavel"; pago: boolean;
  observacao: string | null; categorias?: Categoria | null;
  fitid?: string | null;
  subconta_saida_id: string | null;
  subconta_entrada_id: string | null;
  parcela_numero: number | null; parcela_total: number | null;
};

export type ModeloOrcamento = "50-30-20" | "base-zero";

export type Config = {
  pct_necessidades: number; pct_desejos: number; pct_prioridades: number;
  modelo_orcamento: ModeloOrcamento;
  menu_itens_ocultos: string[];
  usar_patrimonio_como_renda: boolean;
  subconta_renda_id: string | null;
};

export const ROTULO_MODELO: Record<ModeloOrcamento, { nome: string; descricao: string }> = {
  "50-30-20": {
    nome: "Método 50/30/20",
    descricao: "Divide a renda em 50% necessidades, 30% desejos e 20% prioridades financeiras.",
  },
  "base-zero": {
    nome: "Orçamento Base Zero",
    descricao: "Cada real da renda ganha uma categoria de destino, até o saldo planejado fechar em zero.",
  },
};

export type MetaCategoria = { id: string; categoria_id: string; valor_planejado: number; categorias?: Categoria | null };

export type TipoEmprestimo = "emprestei" | "peguei_emprestado";

export const ROTULO_TIPO_EMPRESTIMO: Record<TipoEmprestimo, { rotulo: string; rotuloNome: string }> = {
  emprestei: { rotulo: "Emprestei", rotuloNome: "Nome (pra quem emprestei)" },
  peguei_emprestado: { rotulo: "Peguei emprestado", rotuloNome: "Nome (de quem peguei emprestado)" },
};

export type Emprestimo = {
  id: string; nome: string; tipo: TipoEmprestimo; valor: number; data_inicio: string; prazo_meses: number;
  taxa_mensal: number; valor_prestacao: number; ativo: boolean;
};

export type ParcelaEmprestimo = {
  id: string; emprestimo_id: string; numero: number; data_vencimento: string;
  valor_parcela: number; valor_juros: number; valor_principal: number; saldo_devedor: number;
  pago: boolean; data_pagamento: string | null;
  emprestimos?: { nome: string } | null;
};

export type NotaFiscal = {
  id: string; nome_arquivo: string; estabelecimento: string | null;
  data_compra: string | null; valor_total: number | null; criado_em: string;
};

export type ProdutoNota = {
  id: string; nota_fiscal_id: string; nome_produto: string;
  quantidade: number; valor_unitario: number; valor_total: number;
  notas_fiscais?: { estabelecimento: string | null; data_compra: string | null } | null;
};

export type TipoSubconta = "conta_corrente" | "poupanca" | "investimento" | "cofrinho" | "outro";

export const ROTULO_TIPO_SUBCONTA: Record<TipoSubconta, string> = {
  conta_corrente: "Conta corrente",
  poupanca: "Conta poupança",
  investimento: "Investimento",
  cofrinho: "Cofrinho",
  outro: "Outro",
};

export type ContaExterna = { id: string; nome: string; cor: string };

export type SubcontaExterna = {
  id: string; conta_id: string; nome: string; tipo: TipoSubconta;
  saldo: number; atualizado_em: string;
  contas_externas?: { nome: string } | null;
};

export const BUCKETS: Bucket[] = ["necessidade", "desejo", "prioridade"];

export const ROTULO_BUCKET: Record<Bucket, string> = {
  necessidade: "Necessidades",
  desejo: "Desejos",
  prioridade: "Prioridades financeiras",
};

export const COR_BUCKET: Record<Bucket, string> = {
  necessidade: "#1F6FEB",
  desejo: "#F08A24",
  prioridade: "#2F9E5E",
};

/** Tipos do componente <Select> (src/components/ui/Select.tsx) — ficam aqui, não lá, pra esse arquivo (lib) não depender de components. */
export type OpcaoSelect = { value: string; label: string; disabled?: boolean };
export type GrupoSelect = { rotulo: string; opcoes: OpcaoSelect[] };

/** Categorias agrupadas por bucket, prontas pra <Select grupos={...}>. Categoria padrão vem desabilitada (com sufixo "🔒 Pro") quando bloquearPadrao é true. */
export function agruparCategoriasParaSelect(categorias: Categoria[], bloquearPadrao: boolean): GrupoSelect[] {
  return BUCKETS.map((b) => ({
    rotulo: ROTULO_BUCKET[b],
    opcoes: categorias.filter((c) => c.bucket === b).map((c) => ({
      value: c.id,
      label: c.nome + (bloquearPadrao && c.padrao ? " 🔒 Pro" : ""),
      disabled: bloquearPadrao && c.padrao,
    })),
  }));
}
