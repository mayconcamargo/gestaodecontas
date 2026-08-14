# MCP (Model Context Protocol) — o que é e impacto no CamFinx

Documento explicativo sobre o Model Context Protocol (MCP), criado pela Anthropic, e uma avaliação honesta de onde ele faria (ou não) sentido no CamFinx hoje.

## O que é o MCP

MCP é um protocolo aberto, padronizado, para conectar modelos de IA (como o Claude) a ferramentas e fontes de dados externas — bancos de dados, APIs, sistemas de arquivos, serviços de terceiros (GitHub, Slack, Linear, Notion, etc.).

A analogia mais usada: **MCP é como uma "USB-C para IA"**. Antes do USB-C, cada dispositivo tinha seu próprio conector proprietário. O MCP resolve o mesmo problema no mundo da IA: em vez de cada empresa criar uma integração customizada e proprietária entre "meu modelo de IA" e "minha ferramenta X", existe um protocolo único que qualquer cliente de IA e qualquer servidor de ferramenta podem falar.

### Como funciona, na prática

- **Servidor MCP**: um programa que expõe um conjunto de capacidades — chamadas de **tools** (ações que o modelo pode executar, tipo "buscar lançamentos do mês"), **resources** (dados que o modelo pode ler) e **prompts** (modelos de instrução reutilizáveis).
- **Cliente MCP**: a aplicação de IA que se conecta a um ou mais servidores MCP e oferece essas capacidades ao modelo durante a conversa. O Claude Desktop, o Claude Code (a ferramenta que estou rodando agora mesmo neste projeto) e o ChatGPT (com suporte parcial) são exemplos de clientes MCP.
- A comunicação segue um formato padronizado (JSON-RPC), rodando localmente (via stdio) ou remotamente (via HTTP/SSE).

Exemplo concreto fora do CamFinx: existe um servidor MCP oficial do GitHub. Quando conectado, um assistente de IA (Claude Desktop, por exemplo) passa a "enxergar" ferramentas como `criar_issue`, `listar_pull_requests`, `buscar_arquivo`, sem que ninguém precise programar essa integração especificamente — o servidor do GitHub já fala o protocolo, e qualquer cliente MCP sabe consumi-lo.

## Onde isso já aparece no seu dia a dia (sem você perceber)

O Claude Code, que você está usando pra desenvolver o CamFinx, já é um cliente MCP por baixo dos panos — as ferramentas internas de edição de arquivo, terminal, etc. seguem esse mesmo modelo de "tools" que o Claude chama sob demanda. Você pode, se quiser, conectar servidores MCP externos ao Claude Code (por exemplo, um servidor MCP do Supabase ou do GitHub) para dar a mim acesso direto a esses sistemas durante as sessões de desenvolvimento, sem precisar copiar/colar SQL ou comandos manualmente.

## Dois cenários bem diferentes pro CamFinx

É importante separar isso em duas categorias, porque o impacto e o risco são completamente diferentes:

### Cenário A — MCP como ferramenta *sua*, de desenvolvimento (não afeta o produto)

Aqui o MCP não entra no código do CamFinx em nenhum momento. Você conectaria servidores MCP às suas próprias ferramentas de IA (Claude Code, Claude Desktop) pra acelerar o *seu* trabalho:

- Um servidor MCP do Supabase, por exemplo, me deixaria consultar/alterar o schema diretamente durante uma sessão, sem você precisar rodar SQL manualmente no painel (resolveria, inclusive, aquele processo manual que temos hoje de eu te passar o SQL e você colar no SQL Editor).
- Um servidor MCP do GitHub me permitiria abrir PRs, comentar issues, etc. diretamente.

**Isso é configuração de ambiente de desenvolvimento, não uma feature do CamFinx.** Zero linhas de código do app mudam. O risco é baixo e contido à sua máquina/fluxo de trabalho.

### Cenário B — Expor um servidor MCP *do próprio CamFinx* (isso sim seria uma feature de produto)

Aqui a ideia seria: o CamFinx expõe seus próprios dados (lançamentos, categorias, empréstimos) como um servidor MCP, permitindo que um usuário conecte, por exemplo, o Claude Desktop dele e pergunte "quanto eu gastei em Alimentação esse mês?" diretamente, sem abrir o app.

Isso é uma mudança de arquitetura real: significa construir e manter um servidor MCP com autenticação por usuário, expondo dados financeiros sensíveis para qualquer cliente de IA que o usuário conectar.

## Pontos positivos

- **Padrão aberto e sem lock-in**: não é uma integração proprietária de um único fornecedor; qualquer cliente de IA compatível funciona.
- **Acelera o seu desenvolvimento (Cenário A)**: elimina etapas manuais como copiar SQL pro editor do Supabase, com baixo risco, já que fica restrito ao seu ambiente local.
- **Diferencial de produto real, se um dia fizer sentido (Cenário B)**: "pergunte pro seu Claude sobre suas finanças" é um recurso genuinamente interessante e alinhado com pra onde o mercado está indo.
- **Ecossistema crescente**: cada vez mais ferramentas (GitHub, Slack, Notion, bancos de dados) já têm servidor MCP pronto, então integrar via MCP tende a ficar mais fácil com o tempo, não mais difícil.

## Pontos negativos / riscos

- **Superfície de segurança nova, se for o Cenário B**: expor dados financeiros via um servidor MCP autenticado é um vetor de ataque a mais pra manter seguro (tokens vazados, escopo de acesso mal configurado, etc.) — segurança em dobro tem que ser prioridade aqui.
- **Ecossistema ainda em amadurecimento**: o protocolo é relativamente novo (lançado no fim de 2024), então práticas de segurança, ferramentas de auditoria e bibliotecas ainda estão evoluindo.
- **Complexidade e manutenção**: um servidor MCP é mais um serviço rodando, mais um contrato de API pra manter compatível, mais uma coisa que pode quebrar em produção.
- **Desalinhado com o estágio atual do projeto**: o CamFinx tem ~9 usuários reais e você mantém o projeto sozinho. Construir e manter um servidor MCP público (Cenário B) é investimento de engenharia que não tem demanda hoje.
- **Não é necessário pra nenhuma feature atual**: tudo que o CamFinx faz hoje (dashboard, lançamentos, diagnóstico, orçamento) funciona perfeitamente sem MCP — não é um requisito técnico, é uma opção estratégica futura.

## Recomendação prática

Pro momento atual do projeto, faz sentido considerar:

1. **Cenário A (ferramenta de dev) — vale a pena experimentar quando você quiser**, principalmente conectar um servidor MCP do Supabase no Claude Code pra eliminar a etapa manual de copiar SQL pro editor. Baixo risco, ganho real de produtividade.
2. **Cenário B (feature de produto) — não recomendo agora.** Não há demanda de usuário por isso, adiciona superfície de segurança sensível sobre dados financeiros, e o esforço de manutenção não se paga com a base de usuários atual. Vale revisitar essa decisão se o CamFinx crescer bastante ou se você especificamente quiser esse tipo de "assistente financeiro conversacional" como diferencial.

Se quiser, posso te ajudar a configurar o Cenário A (servidor MCP do Supabase no Claude Code) quando fizer sentido — é uma mudança de configuração local, não do projeto em si.
