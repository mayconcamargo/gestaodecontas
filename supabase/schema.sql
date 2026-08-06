-- ---------- Tabelas ----------

-- Espelha os cadastros feitos em auth.users dentro do schema public, só para
-- ficar visível no Table Editor (auth.users é um schema interno do Supabase).
create table if not exists public.perfis (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  email      text not null,
  criado_em  timestamptz not null default now()
);

create table if not exists public.configuracoes (
  user_id           uuid primary key references auth.users(id) on delete cascade,
  pct_necessidades  numeric(5,2) not null default 50,
  pct_desejos       numeric(5,2) not null default 30,
  pct_prioridades   numeric(5,2) not null default 20
);

create table if not exists public.categorias (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  nome       text not null,
  bucket     text not null check (bucket in ('necessidade','desejo','prioridade')),
  cor        text not null default '#1F6FEB',
  padrao     boolean not null default false,   -- true = veio no seed da conta nova, não conta no limite do plano grátis
  criado_em  timestamptz not null default now(),
  unique (user_id, nome)
);

-- assinatura/plano de cada conta (grátis por padrão, pro = pagamento único e
-- vitalício confirmado no Mercado Pago). Só o gatilho (novo cadastro) e o
-- webhook de pagamento (via service role) escrevem aqui — o cliente só lê a
-- própria linha.
create table if not exists public.assinaturas (
  user_id        uuid primary key references auth.users(id) on delete cascade,
  plano          text not null default 'gratis' check (plano in ('gratis','pro')),
  status         text not null default 'ativa' check (status in ('ativa','pendente','cancelada','atrasada')),
  mp_payment_id  text,
  atualizado_em  timestamptz not null default now()
);

-- migração: a assinatura deixou de ser recorrente (PreApproval) e virou
-- pagamento único vitalício (Preference/Checkout Pro) — coluna nova,
-- não mexe na antiga mp_preapproval_id caso ainda exista.
alter table public.assinaturas add column if not exists mp_payment_id text;

create table if not exists public.receitas (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  descricao   text not null,
  valor       numeric(12,2) not null check (valor >= 0),
  competencia date not null,                   -- sempre o dia 1 do mês
  recorrente  boolean not null default true,   -- repete nos meses seguintes
  criado_em   timestamptz not null default now()
);

create table if not exists public.despesas_fixas (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users(id) on delete cascade,
  descricao      text not null,
  valor          numeric(12,2) not null check (valor >= 0),
  dia_vencimento int not null check (dia_vencimento between 1 and 31),
  categoria_id   uuid not null references public.categorias(id) on delete restrict,
  ativo          boolean not null default true,
  criado_em      timestamptz not null default now()
);

create table if not exists public.lancamentos (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  data            date not null,
  descricao       text not null,
  valor           numeric(12,2) not null check (valor > 0),
  categoria_id    uuid not null references public.categorias(id) on delete restrict,
  tipo            text not null default 'variavel' check (tipo in ('fixa','variavel')),
  pago            boolean not null default true,
  despesa_fixa_id uuid references public.despesas_fixas(id) on delete set null,
  observacao      text,
  fitid           text, -- ID único da transação vindo do extrato importado (OFX); nulo pra lançamentos digitados à mão
  criado_em       timestamptz not null default now()
);

-- migração: importação de extrato (OFX/CSV) — coluna fitid pra não importar a
-- mesma transação duas vezes se o usuário subir períodos sobrepostos.
alter table public.lancamentos add column if not exists fitid text;

create index if not exists lancamentos_user_data_idx on public.lancamentos (user_id, data);

-- só bloqueia duplicata quando fitid existe (lançamentos manuais têm fitid
-- nulo e null nunca conflita consigo mesmo num índice único do Postgres)
create unique index if not exists lancamentos_user_fitid_idx
  on public.lancamentos (user_id, fitid) where fitid is not null;

-- impede gerar a mesma conta fixa duas vezes no mesmo mês
create unique index if not exists lancamentos_fixa_mes_idx
  on public.lancamentos (despesa_fixa_id, (extract(year from data)), (extract(month from data)))
  where despesa_fixa_id is not null;

-- ---------- Cada usuário só enxerga o que é dele ----------

alter table public.configuracoes  enable row level security;
alter table public.categorias     enable row level security;
alter table public.receitas       enable row level security;
alter table public.despesas_fixas enable row level security;
alter table public.lancamentos    enable row level security;
alter table public.assinaturas    enable row level security;

do $$
declare t text;
begin
  foreach t in array array['configuracoes','categorias','receitas','despesas_fixas','lancamentos'] loop
    execute format('drop policy if exists "dono" on public.%I', t);
    execute format(
      'create policy "dono" on public.%I for all to authenticated
         using (auth.uid() = user_id) with check (auth.uid() = user_id)', t);
  end loop;
end $$;

-- perfis é a exceção: qualquer pessoa logada pode ver a lista inteira de
-- cadastros (é justamente pra isso que a tabela existe), mas ninguém edita
-- direto por aqui — só o gatilho (security definer) escreve nela.
alter table public.perfis enable row level security;

drop policy if exists "leitura_geral" on public.perfis;
create policy "leitura_geral" on public.perfis
  for select to authenticated using (true);

-- assinaturas: cada um só lê a própria linha; ninguém insere/edita pelo
-- cliente (só o gatilho e o webhook de pagamento, ambos security definer /
-- service role, que ignoram RLS).
drop policy if exists "leitura_propria" on public.assinaturas;
create policy "leitura_propria" on public.assinaturas
  for select to authenticated using (auth.uid() = user_id);

-- ---------- Conta nova já nasce com config e categorias ----------

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.perfis (user_id, email) values (new.id, new.email) on conflict do nothing;

  insert into public.configuracoes (user_id) values (new.id) on conflict do nothing;

  insert into public.assinaturas (user_id) values (new.id) on conflict do nothing;

  insert into public.categorias (user_id, nome, bucket, cor, padrao) values
    (new.id, 'Moradia',               'necessidade', '#1F6FEB', true),
    (new.id, 'Alimentação',           'necessidade', '#2C7FF0', true),
    (new.id, 'Transporte',            'necessidade', '#4B93F2', true),
    (new.id, 'Contas de casa',        'necessidade', '#6BA6F4', true),
    (new.id, 'Saúde',                 'necessidade', '#8AB9F6', true),
    (new.id, 'Educação',              'necessidade', '#A9CCF8', true),
    (new.id, 'Restaurantes',          'desejo',      '#F08A24', true),
    (new.id, 'Delivery',              'desejo',      '#F39A42', true),
    (new.id, 'Streaming',             'desejo',      '#F6AA60', true),
    (new.id, 'Compras e roupas',      'desejo',      '#F8BA7E', true),
    (new.id, 'Viagens',               'desejo',      '#FAC99C', true),
    (new.id, 'Academia e lazer',      'desejo',      '#FCD9BA', true),
    (new.id, 'Pagar dívidas',         'prioridade',  '#2F9E5E', true),
    (new.id, 'Reserva de emergência', 'prioridade',  '#4CB077', true),
    (new.id, 'Investimentos',         'prioridade',  '#6AC290', true)
  on conflict (user_id, nome) do nothing;

  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- backfill: contas criadas antes de "perfis" existir também aparecem na tabela
insert into public.perfis (user_id, email, criado_em)
  select id, email, created_at from auth.users
  on conflict (user_id) do nothing;

-- backfill: toda conta existente ganha uma linha de assinatura (grátis por padrão)
insert into public.assinaturas (user_id)
  select id from auth.users
  on conflict (user_id) do nothing;

-- backfill: categorias criadas antes do plano grátis existir não entram no
-- limite retroativamente (ficam marcadas como "padrão")
update public.categorias set padrao = true where padrao is not true;

-- backfill: contas criadas antes do gatilho semear as 15 categorias padrão
-- (ex.: contas de antes desse recurso existir) ganham as que ainda faltam —
-- sem duplicar as que a pessoa já tinha com o mesmo nome.
insert into public.categorias (user_id, nome, bucket, cor, padrao)
select u.id, v.nome, v.bucket, v.cor, true
from auth.users u
cross join (values
  ('Moradia',               'necessidade', '#1F6FEB'),
  ('Alimentação',           'necessidade', '#2C7FF0'),
  ('Transporte',            'necessidade', '#4B93F2'),
  ('Contas de casa',        'necessidade', '#6BA6F4'),
  ('Saúde',                 'necessidade', '#8AB9F6'),
  ('Educação',              'necessidade', '#A9CCF8'),
  ('Restaurantes',          'desejo',      '#F08A24'),
  ('Delivery',              'desejo',      '#F39A42'),
  ('Streaming',             'desejo',      '#F6AA60'),
  ('Compras e roupas',      'desejo',      '#F8BA7E'),
  ('Viagens',               'desejo',      '#FAC99C'),
  ('Academia e lazer',      'desejo',      '#FCD9BA'),
  ('Pagar dívidas',         'prioridade',  '#2F9E5E'),
  ('Reserva de emergência', 'prioridade',  '#4CB077'),
  ('Investimentos',         'prioridade',  '#6AC290')
) as v(nome, bucket, cor)
on conflict (user_id, nome) do nothing;
