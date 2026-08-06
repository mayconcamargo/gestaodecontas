# Skill: Configuração de GitHub, Supabase e Vercel

> Todo problema real de infra encontrado nesta sessão, e como foi resolvido — pra não redescobrir os mesmos do zero num projeto novo.

## GitHub

### Push via SSH falhando no Windows
Sintomas possíveis: `Permission denied (publickey)`, `Host key verification failed`, ou `choose_kex: unsupported KEX method sntrup761x25519-sha512@openssh.com`. O último é porque o OpenSSH/LibreSSL que vem com o Git for Windows não suporta o novo algoritmo de troca de chaves pós-quântico que o GitHub oferece primeiro. Correção que funcionou:
```bash
GIT_SSH_COMMAND="ssh -o KexAlgorithms=curve25519-sha256" git push origin main
```
Usar essa variável em **todo** `git push`/`git fetch` nesse ambiente enquanto o cliente SSH não for atualizado — não é um workaround de uma vez só.

### Convenção de commits
Mensagens curtas, imperativas, em português, com prefixo (`feat:`, `fix:`, `docs:`). Sempre criar um commit novo em vez de `--amend`, a menos que peça explicitamente.

## Supabase

### `schema.sql` sempre idempotente — essa é a regra mais importante
Todo `create table` usa `if not exists`. Toda policy é `drop policy if exists` seguido de `create policy`. Todo trigger é `drop trigger if exists` seguido de `create trigger`. Toda função é `create or replace function`. Todo backfill usa `on conflict ... do nothing`. **Por quê**: isso significa que o arquivo inteiro pode ser colado no SQL Editor e rodado de novo, a qualquer momento, em qualquer ambiente, sem risco de duplicar dados ou quebrar algo que já existe — inclusive serviu como correção rápida de um incidente real de produção (ver abaixo).

### Padrões de RLS usados
- Tabela normal de usuário: policy `"dono"`, `for all using (auth.uid() = user_id) with check (auth.uid() = user_id)`.
- Tabela que todo usuário logado pode **ler por inteiro** mas ninguém edita direto (ex.: `perfis`, espelho de `auth.users` só pra aparecer no Table Editor): policy `"leitura_geral"` (select, `using (true)`), sem policy de insert/update — só o gatilho `security definer` escreve.
- Tabela que cada usuário só lê a **própria linha**, e quem escreve é sempre um processo de servidor (ex.: `assinaturas`, escrita só pelo gatilho de cadastro e pelo webhook de pagamento): policy `"leitura_propria"` (select, `using (auth.uid() = user_id)`), sem policy de insert/update pro cliente.

### Gatilho `security definer` pra seed de conta nova
Padrão pra "toda conta nova já nasce com X": uma função `security definer set search_path = public`, disparada por um trigger `after insert on auth.users`. Ela roda com privilégios elevados (ignora RLS), então consegue inserir em várias tabelas de uma vez. **Cuidado**: se qualquer `insert` dentro dessa função falhar (ex.: uma tabela referenciada não existir mais), a transação inteira do cadastro do usuário é abortada — o Supabase Auth devolve um erro genérico (`"Database error saving new user"`, código `unexpected_failure`) sem expor a causa real ao cliente por segurança.

### Incidente real: tabela `perfis` sumiu da produção
Sintoma: todo cadastro novo falhava com `{code: "unexpected_failure", message: "Database error saving new user"}` — mensagem genérica, sem indicar a causa.

Como foi diagnosticado: o erro do cliente (Auth API) não ajuda. A causa real só apareceu em **Supabase Dashboard → Logs → Postgres Logs** (não os Auth Logs — são logs diferentes), filtrando por `Level = Error`: `42P01 relation "public.perfis" does not exist`, seguido de `25P02 current transaction is aborted`. A tabela tinha sido apagada (provavelmente sem querer, via Table Editor).

Correção: rodar o `schema.sql` inteiro de novo no SQL Editor — como é idempotente, recriou só o que faltava (a tabela `perfis`) e repopulou com os dados de `auth.users` (que nunca tinha deixado de existir — só o espelho sumiu), sem afetar nada mais.

**Lição geral**: sempre que o Supabase Auth devolver um erro genérico tipo "Database error...", o próximo passo é Postgres Logs, não ficar adivinhando a partir da mensagem do cliente.

### Chave de service role: verificar antes de usar, sempre
A `service_role` key ignora RLS por completo. Antes de colar ela em qualquer lugar (`.env.local`, variável de ambiente da Vercel), decodificar o JWT (é só base64, `echo "$JWT" | cut -d. -f2 | base64 -d`) e confirmar que o campo `ref` bate com o projeto Supabase esperado (dev/teste vs. produção). Colar a chave errada dá acesso total ao banco errado — já aconteceu nesta sessão (duas vezes, a mesma chave de produção colada por engano no lugar da de teste) e foi pego só por causa dessa verificação.

### SMTP customizado (Gmail) — limitações reais
- O próprio Supabase avisa na tela de configuração de SMTP quando detecta um provedor "pessoal" (`smtp.gmail.com` sem ser via um serviço transacional): *"It looks like the SMTP provider you entered is designed for sending personal rather than transactional email messages. Email deliverability may be impacted."* — isso é real, não só um aviso genérico: contas Gmail pessoais têm limite de envio agressivo e o Google pode sinalizar/atrasar envios automatizados.
- Porta: Gmail aceita `465` (SSL direto) e `587` (STARTTLS) — mas se um já foi validado funcionando, não trocar sem motivo (neste projeto, `465` foi o que funcionou depois de um bug de porta digitada errada).
- **Rate Limits** (Authentication → Rate Limits): "Rate limit for sending emails" e "Rate limit for sign-ups and sign-ins" são contadores por hora **corrida**, não por total de usuários — um projeto com 200 usuários pode travar do mesmo jeito que um com 5 se muitos cadastros/e-mails saírem na mesma janela de tempo (comum durante testes manuais intensos). Se cadastro/e-mail começar a falhar sem motivo aparente, checar esses números antes de qualquer outra coisa.
- Pra produção de verdade (não só testes), considerar migrar de Gmail pra um provedor transacional dedicado (Resend, Postmark, SES) — todos têm free tier.

## Vercel

### Variáveis de ambiente: `NEXT_PUBLIC_*` é embutida no build, o resto é lida em runtime
Mudou uma env var que começa com `NEXT_PUBLIC_`? Precisa de **Redeploy**, não só salvar — ela é inlined no bundle no momento do `next build`, não lida do processo em tempo de execução. Variáveis sem esse prefixo (chaves secretas, tokens de servidor) são lidas em runtime normalmente, sem precisar de redeploy pra "pegar" um valor novo — mas redeploy não faz mal de qualquer forma.

### Sempre duas contas Supabase, nunca uma env var de teste em produção
Produção na Vercel aponta pro projeto Supabase de produção; `.env.local` local aponta pro de dev/teste. Nunca inverter.

### `VERCEL_ENV` como sinal de "isso é produção de verdade"
`process.env.VERCEL_ENV === "production"` só é verdadeiro num deploy real feito pela Vercel em produção — nunca em `next dev`/`next start` local, nem em preview deploys. É o jeito mais confiável de ligar uma regra "só vale em produção" sem precisar de config extra (ver `LIMITES_ATIVOS` na skill de desenvolvimento web).

### Problemas reais já encontrados
| Sintoma | Causa | Correção |
|---|---|---|
| Site inteiro redireciona pra `vercel.com/sso-api` | Deployment Protection (Vercel Authentication) ligado | Settings → Deployment Protection → desligar "Require Log In" |
| Toda rota dá 404 da própria Vercel (não do Next.js), mesmo com build "Ready" | Framework Preset preso em "Other" — acontece quando o primeiro commit importado não tinha `package.json` na raiz | Settings → Build and Deployment → trocar preset pra "Next.js" → Redeploy |
| Domínio de produção some (`No Production Domain`) | Domínio se desassociou do projeto | Settings → Domains → Add Existing → domínio padrão `<projeto>.vercel.app` → Connect to Production |

## Mercado Pago

### Pagamento único ≠ assinatura recorrente — APIs diferentes
- Assinatura recorrente: `PreApproval` — exige verificação de conta mais rigorosa (pode falhar silenciosamente em conta pessoal sem CNPJ/verificação completa).
- Pagamento único (Checkout Pro): `Preference` — funciona em conta pessoal sem verificação extra. Se o modelo de cobrança é "pague uma vez, acesso vitalício", é `Preference`, não `PreApproval`.

### `auto_return` exige `back_urls.success` público em `https://`
Enviar `auto_return: "approved"` com uma `back_url` em `http://localhost` faz a criação da preferência falhar com `auto_return invalid. back_url.success must be defined` — mesmo a URL estando definida (a validação é sobre ela ser pública/https, não sobre estar ausente). Solução: só enviar `auto_return` quando a URL de callback for `https://` de verdade; em dev local, omitir o campo (o checkout funciona igual, só não faz o redirect automático de volta).

### Webhook precisa estar fora de qualquer proteção de autenticação da própria aplicação
O webhook é uma chamada servidor-a-servidor — nunca vai ter cookie de sessão de usuário. Se a aplicação tem um proxy/middleware de autenticação que protege rotas por padrão, a rota do webhook (`/api/...`) precisa estar **explicitamente fora** desse proxy (matcher de exclusão), senão toda notificação de pagamento é redirecionada pra tela de login e nunca chega na lógica de negócio — bug real, silencioso (não dá erro visível, só nunca confirma pagamento nenhum), encontrado e corrigido nesta sessão.

### Sempre verificar o status direto na API, nunca confiar no corpo da notificação
O webhook recebe só um aviso ("algo mudou, ID X") — a notificação em si não é uma fonte confiável do status real (pode ser forjada, ou o painel de teste do Mercado Pago às vezes manda por GET em vez de POST). Sempre buscar o status atual direto na API do Mercado Pago (`payment.get({ id })`) antes de gravar qualquer coisa no banco.
