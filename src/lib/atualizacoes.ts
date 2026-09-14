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
    data: "2026-09-14",
    categoria: "interface",
    titulo: "Orçamento Base Zero agora funciona de verdade",
    descricao: "O Dashboard passou a reagir ao modelo escolhido em Configurações: com o Base Zero ativo, no lugar do Trilho você vê quanto da renda ainda falta alocar e o gasto de cada categoria contra o planejado. Só o formulário do modelo ativo fica editável.",
  },
  {
    data: "2026-08-18",
    categoria: "interface",
    titulo: "CamFinx é grátis",
    descricao: "Sem trial, sem plano pago e sem limites de uso. Toda conta agora tem acesso completo, para sempre.",
  },
  {
    data: "2026-08-18",
    categoria: "interface",
    titulo: "Contas fixas parceladas",
    descricao: "Cadastre compras parceladas (financiamento, cartão em várias vezes) como conta fixa: informe quantas parcelas e o mês inicial, e o sistema gera sozinho o lançamento certo em cada mês, mostrando \"Parcela X de Y\" em Lançamentos.",
  },
  {
    data: "2026-08-18",
    categoria: "interface",
    titulo: "Contrato com prazo em Contas fixas",
    descricao: "Para contas com prazo definido, como aluguel de 12 meses, dá para limitar quantas vezes ela é gerada. Depois disso o sistema para sozinho e mostra \"Encerrado\" na lista.",
  },
  {
    data: "2026-08-18",
    categoria: "interface",
    titulo: "Novo menu de seleção",
    descricao: "Trocamos os menus nativos do navegador (categoria, conta do Patrimônio, entre outros) por um seletor mais rápido, com navegação pelo teclado e busca por texto.",
  },
  {
    data: "2026-08-17",
    categoria: "interface",
    titulo: "Manual do CamFinx",
    descricao: "Nova página de Manual (atalho fixo no menu lateral, e um \"?\" no topo de cada tela) com o passo a passo e prints de cada parte do app.",
  },
  {
    data: "2026-08-17",
    categoria: "interface",
    titulo: "Pagamento com débito e crédito",
    descricao: "Ao marcar um lançamento como pago, agora dá pra dizer se foi um gasto normal (débito) ou uma transferência/investimento pra outra conta (crédito). Marque uma subconta como \"conta de renda\" em Patrimônio pra não precisar escolher de onde sai toda vez.",
  },
  {
    data: "2026-08-17",
    categoria: "interface",
    titulo: "Patrimônio",
    descricao: "Novo módulo (Beta) pra acompanhar o saldo fora do mês corrente: cadastre suas contas, investimentos e cofrinhos, com saldo atualizado à mão ou importado de um extrato .ofx. Dá pra usar esse saldo como sua Renda também.",
  },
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
