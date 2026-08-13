export type CategoriaAtualizacao = "banco-de-dados" | "seguranca" | "api" | "interface";

export type Atualizacao = {
  data: string; // YYYY-MM-DD
  categoria: CategoriaAtualizacao;
  titulo: string;
  descricao: string;
};

// Mais recente primeiro. Pra publicar uma novidade, adicione um item no topo
// (data no formato YYYY-MM-DD) — não precisa mexer em mais nada, o diálogo
// de novidades e o histórico do sino usam essa lista direto.
export const ATUALIZACOES: Atualizacao[] = [
  {
    data: "2026-08-13",
    categoria: "interface",
    titulo: "Nova barra superior",
    descricao: "Adicionamos uma barra no topo com o nome do projeto, a logo e acesso rápido à conta.",
  },
];
