# Deploy para produção — passo a passo

Guia de referência pra publicar mudanças no CamFinx em produção
(`https://www.camfinx.online/`). Cobre tanto o dia a dia (só código) quanto
o cenário completo (schema novo no banco + variáveis de ambiente), com as
pegadinhas reais que já aconteceram nesta sessão.

CamFinx é 100% gratuito, sem trial, sem plano pago nem integração de
pagamento (Mercado Pago foi removido do projeto) — todo usuário logado tem
acesso total ao app, sem limites nem telas bloqueadas.

## Visão geral da infraestrutura

- **Código**: GitHub (`git@github.com:mayconcamargo/gestaodecontas.git`, branch `main`).
- **Deploy**: Vercel, com deploy automático de produção a cada `git push origin main`. **Não existe etapa de aprovação manual** — o push já publica.
- **Banco**: Supabase, **dois projetos separados**:
  - Dev: `kxafhbgeootcnluekspl` (usado localmente via `.env.local`).
  - Produção: projeto separado, usado pela Vercel.
- **Domínio**: `www.camfinx.online` (configurado na Vercel).

## Checklist rápido (mudança só de código, sem schema novo)

1. `npx tsc --noEmit -p .` — typecheck limpo.
2. `npm run build` — build de produção sem erro.
3. Rodar a suíte de e2e (`npm run test:e2e`).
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
| `NEXT_PUBLIC_SITE_URL` | `https://www.camfinx.online` |
| `RESEND_API_KEY` | API key do Resend (resend.com), usada pela tela de Suporte (Configurações → Suporte) pra enviar o email com a mensagem do usuário |

⚠️ **Trocar uma env var na Vercel NÃO redeploya sozinho.** Depois de editar, precisa ir em **Deployments** → menu "⋯" do deployment mais recente → **Redeploy** pra pegar o valor novo.

## Sequência recomendada pra um "go-live" grande (schema novo + código junto)

1. Validar tudo em dev primeiro (schema, código, testes e2e).
2. Rodar `schema.sql` completo em produção.
3. Rodar qualquer migração de dados única separada, se houver.
4. Confirmar variáveis de ambiente na Vercel (tabela acima).
5. Confirmar domínio em **Settings → Domains** (status "Valid Configuration").
6. **Só então** `git push origin main`.
7. Esperar o deploy ficar "Ready".
8. Validar no site de verdade: cadastro, login, e as páginas principais.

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
| Página carrega em branco / "This page couldn't load" | Acessou o domínio sem `www.` (só `www.camfinx.online` está configurado como válido na Vercel) | Settings → Domains |
| "Esqueci minha senha" mostra `{}` ou erro genérico na tela; rede mostra `{code: "unexpected_failure", message: "Error sending recovery email"}` | SMTP de produção configurado com Gmail pessoal, que bloqueia envio automatizado | Supabase → Authentication → Emails → SMTP Settings — trocar pro Resend (ver seção "E-mail transacional" acima). O `{}` na tela já foi endurecido em `src/lib/erroAuth.ts` pra cair numa mensagem genérica em vez de vazar o erro cru do SDK. |
