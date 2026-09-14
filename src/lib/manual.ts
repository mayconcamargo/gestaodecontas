export type SecaoManual = {
  slug: string;
  titulo: string;
  resumo: string;
  passos: string[];
  imagem: string; // arquivo em /public/manual/, gerado por scripts/capturar-manual.mjs
};

// Mesma ordem do menu lateral. Pra apontar o "?" do cabeçalho de uma tela
// pra sua seção aqui, usar o mesmo slug em <Cabecalho ajuda="slug" />.
export const MANUAL: SecaoManual[] = [
  {
    slug: "dashboard",
    titulo: "Dashboard",
    resumo: "Visão geral do mês: quanto entrou, quanto saiu, e se você está dentro do modelo de orçamento escolhido.",
    passos: [
      "Com o Método 50/30/20 (padrão): o Trilho do mês mostra o quanto da sua renda já foi pra cada grupo (a barra \"Meta\" é o que o método reserva, a \"Real\" é o que você de fato gastou), e os três cartões (Necessidades/Desejos/Prioridades) detalham quanto ainda cabe em cada um antes de estourar.",
      "Com o Orçamento Base Zero: no lugar do Trilho, aparece o quanto da renda ainda não tem categoria de destino (\"Não alocado\") e uma barra de gasto/planejado por categoria.",
      "O modelo é escolhido em Configurações → Modelos; trocar ali já muda o que aparece aqui, sem precisar de mais nada.",
      "O Diagnóstico aponta o que precisa de atenção: cada sugestão já tem um link direto pra tela certa (cadastrar renda, revisar lançamentos, etc.).",
      "Use as setas ao lado do mês, no topo, pra navegar entre competências diferentes.",
    ],
    imagem: "dashboard.png",
  },
  {
    slug: "lancamentos",
    titulo: "Lançamentos",
    resumo: "Onde você registra os gastos do dia a dia, avulsos ou em lote.",
    passos: [
      "Preencha data, descrição, valor e categoria; clique em \"Adicionar linha\" pra lançar vários de uma vez.",
      "\"Situação\" começa como A pagar: clique pra alternar pra \"Pago\" quando já sair do bolso.",
      "Ao marcar como Pago, abre um diálogo perguntando se é um gasto normal (Débito) ou uma transferência/investimento pra outra conta (Crédito); isso atualiza o saldo em Patrimônio automaticamente.",
      "Use o botão \"Importar extrato\" no topo pra subir um arquivo OFX/CSV do banco em vez de digitar um por um.",
    ],
    imagem: "lancamentos.png",
  },
  {
    slug: "categorias",
    titulo: "Categorias",
    resumo: "Toda categoria pertence a um dos três grupos do método (Necessidades, Desejos ou Prioridades financeiras); isso é o que alimenta o Trilho do mês.",
    passos: [
      "Preencha o nome, escolha o grupo e uma cor, e clique em Adicionar categoria.",
      "As 15 categorias padrão (Moradia, Alimentação, etc.) já vêm cadastradas numa conta nova.",
      "Categorias em uso em algum lançamento ou conta fixa não podem ser excluídas, só editadas.",
    ],
    imagem: "categorias.png",
  },
  {
    slug: "contas-fixas",
    titulo: "Contas fixas",
    resumo: "Aluguel, internet, assinaturas, compras parceladas: tudo que se repete todo mês, com fim definido ou não.",
    passos: [
      "Cadastre a conta com descrição, valor, dia de vencimento e categoria.",
      "Clique em \"Gerar contas do mês\" pra criar o lançamento do mês atual como \"A pagar\"; rodar de novo não duplica nada.",
      "Compra financiada ou parcelada no cartão? Marque \"Parcelado\", informe quantas parcelas e o mês inicial: o app já gera todas de uma vez, uma em cada mês certo, e para sozinho quando a última é gerada. Lançamentos mostra \"Parcela 3 de 10\", por exemplo.",
      "Conta com prazo definido, como um aluguel de 12 meses? Marque \"Contrato com prazo\" e informe quantos meses. Depois de atingir o limite, o app para de gerar sozinho e mostra \"Encerrado\" na lista, como lembrete pra revisar ou renovar.",
      "Ao marcar como pago em Lançamentos, você escolhe ali se foi débito ou crédito e de qual conta, não precisa mais configurar isso na conta fixa.",
    ],
    imagem: "contas-fixas.png",
  },
  {
    slug: "renda",
    titulo: "Renda",
    resumo: "As entradas do mês: é essa soma que o método usa pra calcular as metas de cada grupo.",
    passos: [
      "Cadastre de onde vem o dinheiro (ex.: Salário) e o valor; marque \"Repete todo mês\" pra rendas recorrentes.",
      "Se já tem contas cadastradas em Patrimônio, dá pra usar o saldo de uma delas como valor da renda, em vez de digitar.",
      "Sem renda fixa todo mês? Ligue \"Usar saldo do Patrimônio como minha renda\": a renda do método passa a ser sempre o saldo total das suas contas, atualizado na hora.",
    ],
    imagem: "renda.png",
  },
  {
    slug: "emprestimos",
    titulo: "Empréstimos",
    resumo: "Simulador de empréstimo (tabela Price): tanto pra dinheiro que você emprestou quanto pra dinheiro que você pegou emprestado.",
    passos: [
      "Escolha o tipo (Emprestei / Peguei emprestado), preencha valor, prazo e taxa (ou o valor da parcela desejada).",
      "Clique em Calcular pra ver a tabela de amortização completa antes de salvar.",
      "Salvo o empréstimo, acompanhe as parcelas na lista e marque cada uma como paga conforme for recebendo/pagando.",
    ],
    imagem: "emprestimos.png",
  },
  {
    slug: "notas-fiscais",
    titulo: "Notas Fiscais",
    resumo: "Importe o PDF da nota fiscal (NFC-e/NF-e) pra extrair os produtos comprados automaticamente.",
    passos: [
      "Clique em \"Importar Nota Fiscal\" e escolha o PDF baixado do site da nota.",
      "A extração de produtos e preços é \"melhor esforço\", sempre revise antes de confirmar.",
      "Depois de importada, a nota fica disponível pra consulta dos itens comprados.",
    ],
    imagem: "notas-fiscais.png",
  },
  {
    slug: "patrimonio",
    titulo: "Patrimônio",
    resumo: "Saldo total fora do mês corrente: todas as suas contas, investimentos e cofrinhos, num só lugar.",
    passos: [
      "Cadastre uma Conta (o banco/instituição, ex.: Nubank) e, dentro dela, uma ou mais Subcontas (Conta corrente, Investimento, Cofrinho, Poupança...).",
      "O saldo de cada subconta é atualizado por você: dá pra digitar direto ou importar de um extrato .ofx.",
      "Clique na estrela ao lado de uma subconta pra marcá-la como sua \"conta de renda\"; isso faz o diálogo de pagamento em Lançamentos saber automaticamente de onde o dinheiro sai.",
      "O saldo total aparece no topo da tela e também como um cartão no Dashboard.",
    ],
    imagem: "patrimonio.png",
  },
  {
    slug: "configuracoes",
    titulo: "Configurações",
    resumo: "Sua conta, o modelo de orçamento, o menu lateral e o canal de suporte.",
    passos: [
      "Meu perfil: troca de senha.",
      "Modelos: escolha entre o método 50/30/20 (padrão) e o Orçamento Base Zero. Só o formulário do modelo ativo fica editável, e a troca já muda o Dashboard na hora.",
      "Menu: esconda itens do menu lateral que você não usa.",
      "Suporte: reporte um problema ou sugira uma melhoria, com anexo de print ou vídeo.",
    ],
    imagem: "configuracoes.png",
  },
];

export function secaoManual(slug: string) {
  return MANUAL.find((s) => s.slug === slug) ?? null;
}
