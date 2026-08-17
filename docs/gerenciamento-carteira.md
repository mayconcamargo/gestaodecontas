# Gerenciamento de carteira — contas externas, investimentos e conexão com bancos

Levantamento de como o CamFinx poderia deixar de olhar só pro "mês corrente"
(que é como o app funciona hoje — lançamentos, renda e contas fixas são
sempre por competência mensal) e passar a mostrar uma visão de **patrimônio
total**: saldo parado no Nubank, no Mercado Pago, investimento parado, etc.
Nada disso existe ainda — este documento mapeia os caminhos possíveis antes
de decidir por onde começar.

## O ponto mais importante primeiro: custo real de conectar com banco de verdade

Antes de qualquer coisa: conectar automaticamente com Nubank, Mercado Pago
etc. **não é gratuito pra quem oferece isso como produto**. No Brasil isso
passa pelo Open Finance (regulado pelo Banco Central), e pra usar via um
agregador — o caminho realista pra um projeto do nosso tamanho, ver seção
abaixo — os preços de mercado em 2026 são, por relatos de quem já tentou:

| Provedor | Custo pra uso comercial |
|---|---|
| **Pluggy** | A partir de **R$ 2.500/mês** só pra dados (extrato/saldo/investimentos) |
| **Belvo** | A partir de **R$ 6.000/mês** |
| **Tecnospeed** | R$ 1.500 de entrada + R$ 540/mês |

Existe um plano gratuito da Pluggy ("Meu Pluggy"), mas ele é **só pra uso
pessoal — as contas conectadas têm que ser suas, nominais**. Não dá pra
usar esse plano grátis pra oferecer a conexão bancária como recurso pros
usuários do CamFinx; isso conta como uso comercial e exige o plano pago.

**Isso muda a ordem de prioridade**: com o preço atual das assinaturas do
CamFinx (R$ 29,90/mês promocional no plano mensal), seria preciso uma base
grande de assinantes só pra cobrir o custo fixo de R$ 2.500/mês do agregador
mais barato, antes de sobrar qualquer coisa. Não é um "não" definitivo, mas
não dá pra tratar como prioridade imediata — dá pra entregar 80% do valor
(ver saldo total, acompanhar patrimônio) sem gastar nada, com entrada manual.

## Os três caminhos possíveis

### 1. Contas externas com saldo manual (recomendado pra começar)

O usuário cadastra "Nubank", "Mercado Pago", "Investimento X" como contas
externas e atualiza o saldo de vez em quando (ou o app lembra periodicamente,
tipo "atualize seus saldos"). Sem integração nenhuma, sem custo de API,
sem passar por aprovação de ninguém.

- **Prós**: zero custo, ship rápido, zero risco de compliance/segurança de
  credencial bancária.
- **Contras**: saldo pode ficar desatualizado, depende do usuário lembrar de
  atualizar.
- **Esforço de código**: razoável — nova tabela `contas_externas` (nome,
  tipo: conta/investimento, saldo atual, atualizado em), uma tela pra
  cadastrar/editar, e somar isso num novo bloco de "Patrimônio total" no
  Dashboard, ao lado do que já existe pro mês corrente.

### 2. Open Finance via agregador (Pluggy, Belvo, etc.)

O usuário autoriza a conexão (fluxo de consentimento OAuth, ele escolhe o
banco, loga lá dentro do fluxo do próprio banco) e o agregador devolve
saldo/extrato/investimentos atualizados via API, padronizados.

- **Prós**: saldo sempre atualizado de verdade, extrato importado automático
  (parecido com o que já existe pra OFX/CSV em Notas Fiscais, mas sem o
  usuário precisar baixar/subir arquivo).
- **Contras**: custo mensal alto (tabela acima), curva de integração real
  (fluxo de consentimento, renovação de consentimento a cada 12 meses por
  regra do Open Finance, tratamento de erro quando o banco está fora do ar).
- **Esforço de código**: alto — client HTTP do agregador, fluxo de conexão
  (webview/redirect pro widget do provedor), webhook pra receber atualização
  de saldo, mapear os dados deles pro formato do CamFinx.

### 3. Open Finance direto com o Banco Central (sem agregador)

Virar um TPP (Third Party Provider) credenciado, com certificação FAPI e
notificação prévia ao Banco Central (Resolução BCB 517).

- **Não faz sentido pro estágio atual do projeto** — é o caminho que grandes
  fintechs seguem, exige estrutura de compliance e segurança dedicada que
  não se justifica antes de já ter tração e um caso de negócio claro pra
  isso. Só citando pra descartar com justificativa, não como opção real
  agora.

## Cobertura bancária

Qualquer agregador sério em 2026 cobre os cinco grandes (Banco do Brasil,
Itaú, Bradesco, Santander, Caixa) e os principais digitais (Nubank, Inter,
C6) — Mercado Pago também está no ecossistema Open Finance como instituição
de pagamento. Então tecnicamente as duas contas que você mencionou (Mercado
Pago e Nubank) estariam cobertas se formos pelo caminho 2.

## Investimentos parados

Open Finance no Brasil já expandiu pra cobrir dados de investimento (não só
conta corrente), então em tese um saldo parado em CDB/fundo/etc. também
aparece via agregador. Pelo caminho manual (opção 1), isso também é só mais
um tipo de "conta externa" com saldo atualizado à mão.

## Parte A — Pendências fora do código (só se for pelo caminho 2)

1. Cotar direto com Pluggy/Belvo/outro pra confirmar preço atual pro volume
   de usuários do CamFinx (os valores acima são os de tabela pública/relato
   de terceiros, não uma cotação oficial).
2. Decidir se esse custo entra na conta como um recurso do plano pago atual
   ou se precisa virar um plano novo, mais caro, só pra quem quiser essa
   função (dado o custo fixo mensal alto independente de quantos usuários
   usam de fato).
3. Revisar texto de consentimento/LGPD — o usuário precisa entender
   claramente que está autorizando compartilhamento de dados bancários com
   um terceiro (o agregador), não só com o CamFinx.

## Parte B — Pendências de código

### Caminho 1 (manual) — o que dá pra começar já

1. Tabela `contas_externas`: `user_id`, `nome`, `tipo` (conta/investimento),
   `saldo`, `atualizado_em`.
2. Tela nova (aba em Configurações ou seção própria) pra cadastrar/editar
   contas externas e o saldo.
3. Bloco "Patrimônio total" no Dashboard, somando: saldo das contas externas
   + o que já existe de renda/gastos do mês — separado visualmente do
   "Trilho do mês" atual, porque é uma visão de acúmulo, não de fluxo mensal.

### Caminho 2 (Open Finance via agregador) — só depois de validar o custo

1. Client HTTP do provedor escolhido, com token em variável de ambiente
   (mesmo cuidado dos outros: nunca exposto ao client).
2. Fluxo de conexão: botão "Conectar banco" → abre o widget/redirect do
   provedor → volta com um `item_id` associado ao `user_id`.
3. Job periódico (mesmo padrão sugerido no doc de WhatsApp, via Vercel Cron)
   pra buscar saldo atualizado e sincronizar com `contas_externas` — nesse
   caso o saldo deixa de ser editado à mão e passa a vir da API.
4. Tratar renovação de consentimento (expira, precisa o usuário autorizar de
   novo periodicamente).

## O que falta decidir

- Faz sentido começar pelo caminho 1 (manual) agora e deixar o Open Finance
  pra quando o número de assinantes justificar o custo fixo mensal?
- Vale a pena já cotar direto com a Pluggy pra ter um número real (os R$ 2,5k
  são de tabela pública, pode ter condição diferente negociando direto)?
