# Deploy para produção — passo a passo

Guia de referência pra publicar mudanças no CamFinx em produção
(`https://www.camfinx.online/`). Cobre tanto o dia a dia (só código) quanto
o cenário completo (schema novo no banco + variáveis de ambiente + Mercado
Pago), com as pegadinhas reais que já aconteceram nesta sessão.

## Visão geral da infraestrutura

- **Código**: GitHub (`git@github.com:mayconcamargo/gestaodecontas.git`, branch `main`).
- **Deploy**: Vercel, com deploy automático de produção a cada `git push origin main`. **Não existe etapa de aprovação manual** — o push já publica.
- **Banco**: Supabase, **dois projetos separados**:
  - Dev: `kxafhbgeootcnluekspl` (usado localmente via `.env.local`).
  - Produção: projeto separado, usado pela Vercel.
- **Pagamentos**: Mercado Pago, produto "Assinaturas" (PreApproval recorrente mensal/anual). Webhook em `/api/mercadopago/webhook`.
- **Domínio**: `www.camfinx.online` (configurado na Vercel).

## Checklist rápido (mudança só de código, sem schema novo)

1. `npx tsc --noEmit -p .` — typecheck limpo.
2. `npm run build` — build de produção sem erro.
3. Rodar a suíte de e2e relevante (`npm run test:e2e`, e `npm run test:e2e:planos` se mexeu em algo de plano/assinatura).
4. `git add` só os arquivos relevantes (nunca `git add -A` sem revisar — `.env*` já está no `.gitignore`, mas vale conferir `git status` mesmo assim).
5. `git commit` com mensagem clara (`feat:`/`fix:`/etc.) e `Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>` quando for o Claude commitando.
6. `git push origin main` — **isso já publica em produção**, não tem volta fácil (só um novo commit corrigindo, ou reverter).
7. Conferir o deploy na aba **Deployments** da Vercel até aparecer "Ready".
8. Testar a mudança de verdade no site (`https://www.camfinx.online`).

## Checklist completo (schema novo no banco)

Sempre que uma mudança mexe em `supabase/schema.sql`:

1. **Rodar a migração no banco de DEV primeiro**, validar lá.
2. Depois de validado, rodar a **mesma migração em produção** — normalmente o arquivo `supabase/schema.sql` inteiro (ele é **idempotente**: todo `create table` tem `if not exists`, toda coluna nova tem `add column if not exists`, toda constraint é `drop ... if exists` seguido de `add constraint`). Colar o arquivo inteiro no SQL Editor do projeto de produção é seguro mesmo com dados reais já existentes.
3. **Sempre que adicionar coluna nova**: ir em **Settings → Data API** no Supabase e desligar/ligar "Automatically expose new tables" → Save. Isso força o PostgREST a recarregar o schema cache — sem isso, a API volta erro `PGRST204`/`PGRST205` ("Could not find column in schema cache") mesmo com a coluna já existindo no banco. O comando SQL `NOTIFY pgrst, 'reload schema';` **não é confiável** neste projeto (o pooler em modo transação parece engolir o LISTEN/NOTIFY).
4. Se a mudança for uma migração **de dados única** (não estrutural) — tipo "todo mundo que já tem conta ganha 30 dias de trial a partir de agora" — **não coloque isso dentro de `schema.sql`**. Esse arquivo é reexecutado a cada nova migração; uma data calculada "a partir de agora" resetaria o valor de todo mundo toda vez que o schema rodasse de novo. Escreva como um script SQL separado, documentado como "rodar uma vez só".
5. Só depois de 1-4 estarem confirmados, seguir com o checklist rápido acima (código/deploy).

## Variáveis de ambiente na Vercel

**Settings → Environment Variables**, escopo **Production**:

| Variável | O que é |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL do projeto Supabase de **produção** |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Anon key do projeto de produção |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role do projeto de produção (usada só no webhook e em rotas sem sessão — nunca em Server Components/Actions normais) |
| `MERCADOPAGO_ACCESS_TOKEN` | Access token de **produção real** do Mercado Pago (ver seção de pegadinhas abaixo — é fácil pegar o errado) |
| `NEXT_PUBLIC_SITE_URL` | `https://www.camfinx.online` |
| `RESEND_API_KEY` | API key do Resend (resend.com), usada pela tela de Suporte (Configurações → Suporte) pra enviar o email com a mensagem do usuário |

⚠️ **Trocar uma env var na Vercel NÃO redeploya sozinho.** Depois de editar, precisa ir em **Deployments** → menu "⋯" do deployment mais recente → **Redeploy** pra pegar o valor novo.

## Mercado Pago — configuração do webhook

No painel de developers (`mercadopago.com.br/developers/panel`), dentro da aplicação:

1. **Suas Integrações → \[sua aplicação\] → Webhooks → Configurar notificações.**
2. URL de produção: `https://www.camfinx.online/api/mercadopago/webhook`
3. Marcar o evento **"Planos e assinaturas"** (é o que dispara `subscription_preapproval`, o único tipo que o código processa).
4. Salvar — gera uma "assinatura secreta" que **não é usada** pelo nosso código (o webhook valida re-consultando a API do Mercado Pago com o access token, em vez de confiar no payload/assinatura da notificação).

### Pegadinha: token de "Conta de Teste" vs conta real

O prefixo `APP_USR-` **não garante** que o token é de uma conta real — contas
de teste do Mercado Pago também geram tokens `APP_USR-` (só que pertencem a
uma "Conta de Teste", não à sua conta de vendedor real). Isso já causou um
bug real em produção: toda tentativa de criar assinatura falhava com
`"Both payer and collector must be real or test users"`.

Pra confirmar de qual conta é um token, chamar:

```
GET https://api.mercadopago.com/users/me
Authorization: Bearer <token>
```

Se a resposta tiver `"tags": [..., "test_user", ...]`, é conta de teste — **não usar em produção**. O token de produção real fica em: conta real logada → `developers/panel` → aplicação → **"Credenciais de produção"** → botão **"Ativar credenciais"** (se ainda não tiver sido ativado, ele começa desativado por padrão).

## Sequência recomendada pra um "go-live" grande (schema + pagamento junto)

Baseado em como publicamos a Fase 2 + assinatura recorrente:

1. Validar tudo em dev primeiro (schema, código, testes e2e).
2. Rodar `schema.sql` completo em produção.
3. Rodar qualquer migração de dados única separada (ex.: rollout de trial pra contas existentes).
4. Confirmar variáveis de ambiente na Vercel (todas as 5 da tabela acima).
5. Confirmar domínio em **Settings → Domains** (status "Valid Configuration").
6. Configurar/confirmar webhook do Mercado Pago (URL + evento certo).
7. Confirmar que o `MERCADOPAGO_ACCESS_TOKEN` é de conta real (`/users/me`, sem `test_user` nas tags).
8. **Só então** `git push origin main`.
9. Esperar o deploy ficar "Ready".
10. Validar no site de verdade: cadastro, páginas principais, e — se mexeu em pagamento — **completar um pagamento real de teste** (pequeno valor, ex. plano mensal) pra confirmar que o webhook realmente libera o acesso. Isso é o único passo que não dá pra validar 100% sem gastar dinheiro de verdade.
11. Conferir os logs da Vercel (**Deployments → \[deploy\] → Logs**) se algo não bater — toda falha do webhook fica registrada com `console.error("Erro ao criar assinatura no Mercado Pago:", err)` ou `"Erro ao processar webhook de assinatura do Mercado Pago:"`.

## E-mail transacional (recuperação de senha, confirmação de cadastro)

O Supabase Auth (GoTrue) manda esses e-mails via SMTP configurado em
**Authentication → Emails → SMTP Settings**. **Nunca usar o Gmail pessoal
(`smtp.gmail.com`) como servidor SMTP aqui** — o próprio Supabase já avisa
("designed for sending personal rather than transactional email messages")
e na prática causa falha real de envio (ver tabela de erros abaixo). Gmail
não foi feito pra disparo automatizado por um sistema.

**Solução: Resend como provedor de SMTP**, usando um subdomínio dedicado só
pra e-mail (`mail.camfinx.online`), não o domínio raiz — isso isola a
reputação de envio (spam/bounce) sem afetar o domínio principal do site.

Passo a passo (feito uma vez, não precisa repetir):

1. Criar conta em [resend.com](https://resend.com) (grátis, 100 e-mails/dia).
2. **Domains → Add domain** → `mail.camfinx.online` (subdomínio, não `camfinx.online` puro — o próprio Resend recomenda isso).
3. Região: São Paulo (`sa-east-1`), já que os usuários são do Brasil.
4. Clicar em **Auto configure** — como o domínio já está na Vercel, o Resend se conecta direto na conta Vercel e cria os registros DNS sozinho (1 MX + 2 TXT, pra SPF/DKIM). Só precisa clicar **Allow** na tela de autorização da Vercel.
5. Esperar o status do domínio virar **Verified** no Resend (propagação de DNS via Vercel — pode levar minutos a algumas horas).
6. Só depois de verificado: pegar host/porta/usuário/senha SMTP do Resend e colar em **Supabase → Authentication → Emails → SMTP Settings** (produção), substituindo a config antiga do Gmail. Sender email passa a ser algo como `naoresponda@mail.camfinx.online`.
7. Testar o fluxo de "Esqueci minha senha" de ponta a ponta em produção depois de trocar.

## Erros já vistos e como reconhecer

| Sintoma | Causa real | Onde olhar |
|---|---|---|
| `PGRST204`/`PGRST205` logo após criar coluna nova | Schema cache do PostgREST desatualizado | Data API → toggle off/on → Save |
| Conta nova/trial válido aparecendo bloqueada (`Assine o CamFinx`) do nada | Algo escreveu `plano`/`status`/`perfis.status` errado (ex.: webhook processando evento que não devia) | `acessoLiberado()` em `src/lib/planos.ts` tem uma rede de segurança baseada em `trial_termina_em` — se está falhando mesmo assim, o bug está em algo que zerou/alterou essa coluna também |
| Botão "Confirmar" trava no checkout do Mercado Pago | Provável atraso de propagação logo após ativar credenciais de produção pela primeira vez — tende a resolver em minutos/horas | Checar notificações da conta Mercado Pago (não o painel de developers) |
| `"Both payer and collector must be real or test users"` | Token de produção configurado é na verdade de uma Conta de Teste | `GET /users/me` com o token, checar `tags` |
| Página carrega em branco / "This page couldn't load" | Acessou o domínio sem `www.` (só `www.camfinx.online` está configurado como válido na Vercel) | Settings → Domains |
| "Esqueci minha senha" mostra `{}` ou erro genérico na tela; rede mostra `{code: "unexpected_failure", message: "Error sending recovery email"}` | SMTP de produção configurado com Gmail pessoal, que bloqueia envio automatizado | Supabase → Authentication → Emails → SMTP Settings — trocar pro Resend (ver seção "E-mail transacional" acima). O `{}` na tela já foi endurecido em `src/lib/erroAuth.ts` pra cair numa mensagem genérica em vez de vazar o erro cru do SDK. |
