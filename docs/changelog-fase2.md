# Changelog — Fase 2 (desde a publicação da Fase 1)

> Base de comparação: commit `994ae53` (Fase 1 — detecção de anomalia, PWA, importação de extrato, paywall), que é o que está publicado em produção agora. Tudo abaixo está em dev, **nada commitado nem publicado ainda**.

## Configurações reestruturada em abas

Tela de Configurações deixou de ser uma lista solta de seções e virou 3 abas — `src/components/configuracoes/AbasConfiguracoes.tsx`:

- **Meu perfil**: e-mail, data de cadastro, troca de senha (senha atual + nova + confirmar, com checklist de regras ao vivo) e a seção Plano (que já existia). Troca de senha reautentica com a senha atual antes de trocar (`signInWithPassword` seguido de `updateUser`), pra não deixar trocar sem confirmar a atual.
- **Modelos**: seletor entre os métodos de orçamento disponíveis. Os dois formulários (percentuais do 50/30/20 e alocação do Base Zero) ficam **sempre visíveis e editáveis**, independente de qual modelo está ativo no momento — só o card selecionado muda.
- **Menu**: toggle switch pra cada item do menu lateral (Dashboard, Lançamentos, Categorias, Contas fixas, Renda). Configurações em si nunca aparece na lista — fica sempre visível, pra nunca travar o acesso à própria tela que controla os toggles. Tem botão "Salvar" explícito (não salva sozinho no clique) — decisão tomada depois de um bug real onde o salvamento automático mascarava erros de schema cache do Supabase sem dar chance de perceber antes de navegar pra outro lugar.

## Segundo modelo de orçamento: Orçamento Base Zero

Além do Método 50/30/20 (já existente), a conta agora pode escolher **Orçamento Base Zero** — cada categoria recebe um valor planejado, e a soma precisa fechar com a renda do mês (sobra/falta aparece em tempo real). Tem tela própria de alocação por categoria, agrupada pelos mesmos 3 buckets do método.

**Escopo combinado com o usuário**: por enquanto isso é só o seletor + a tela de configuração do Base Zero. Dashboard e Diagnóstico continuam calculando só no modo 50/30/20 — integrar o Base Zero no cálculo do dashboard fica pra depois, como decisão separada.

- **Banco**: nova coluna `configuracoes.modelo_orcamento`, nova coluna `configuracoes.menu_itens_ocultos` (array), nova tabela `metas_categoria` — ver `supabase/schema.sql`. **Precisa rodar em produção antes de publicar** (mesmo bloco já rodado em dev).

## Rebrand: marca deixa de ser "Método 50/30/20"

Com dois modelos de orçamento disponíveis, a marca do produto não podia mais ser amarrada a um método específico. Trocado só a **identidade** (nome do produto, meta tags, manifest, hero da tela de login) — a taxonomia Necessidades/Desejos/Prioridades continua existindo normalmente como os buckets do método 50/30/20 quando ele está ativo.

- `CamFinx — Método 50-30-20` → `CamFinx — Finanças Pessoais` (manifest, `<title>`)
- Tela de login: painel escuro trocou a barra de percentual fixa (50/30/20) por 3 value props genéricas ("Lance seus gastos em minutos", "Escolha o método que faz sentido pra você", "Acompanhe pra onde o dinheiro vai")

## Análise competitiva: Grana (forlogic)

Login real no produto concorrente (não só landing page, diferente da análise do Pierre) — [`docs/comparativo-mercado-grana.md`](comparativo-mercado-grana.md). Achados aplicáveis, por ordem de custo: detector de duplicados, detecção de parcelamento por regex na descrição, sub-tag livre dentro da categoria, pivot mensal por categoria, importação de extrato via Gmail, múltiplas contas com saldo (o mais caro).

## Bug real encontrado e corrigido no caminho

**Schema cache do PostgREST desatualizado depois de migração via SQL Editor**: depois de rodar `alter table`/`create table` direto no SQL Editor do Supabase, a API (PostgREST) continuou usando o cache de schema antigo — toda tentativa de salvar `modelo_orcamento`, `menu_itens_ocultos` ou gravar em `metas_categoria` falhava com `PGRST204`/`PGRST205` ("Could not find column/table in the schema cache"), **mesmo a coluna/tabela existindo de verdade no banco**. `NOTIFY pgrst, 'reload schema';` pelo SQL Editor não resolveu (provável pooler em modo transaction engolindo o NOTIFY) — só o botão "Reload schema cache" em Settings → API do Dashboard resolveu de fato. Documentado em `docs/skill-config-github-supabase-vercel.md` pra não redescobrir.

## Testes

Nova suíte `src/e2e/tests/configuracoes/configuracoes.spec.ts` (10 testes) + `src/e2e/pages/ConfiguracoesPage.ts` (Page Object): abas, troca de senha (senha atual errada, senha nova fora das regras, caminho feliz), seleção de modelo com persistência, toggle de menu com persistência, e a garantia de que Configurações nunca é ocultável.

**97 testes passando** (87 na suíte principal + 10 na suíte do paywall que tocam Configurações indiretamente).

## O que falta antes de publicar

1. **Rodar em produção** a migração de `modelo_orcamento` / `menu_itens_ocultos` / `metas_categoria` (mesmo bloco já rodado em dev) — **e lembrar de recarregar o schema cache pelo Dashboard**, não só rodar o SQL.
2. Commit + push de tudo isso pro GitHub (nada foi commitado ainda).
3. Sua autorização explícita pra publicar.

## Próximos passos sugeridos (fora do escopo desta rodada)

- **Validar o fluxo de pagamento** (Mercado Pago, plano Pro vitalício) — ainda não testado nesta sessão, é o próximo item pendente.
- Decidir se/quando o Orçamento Base Zero passa a alimentar o Dashboard/Diagnóstico de verdade (hoje só a tela de configuração existe).
- Itens do comparativo com o Grana, começando pelos mais baratos (detector de duplicados, detecção de parcelamento).
