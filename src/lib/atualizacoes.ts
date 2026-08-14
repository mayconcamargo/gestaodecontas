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
    data: "2026-08-14",
    categoria: "interface",
    titulo: "Diagnóstico com atalhos",
    descricao: "As sugestões do Diagnóstico no Dashboard agora têm links diretos pra tela certa, cadastrar renda, revisar lançamentos, quitar empréstimos e outras, sem precisar procurar no menu.",
  },
  {
    data: "2026-08-14",
    categoria: "interface",
    titulo: "Fale com o suporte",
    descricao: "Nova aba de Suporte em Configurações (e atalho fixo no menu lateral) pra reportar problemas ou sugerir melhorias direto pelo app, com anexo de prints e vídeos.",
  },
  {
    data: "2026-08-13",
    categoria: "interface",
    titulo: "Nova barra superior",
    descricao: "Adicionamos uma barra no topo com o nome do projeto, a logo e acesso rápido à conta.",
  },
];
