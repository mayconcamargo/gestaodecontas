# Proposta: o que trazer pro CamFinx

> Recomendação objetiva, juntando [`comparativo-mercado-pierre.md`](comparativo-mercado-pierre.md) e [`importacao-extrato-ofx-csv.md`](importacao-extrato-ofx-csv.md). Nada implementado — é a decisão de prioridade, pra quando for hora de implementar.

## A proposta, resumida

Trazer **3 itens agora** (baixo custo, alto retorno), **1 depois** (médio custo, mas só depois dos 3 primeiros provarem valor), e **explicitamente adiar** Open Finance, WhatsApp e app nativo — não porque não valem a pena, mas porque cada um deles só faz sentido depois que o degrau anterior validar a demanda.

## Fase 1 — agora (semanas, não meses)

### 1. Importação de extrato (OFX/CSV) — em vez de Open Finance direto
É o item de maior alavancagem da lista inteira: ataca o maior gap real (tudo no CamFinx é digitado à mão) sem o custo recorrente nem a complexidade de integrar um agregador de Open Finance. A peça mais difícil (`salvarLancamentos`, inserção em lote com checagem de limite) **já existe** — o trabalho novo é parser de arquivo + tela de revisão. Ver o documento dedicado pro desenho completo.

### 2. PWA
Resolve "preciso de algo no celular" com dias de trabalho, não semanas — manifest, service worker, ícones, em cima do código web que já existe. Não substitui um app nativo de verdade, mas valida barato se isso já é suficiente antes de comprometer com uma reescrita completa em React Native.

### 3. Detecção de anomalia por regra fixa
Sem IA nenhuma: alertar quando um lançamento foge muito da média histórica daquela categoria (ex.: 3x o gasto médio em "Streaming"). Encaixa direto no `Diagnóstico` que já existe hoje — é extensão de uma feature, não uma nova.

**Por que esses três juntos**: nenhum dos três muda a arquitetura do produto, nenhum tem custo recorrente novo, e juntos já cobrem duas das quatro coisas que mais chamam atenção na comparação com o Pierre (mobile e "o app percebe coisas por mim") sem tocar no que é mais caro/arriscado (Open Finance, IA de verdade).

## Fase 2 — depois que a Fase 1 estiver rodando

### 4. Assistente de IA conversacional sobre os próprios dados
Só faz sentido depois da importação de extrato existir — é quando há dado suficiente (e menos atrito pra gerar esse dado) pra uma IA responder algo útil. Os dados já estão estruturados no Supabase; é orquestração sobre o que já existe, não um projeto de IA do zero. Esse é o item que mais bate de frente com o diferencial central do Pierre ("a IA cuida da sua grana") — vale investir aqui antes de WhatsApp ou Open Finance, porque é o que mais muda a percepção do produto por um custo ainda razoável.

## Adiado de propósito (não é "não vamos fazer", é "não agora")

| Item | Por que esperar |
|---|---|
| **Open Finance completo** | Só reavaliar depois que a importação por arquivo (Fase 1) rodar de verdade com usuários reais — se isso já resolver a dor percebida, o custo recorrente e a complexidade do Open Finance podem nem se justificar. Decisão de negócio, não só técnica. |
| **WhatsApp** | Só faz sentido como canal a mais pro assistente de IA (Fase 2) — construir isso antes não tem o que entregar. |
| **App nativo** | Só reconsiderar se o PWA (Fase 1) mostrar que "instalável" não é suficiente e o usuário realmente precisa de loja/recursos nativos do aparelho. |

## O que fica de fora da proposta, por decisão, não por esquecimento

- **Assinatura recorrente**: o Pierre cobra por mês; o CamFinx cobra uma vez. Isso continua sendo o diferencial do negócio, não um gap.
- **Categorização 100% automática por IA**: só vira prioridade se/quando o volume de transações importadas (Fase 1) tornar a categorização manual claramente o gargalo — começar com casamento simples por nome do estabelecimento é suficiente por enquanto.
