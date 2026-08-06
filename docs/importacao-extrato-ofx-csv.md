# Importação de extrato (OFX/CSV) como alternativa ao Open Finance

> Análise de viabilidade — nada implementado. Documento complementar ao [`comparativo-mercado-pierre.md`](comparativo-mercado-pierre.md) (item 2, "Conexão bancária"), detalhando um caminho intermediário entre "tudo manual" (o CamFinx hoje) e "Open Finance completo".

## O problema que isso resolve

O maior gap do CamFinx frente a produtos como o Pierre é que todo lançamento precisa ser digitado à mão. Open Finance resolveria isso por completo (sincronização automática, em tempo real), mas é caro e complexo de construir. Importação de arquivo (OFX ou CSV) entrega boa parte do mesmo benefício — não digitar cada gasto — por uma fração do custo, sem ongoing fee por conexão e sem o fluxo de autorização bancária.

## OFX — o formato

**Open Financial Exchange**: formato XML que praticamente todo banco brasileiro oferece como opção de exportação de extrato (é o mesmo formato usado por Quicken/GnuCash há décadas — não é nada exótico). O fluxo do usuário:

1. Usuário entra no app/site do próprio banco, exporta o extrato de um período em OFX.
2. Sobe esse arquivo no CamFinx (upload manual — sem integração com o banco, sem autorização, sem senha compartilhada).
3. CamFinx interpreta o arquivo e apresenta as transações pra revisão.

### Estrutura relevante de um arquivo OFX
Cada transação vem dentro de um bloco `<STMTTRN>` com, essencialmente:
- `<TRNTYPE>` — tipo (débito/crédito)
- `<DTPOSTED>` — data
- `<TRNAMT>` — valor (negativo pra débito, positivo pra crédito, na maioria dos bancos)
- `<FITID>` — ID único da transação **dentro daquele banco** — essencial para não duplicar lançamentos se o usuário subir períodos sobrepostos
- `<MEMO>` ou `<NAME>` — descrição/estabelecimento

OFX 2.x é XML válido (parseia com qualquer parser XML padrão). OFX 1.x é SGML (mais permissivo, tags às vezes sem fechamento) — a maioria dos bancos brasileiros ainda exporta na variante 1.x, então o parser precisa ser tolerante a isso (ou usar uma lib pronta como `node-ofx-parser`/`ofx-js` em vez de escrever um parser XML estrito do zero).

## CSV — o complemento

Nem todo banco exporta OFX de forma confiável (varia principalmente entre bancos digitais); praticamente todos exportam CSV. Trade-off inverso do OFX:
- **Vantagem**: parsing trivial, nenhuma lib necessária.
- **Desvantagem**: não tem um padrão — cada banco usa colunas, ordem e formato de data diferentes. Precisa de uma camada de mapeamento (o usuário indica, na primeira vez, qual coluna é data/descrição/valor) ou templates prontos pros bancos mais comuns no Brasil (Nubank, Itaú, Bradesco, Banco do Brasil, Inter).

## Desenho da feature, reaproveitando o que já existe

O CamFinx já tem a peça mais importante pronta: `salvarLancamentos` (`src/app/(app)/lancamentos/acoes.ts`) já aceita um array de lançamentos, já faz batch insert, e já checa o limite do plano grátis. A importação só precisa alimentar essa mesma função com dados vindos do arquivo em vez de vindos do formulário.

Fluxo proposto:

1. **Nova rota** `/lancamentos/importar` (ou uma seção na própria página de Lançamentos): upload de arquivo (`.ofx` ou `.csv`).
2. **Parser no servidor** (`"use server"` ou API route): extrai `{ data, descricao, valor, fitid? }` de cada transação.
3. **Tela de revisão** (client component, parecido com o padrão de `FormLancamentos`): lista as transações importadas, cada linha com um `<select>` de categoria (igual ao formulário atual) — pré-selecionando uma sugestão quando o nome do estabelecimento já bateu com uma categoria usada antes pelo mesmo usuário (busca simples por texto, não precisa de IA nessa primeira versão).
4. **Confirmar importação** → chama `salvarLancamentos` com o array revisado, do mesmo jeito que o lançamento em lote manual já funciona hoje.
5. **Dedupe**: guardar o `FITID` (quando existir — CSV normalmente não tem) numa coluna nova em `lancamentos` (`fitid text`, com índice único por `user_id` + `fitid`) pra ignorar transações já importadas se o usuário subir o mesmo período de novo.

## Esforço estimado

| Peça | Esforço |
|---|---|
| Parser OFX (lib pronta + adaptação) | Baixo |
| Parser CSV + mapeamento de colunas | Baixo-médio (o mapeamento manual/templates é o trabalho real) |
| Tela de upload | Baixo |
| Tela de revisão/categorização | Médio (é essencialmente uma variação do `FormLancamentos` já existente) |
| Dedupe (`fitid`) | Baixo (uma coluna + índice único) |
| **Total** | **Baixo-médio** — dias a poucas semanas, não meses |

Comparado a Open Finance (alto esforço, custo recorrente por conexão, dependência de um agregador terceiro), isso é ordens de grandeza mais simples de construir e não tem custo variável nenhum.

## Limitações honestas (por que isso não é "Open Finance de graça")

- **Não é automático de verdade**: o usuário ainda precisa lembrar de exportar e subir o arquivo periodicamente — não sincroniza sozinho.
- **Sem visão em tempo real**: o saldo/gasto só reflete a realidade até a data do último arquivo importado.
- **Qualidade do dado varia por banco**: descrição de estabelecimento em extrato bancário costuma ser crua/truncada (`"MERCPAG*IFOOD"` em vez de "iFood") — a categorização sugerida por casamento de texto vai errar mais que a de um produto com IA de verdade.
- **Ainda exige uma ação manual do usuário** pra cada importação — reduz o atrito de digitar, mas não elimina o atrito de "lembrar de fazer isso".

## Onde isso entra na priorização geral

Encaixa **entre** os itens 1-2 (baixo custo) e o item 4 (Open Finance) do documento de comparativo — é o degrau lógico antes de decidir se vale investir em integração bancária de verdade: valida se "importar em vez de digitar" já resolve a dor percebida do usuário, com uma fração do investimento e sem o compromisso de longo prazo (custo recorrente, dependência de terceiro) que o Open Finance traria.
