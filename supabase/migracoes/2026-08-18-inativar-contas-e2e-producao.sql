-- Rodar uma vez só, manualmente, no SQL Editor do projeto de PRODUÇÃO.
-- Objetivo: inativar em `perfis` e `assinaturas` as contas criadas pelas
-- automações de teste e2e (que vazaram pra produção em algum momento —
-- e-mails no padrão "e2e.<algo>.<timestamp>.<random>@example.com", gerado
-- por emailTeste() em src/e2e/fixtures/fixtures.ts).
--
-- Não é uma migração de schema (não mexe em estrutura de tabela), por isso
-- fica fora de supabase/schema.sql — ver docs/deploy-producao.md, item 4.

-- ---------- 1. SELECT de conferência — rodar e revisar ANTES do UPDATE ----------

select
  p.user_id,
  p.email,
  p.criado_em,
  p.status        as perfil_status,
  a.plano         as assinatura_plano,
  a.status        as assinatura_status
from public.perfis p
left join public.assinaturas a on a.user_id = p.user_id
where p.email ilike 'e2e.%'
order by p.criado_em desc;

-- Quantas linhas o filtro pega (confira se bate com o esperado antes de seguir):
select count(*) as total_contas_e2e from public.perfis where email ilike 'e2e.%';

-- ---------- 2. UPDATE — só rodar depois de revisar o SELECT acima ----------

update public.perfis
set status = 'inativo'
where email ilike 'e2e.%'
  and status <> 'inativo';

update public.assinaturas
set status = 'cancelada', atualizado_em = now()
where user_id in (select user_id from public.perfis where email ilike 'e2e.%')
  and status <> 'cancelada';

-- ---------- 3. Conferência final — os dois totais devem bater com o count do passo 1 ----------

select count(*) as perfis_inativados
from public.perfis where email ilike 'e2e.%' and status = 'inativo';

select count(*) as assinaturas_canceladas
from public.assinaturas
where user_id in (select user_id from public.perfis where email ilike 'e2e.%')
  and status = 'cancelada';




-- select contas ativas --

select
  *
from public.perfis p
left join public.assinaturas a on a.user_id = p.user_id
where p.status = 'ativo'
