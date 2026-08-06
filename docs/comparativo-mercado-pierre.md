# Comparativo de mercado: CamFinx vs. Pierre Finance

> Análise gerada a partir da landing page pública do Pierre (lp.pierre.finance) em 04/08/2026, comparada ao estado real do código do CamFinx nesta data. Não é uma auditoria oficial do produto deles — é o que a página de marketing comunica.

## Resumo executivo

Pierre e CamFinx resolvem o mesmo problema (organizar a vida financeira pessoal) por caminhos opostos:

| | **CamFinx** | **Pierre** |
|---|---|---|
| Como os dados entram | Manual (você digita cada lançamento) | Automático (lê extratos via Open Finance) |
| Motor principal | Método 50/30/20, estrutura e disciplina | IA conversacional, "a IA cuida pra você" |
| Cobrança | Pagamento único vitalício (R$ 29,90) | Assinatura recorrente (R$ 39–199/mês) |
| Plataforma | Web (responsivo) | App mobile + web + WhatsApp |
| Contas bancárias | Não conecta a banco nenhum | Conecta 100+ bancos via Open Finance |

O Pierre não é um concorrente "melhor" em todo eixo — é um produto **estruturalmente diferente**, apostando em automação e IA onde o CamFinx aposta em método e simplicidade de entrada manual barata. Isso importa pra decisão: alguns gaps abaixo são "fazer isso muda o que o CamFinx é", não só "adicionar uma feature".

## O que o Pierre tem, hoje, segundo a página deles

- **App mobile** (iOS/Android) + versão web + **integração via WhatsApp**
- **Conexão bancária via Open Finance** (regulado pelo Banco Central), 100+ instituições, só leitura, sem compartilhar senha
- **Categorização automática** de transações via IA
- **Detecção de cobranças estranhas/incomuns** (uma forma de detecção de anomalia)
- **Consolidação de múltiplas contas e investimentos** numa tela só
- **Agente de IA conversacional** — o produto central é literalmente "converse com sua IA sobre sua grana"
- **Lembretes de pagamento** e relatórios personalizados
- **Cadastro em 30 segundos**
- Planos: Grátis (1 banco, 1 agente) → Pro R$39/mês (5 bancos, 2 agentes) → Premium R$199/mês (bancos ilimitados, 10 agentes)

## O que o CamFinx tem, hoje (conferido no código)

- Lançamento manual de gastos (avulso ou em lote), contas fixas recorrentes, renda
- 15 categorias padrão do método + categorias próprias
- Dashboard: trilho visual (meta vs. real por grupo), gráfico de evolução mensal, gráfico por categoria, diagnóstico de onde o mês estourou (regras fixas, não IA)
- Autenticação por e-mail/senha, recuperação por código
- Plano grátis com limites (10 lançamentos/mês, 2 categorias próprias, 1 fonte de renda/mês) → Pro vitalício por pagamento único via Mercado Pago
- Web responsivo — **sem app mobile, sem PWA instalável, sem IA, sem conexão bancária, sem WhatsApp**

## Gaps, organizados por esforço real (não por "seria legal ter")

### 1. App mobile — o item que você já sabia
Duas rotas bem diferentes em custo:

| Caminho | Esforço | O que dá |
|---|---|---|
| **PWA** (manifest + service worker + ícones, tudo em cima do código web atual) | Baixo — dias, não semanas | Instalável na tela inicial, funciona quase como app, notificações push são possíveis; **não** aparece na App Store/Google Play |
| **App nativo** (React Native/Expo, reaproveitando o mesmo backend Supabase) | Alto — reescreve toda a UI numa stack nova | Presença nas lojas, sensação 100% nativa, acesso a recursos do aparelho |

**Recomendação**: PWA primeiro, como validação barata de que "ter algo instalável no celular" já resolve a maior parte da dor, antes de investir num app nativo de verdade.

### 2. Conexão bancária (Open Finance) — o maior gap estrutural
Não dá (nem faz sentido) para o CamFinx virar um participante direto do Open Finance — isso é para instituições financeiras regulamentadas. O caminho realista é integrar com um **agregador que já tem a certificação**: Pluggy, Belvo ou Quanto são os nomes conhecidos no Brasil, todos com API e free tier/sandbox para começar.

- **Esforço**: médio-alto — integração de API, fluxo de autorização do usuário, mapeamento de transações importadas pras categorias do método, mais um custo recorrente por conexão ativa (cobrado pelo agregador).
- **Isso muda o produto**: hoje o CamFinx é 100% "você decide o que digitar" — importação automática exige decidir o que fazer com transações que não se encaixam limpo numa categoria (é aqui que entra categorização automática, ver item 4).
- **Caminho intermediário mais barato**: ver [`docs/importacao-extrato-ofx-csv.md`](importacao-extrato-ofx-csv.md) — importar arquivo OFX/CSV exportado do banco entrega boa parte do benefício ("não digitar cada gasto") sem o custo recorrente nem a complexidade de integrar com um agregador de Open Finance.

### 3. Assistente de IA conversacional
Diferente do Open Finance, isso é totalmente viável sem virar um projeto gigante: os dados já estão estruturados no Supabase (lançamentos, categorias, resumo mensal) — um endpoint que manda esse contexto pra um modelo (Claude, por exemplo) e responde perguntas em linguagem natural ("quanto gastei com delivery esse mês?") é um MVP de esforço médio, não uma reescrita.

- **Esforço**: médio — não precisa treinar modelo nenhum, é orquestração sobre dados que já existem.
- **Alternativa mais barata**: manter o "Diagnóstico" atual (regras fixas) e só adicionar linguagem mais natural nele, sem virar um chat de verdade — resolve parte da percepção sem o custo de manter uma conversa multi-turno.

### 4. Categorização automática de transações
Só vira relevante de verdade se o item 2 (Open Finance) acontecer — sem importação automática, o usuário já escolhe a categoria na hora de lançar. Se/quando a importação existir, começar com casamento simples por nome do estabelecimento antes de partir pra IA.

### 5. Detecção de cobranças estranhas / anomalias
Dá pra fazer uma versão simples **sem IA nenhuma**: alertar quando um lançamento numa categoria foge muito da média histórica daquela categoria (ex.: 3x o gasto médio em "Streaming"). Esforço baixo, encaixa no `Diagnóstico` que já existe.

### 6. Integração com WhatsApp
Só faz sentido depois do item 3 existir (o assistente de IA) — WhatsApp vira só mais um canal de entrada pro mesmo backend de conversa, via WhatsApp Business API (Meta Cloud API direto, ou um provedor como Twilio/Z-API). Esforço médio, mas depende do item 3 estar pronto primeiro.

### 7. Múltiplas contas / investimentos
O CamFinx trata "renda" como entradas de dinheiro, não como contas bancárias de fato — não existe hoje o conceito de "conta corrente X" vs "conta poupança Y", nem rastreamento de investimentos. Isso é consequência natural de não ter Open Finance (item 2); não faz sentido construir isso manualmente antes de decidir se a importação automática vai existir.

## O que NÃO é gap — é posicionamento diferente, de propósito

- **Pagamento único vs. assinatura**: o Pierre cobra R$39–199/**mês**; o CamFinx cobra R$29,90 **uma vez, para sempre**. Isso não é uma limitação a corrigir — é a aposta central do negócio. Adotar assinatura recorrente pra "igualar" jogaria fora esse diferencial.
- **Manual vs. automático**: o método 50/30/20 do CamFinx pressupõe intencionalidade no lançamento — parte do valor é a pessoa parar e categorizar o próprio gasto, não terceirizar isso pra uma IA. Automatizar tudo pode, inclusive, enfraquecer essa proposta original.

## Priorização sugerida (se o objetivo é "competir de verdade")

1. **PWA** (baixo custo, mobile já resolvido em boa parte)
2. **Anomalias por regra fixa** (baixo custo, já bate o "Pierre detecta cobrança estranha")
3. **Assistente de IA sobre os próprios dados** (médio custo, é o maior diferencial percebido do Pierre)
4. **Open Finance via agregador** (alto custo, alto risco de descaracterizar o produto — vale decidir com calma, não como reação ao concorrente)
5. **WhatsApp** e **app nativo** — dependem dos itens acima existirem primeiro pra fazer sentido
