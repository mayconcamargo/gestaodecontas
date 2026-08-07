# Comparativo de mercado: CamFinx vs. Grana (forlogic)

> Análise gerada em 06/08/2026 navegando de verdade dentro do produto (login fornecido pelo usuário, conta de teste), não só a landing page — diferente do comparativo com o Pierre. Cobre as 12 áreas do menu lateral do Grana. Nenhum valor financeiro real da conta usada no teste é reproduzido aqui, só estrutura de telas e funcionalidade.

## Resumo executivo

Grana e CamFinx atacam o mesmo problema por filosofias opostas:

| | **CamFinx** | **Grana** |
|---|---|---|
| Filosofia | Método guiado (50/30/20): poucas decisões, categorização em 3 grupos | Ferramenta de poder: registra qualquer coisa, sem método imposto |
| Modelo de conta | "Renda" é só entrada de dinheiro, não existe conta bancária de fato | 8 tipos de conta (corrente, cartão, dinheiro, internacional, empréstimo, investimento, patrimônio, **milhas**), multi-moeda |
| Superfície do produto | 5 telas (Dashboard, Lançamentos, Categorias, Contas fixas, Renda) | 12+ módulos (veículos, notas fiscais, imobilizado, empréstimos, listas de compras...) |
| Cobrança | Pagamento único vitalício (R$ 29,90) | Não verificado nesta sessão (não cheguei a abrir a tela de planos) |
| Importação de extrato | OFX/CSV, upload manual (lançado nesta Fase 1) | OFX/CSV + **Gmail conectado busca extrato OFX recebido por e-mail automaticamente** |

Grana não é "melhor" em todo eixo — é um produto para quem já sabe o que quer rastrear e quer controle total. CamFinx aposta no oposto: menos decisões, um método pronto. Isso importa pra leitura dos gaps abaixo — vários deles só fazem sentido se decidirmos competir no terreno do "power user", não no de "simplicidade guiada".

## O que o Grana tem, módulo por módulo

- **Transações**: lista mensal com paginação (◀ Ago/2026 ▶), busca, ordenação, export/import (ícones dedicados), totais do período (transações, saldo inicial, receitas, despesas, **transferências**, saldo final)
- **Nova Transação**: um único modal com 3 tipos (Despesa / Receita / **Transferência** entre contas), campo de "pasta/grupo" (centro de custo) e toggle **"Parcelar"** com número de parcelas — parcelamento nasce junto com o lançamento, não é uma feature separada
- **Recorrentes**: transações que se repetem mensal ou anualmente, organizadas em grupos
- **Orçamento Mensal**: orçado vs. realizado **por categoria** (não só por grupo macro), com média dos últimos 3 meses, diferença, % e um gráfico de linha do histórico por categoria
- **Controle Mensal**: tabela dinâmica (pivot) — categorias nas linhas, meses nas colunas, com toggle "incluir recorrentes" e exportação
- **Detalhamento**: sub-classificação **dentro** de uma categoria (ex.: "Salário" → sub-tags livres), pra segmentar sem multiplicar categorias
- **Veículos**: gastos, abastecimentos e manutenção por veículo cadastrado
- **Listas de Compras**: listas de compras simples, independentes de transação
- **Notas Fiscais**: importa NFC-e (nota fiscal de mercado) e rastreia preço de produto individual ao longo do tempo
- **Imobilizado**: bens patrimoniais com **depreciação automática** calculada
- **Duplicados**: verificador que aponta transações com mesmo valor num intervalo de até 30 dias — pega lançamento em dobro por engano
- **Parcelas**: detecta séries de parcelamento pelo padrão `"- Parcela X/Y"` na descrição (comum em fatura de cartão) e avisa quando uma parcela futura da série está faltando
- **Empréstimo**: simulador completo (define taxa de juros OU valor da prestação, calcula o resto) + acompanhamento de empréstimos/pagamentos/parcelas reais
- **Configurações → Menu**: cada módulo acima pode ser **ligado/desligado individualmente** no menu lateral — resolve o problema óbvio de ter 12 módulos sem afogar quem só quer 3
- **Configurações → Conexões**: login via Google, e um recurso específico — **conectar o Gmail pra importar automaticamente extratos OFX que o banco manda por e-mail**, sem precisar baixar e subir arquivo manualmente
- **Configurações → Moedas**: cotação manual USD→BRL pra contas em moeda estrangeira

## O que o CamFinx tem, hoje

- Lançamento manual (avulso ou em lote), contas fixas recorrentes, renda, importação de extrato OFX/CSV com revisão antes de salvar
- 15 categorias padrão do método (bloqueadas no plano grátis) + categorias próprias, agrupadas nos 3 buckets do método
- Situação (pago/a pagar) por lançamento
- Dashboard: trilho 50/30/20, evolução mensal, gráfico por categoria, gráficos de status/contagem, diagnóstico com detecção de anomalia por regra fixa
- PWA instalável, plano grátis com limites → Pro vitalício via Mercado Pago

## Gaps, por esforço

### Baixo esforço, alto valor percebido

1. **Detector de duplicados** — comparar lançamentos do mesmo usuário com valor igual dentro de uma janela de N dias (ex.: 3 dias, já que nosso volume de lançamento é menor que o do Grana) e sinalizar. É uma query, sem nada novo de UI além de um alerta. Pega o erro clássico de lançar o mesmo gasto duas vezes.
2. **Detecção de parcelamento pelo texto da descrição** — mesma técnica que já usamos pro fingerprint sintético do CSV (regex sobre a descrição). Reconhecer `"Parcela 3/12"` e avisar se a 4/12 não apareceu no mês seguinte é puro pattern-matching sobre dado que já existe.
3. **Sub-tag dentro da categoria** — um campo de texto livre opcional no lançamento (não uma tabela nova), só pra segmentar dentro de "Alimentação" sem forçar o usuário a criar "Alimentação - Mercado" e "Alimentação - Restaurante" como categorias separadas (o que quebraria o limite de 2 categorias próprias do plano grátis).

### Médio esforço

4. **Controle Mensal (pivot mês × categoria)** — complementa bem o dashboard atual: já temos `mediaGastoPorCategoria` calculando histórico por categoria em `src/lib/dados.ts`; é generalizar essa base pra N meses lado a lado numa tabela, mais exportação CSV.
5. **Importação de extrato via e-mail (Gmail)** — evolução natural do importador manual que acabamos de lançar. Exige OAuth do Gmail (escopo readonly), um cron/job pra checar a caixa periodicamente, e reaproveita 100% do parser OFX que já existe. Esforço real está na integração OAuth + jobs agendados, não no parsing.
6. **Orçamento por categoria (não só por grupo macro)** — hoje o CamFinx mostra meta vs. real só nos 3 buckets; um orçamento por categoria individual (com a régua de 3 meses que já calculamos pra anomalia) é extensão de dado que já existe, mas é tela nova.

### Alto esforço / muda o modelo de dados

7. **Múltiplas contas bancárias com saldo** — hoje "renda" é só entrada de dinheiro; não existe o conceito de "essa despesa saiu do Nubank" vs "saiu do Bradesco". Implementar isso sem Open Finance é viável (só cadastro manual de conta + saldo, como o Grana faz no plano básico deles), mas todo lançamento passaria a exigir conta de origem — mudança de schema e de todos os formulários.
8. **Transferência entre contas como tipo de transação** — só faz sentido depois do item 7 existir.

### Módulos verticais (provavelmente fora de escopo)

Veículos, Notas Fiscais (leitura de NFC-e + rastreio de preço por produto), Imobilizado com depreciação, Simulador de empréstimo, Listas de compras, Multi-moeda: cada um é um produto pequeno dentro do Grana. Construir qualquer um desses é esforço alto para um público que hoje não é o do CamFinx — só valeria a pena se decidirmos perseguir o mesmo público "power user" do Grana, e mesmo assim eu priorizaria **um** desses (o mais provável candidato é Veículos, pelo volume de gente que já rastreia combustível em algum lugar) antes de tentar todos.

## O que NÃO é gap — é a aposta central de cada produto

- **Método vs. liberdade total**: o Grana não impõe nenhuma metodologia — o usuário decide sozinho o que rastrear e como. O CamFinx vende exatamente o oposto: 3 grupos, uma régua de 50/30/20, menos decisão pra tomar. Adicionar os 12 módulos do Grana ao CamFinx destruiria essa proposta, não a reforçaria.
- **Menu lateral fixo e curto vs. customizável e longo**: nossa navegação de 5 itens é *intencionalmente* mais enxuta que o "Menu Lateral" configurável do Grana — é a mesma decisão de design em direções opostas: eles otimizam para "caber tudo, esconder o que não uso"; nós otimizamos para "não ter o que esconder".

## Priorização sugerida (se o objetivo é fechar os gaps mais baratos primeiro)

1. **Detector de duplicados** — baixíssimo custo, resolve um erro real e comum
2. **Detecção de parcelamento por texto** — mesma técnica de regex que já usamos, baixo custo
3. **Sub-tag dentro da categoria** — baixo custo, contorna o limite de categorias do plano grátis sem enfraquecê-lo
4. **Controle Mensal (pivot)** — médio custo, reaproveita cálculo que já existe
5. **Importação via Gmail** — médio-alto custo (OAuth + jobs), mas é a evolução natural do que acabamos de lançar
6. **Múltiplas contas com saldo** — alto custo, decisão estrutural — só entrar nisso com calma, é o item que mais muda "o que o CamFinx é"
