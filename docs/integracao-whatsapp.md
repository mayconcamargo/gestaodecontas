# Integração com WhatsApp — o que falta pra mandar lembretes de conta/dívida

Levantamento de tudo que precisa ser decidido e feito pra o CamFinx conseguir
mandar mensagem de WhatsApp pro usuário avisando de conta fixa vencendo,
parcela de empréstimo, fatura de assinatura etc. Nada disso está implementado
ainda — este arquivo é o ponto de partida antes de escrever qualquer código.

## Resumo da decisão mais importante: oficial x não-oficial

Existem dois caminhos bem diferentes pra automatizar WhatsApp. Escolher errado
aqui é o risco mais caro do projeto todo.

| | **API oficial (Meta Cloud API / BSP)** | **API não-oficial (Z-API, Evolution API, WPPConnect)** |
|---|---|---|
| Como funciona | Integração sancionada pela Meta, direto ou via um provedor parceiro (BSP) | Automatiza um número comum do WhatsApp Web/celular por engenharia reversa do protocolo |
| Risco de banimento do número | Não existe — é o canal oficial | Real. A Meta pode banir o número a qualquer momento, sem aviso |
| Precisa de template aprovado | Sim, pra mensagem iniciada pela empresa (ver seção de templates) | Não — manda texto livre, mas por isso mesmo não tem nenhuma garantia de entrega |
| Custo típico | Sem mensalidade da Meta; paga por mensagem entregue (ver tabela de preços) + taxa do BSP se usar um | Mensalidade fixa e simples (ex.: Z-API ~R$ 100/mês por número), sem cobrança por mensagem da Meta |
| Verificação de empresa | Exige CNPJ verificado no Meta Business Manager | Não exige nada — usa um número de celular normal |
| Indicado pra | Produto que vai crescer e depende de entrega confiável (é o caso de um lembrete de pagamento) | Prova de conceito rápida, validar a ideia antes de investir em verificação |

**Recomendação pra esse caso específico**: como a mensagem é sobre dinheiro do
usuário (conta vencendo, parcela de empréstimo), a confiabilidade de entrega
importa — vale a pena ir direto pra API oficial via um BSP barato (ver seção
de provedores), mesmo que dê mais trabalho de configuração inicial.

## Ponto de atenção: "lembrete de pagamento" ≠ "cobrança de dívida"

A política da Meta **proíbe explicitamente uso pra cobrança de dívida**
(debt collection) — isso vale mesmo com todas as licenças em dia. Mas há uma
distinção importante: **lembrete de pagamento amigável cai na categoria
"Utility"**, que é permitida e tem preço bem mais baixo que Marketing.

Isso não deve ser um problema pro CamFinx, porque o app não cobra dívida de
terceiro nenhum — ele lembra o próprio usuário de contas e parcelas que ele
mesmo cadastrou (parecido com lembrete de banco, não com cobrança de
recuperadora de crédito). Mesmo assim, o texto de cada template precisa ser
redigido com tom de lembrete ("sua conta de Internet vence amanhã, R$ 89,90"),
nunca com tom de cobrança agressiva — isso também evita que a Meta
reclassifique o template pra uma categoria mais cara ou rejeite a aprovação.

## Categorias de template e custo aproximado (modelo desde jul/2025)

A Meta cobra por mensagem de template **entregue**, sem mensalidade de
plataforma. O valor depende da categoria e do país do destinatário:

- **Utility** (nosso caso — lembrete de pagamento, aviso de vencimento):
  categoria mais barata, um dos poucos tipos permitidos fora da janela de
  24h de conversa gratuita.
- **Marketing**: promoções, ofertas — mais caro, não é o que precisamos aqui.
- **Authentication**: código de verificação (OTP) — não se aplica ao caso de uso atual.
- **Mensagens dentro da janela de 24h** (resposta a algo que o usuário mandou):
  gratuitas, sem template — mas não servem pra lembrete pró-ativo, porque o
  app é quem inicia a conversa.

Preço de Utility pra mensagens no Brasil costuma ficar numa faixa bem menor
que Marketing (80-90% mais barato) — vale confirmar o valor exato direto no
painel do provedor escolhido antes de estimar custo em escala, porque muda
com frequência.

## Provedores (BSPs) considerados pro Brasil

| Provedor | Perfil | Observação |
|---|---|---|
| **360dialog** | Foco em preço baixo e acesso cru à API oficial | Cobra uma taxa fixa pequena por número + repassa o custo da Meta sem markup — bom se o time vai construir toda a lógica de envio |
| **Twilio** | Plataforma grande, API programável (WhatsApp + SMS + email juntos) | Mais robusto, documentação excelente em inglês, preço um pouco mais alto |
| **Z-API / Evolution API / WPPConnect** | **Não-oficiais** | Baratos e simples, mas com o risco de banimento já descrito — considerar só pra teste, não pra produção com usuário pagante |
| **Zenvia / Take Blip / Message Central** | BSPs com foco no mercado brasileiro (Pix, LGPD, cobrança em R$, suporte em português) | Vale cotar se o suporte em português e a integração com o "jeito brasileiro de cobrar" (boleto/Pix) pesarem na decisão |

## Parte A — Pendências fora do código (conta e verificação)

1. **Criar/usar uma conta Meta Business Manager** pro CamFinx.
2. **Verificar a empresa**: precisa de CNPJ (comprovante da Receita Federal),
   comprovante de endereço atualizado e domínio do site verificado no painel
   da Meta (`camfinx.online` já é nosso, ajuda aqui). Prazo típico: 2 a 10
   dias úteis.
3. **Escolher e contratar um BSP** (ver tabela acima) — ele mediar o acesso
   à API oficial e geralmente cobra uma taxa fixa pequena por número além do
   custo por mensagem da Meta.
4. **Registrar um número de telefone dedicado** pro WhatsApp Business (não
   pode ser um número já usado no WhatsApp pessoal/comum).
5. **Escrever e submeter os templates** pra aprovação da Meta — ex.:
   - "Lembrete de conta fixa": `Olá {{1}}, sua conta de {{2}} vence em {{3}} — valor R$ {{4}}.`
   - "Lembrete de parcela de empréstimo": `Olá {{1}}, a parcela {{2}}/{{3}} do seu empréstimo "{{4}}" vence em {{5}} — valor R$ {{6}}.`
   Aprovação costuma sair em minutos a poucos dias.
6. **Opt-in explícito do usuário** — WhatsApp exige consentimento prévio
   pra mandar mensagem de template. Precisa de uma tela nova em Configurações
   pedindo o número de telefone + um checkbox claro tipo "quero receber
   lembretes de conta por WhatsApp", com opção de desativar depois. Sem
   isso, além de violar a política da Meta, também é exigência de LGPD.

## Parte B — Pendências de código (quando for implementar)

1. **Nova coluna** em `configuracoes` (ou tabela própria) pra guardar
   `whatsapp_numero` e `whatsapp_opt_in` (boolean) por usuário.
2. **Tela de opt-in** em Configurações (nova aba, no mesmo padrão das abas
   já existentes em `AbasConfiguracoes.tsx`) — campo de telefone + checkbox +
   texto claro do que vai ser enviado.
3. **Client HTTP pro BSP escolhido** — variável de ambiente nova
   (ex.: `WHATSAPP_API_TOKEN`), só usada em server actions/rotas server-side,
   nunca exposta ao client (mesmo cuidado já documentado em
   `deploy-producao.md` pra `SUPABASE_SERVICE_ROLE_KEY`).
4. **Job agendado** que roda 1x por dia e:
   - busca contas fixas (`fixas`) e parcelas de empréstimo (`emprestimos`)
     vencendo nos próximos N dias, pros usuários com `whatsapp_opt_in = true`;
   - dispara o template certo pra cada um, respeitando o rate limit do BSP.
   No stack atual (Next.js na Vercel), o jeito mais simples é um **Vercel
   Cron Job** chamando uma rota `/api/cron/lembretes-whatsapp` protegida por
   um segredo compartilhado (não pela sessão do usuário, já que quem chama é
   o cron, não uma pessoa logada).
5. **Log de envio** — tabela simples registrando o que foi mandado, pra quem
   e quando, tanto pra depuração quanto pra não mandar o mesmo lembrete duas
   vezes no mesmo dia.

## O que ainda falta decidir (não dá pra avançar sem responder)

- CamFinx já tem CNPJ verificável, ou vai começar como pessoa física/MEI?
  Isso muda o que dá pra verificar no Meta Business Manager.
- Qual BSP contratar (custo x confiabilidade x suporte em português)?
- Vale começar com um provedor não-oficial só pra validar a ideia com poucos
  usuários antes de investir na verificação oficial, ou já ir direto pro
  caminho definitivo?
