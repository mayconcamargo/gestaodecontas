export type Bucket = "necessidade" | "desejo" | "prioridade";

export type Categoria = { id: string; nome: string; bucket: Bucket; cor: string; padrao?: boolean };

export type Plano = "gratis" | "pro";

export type Assinatura = {
  plano: Plano;
  status: "ativa" | "pendente" | "cancelada" | "atrasada";
};

export type Receita = {
  id: string; descricao: string; valor: number;
  competencia: string; recorrente: boolean;
};

export type DespesaFixa = {
  id: string; descricao: string; valor: number; dia_vencimento: number;
  categoria_id: string; ativo: boolean; categorias?: Categoria | null;
};

export type Lancamento = {
  id: string; data: string; descricao: string; valor: number;
  categoria_id: string; tipo: "fixa" | "variavel"; pago: boolean;
  observacao: string | null; categorias?: Categoria | null;
  fitid?: string | null;
};

export type Config = {
  pct_necessidades: number; pct_desejos: number; pct_prioridades: number;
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
