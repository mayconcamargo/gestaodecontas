-- ---------- Tabelas ----------

-- Espelha os cadastros feitos em auth.users dentro do schema public, só para
-- ficar visível no Table Editor (auth.users é um schema interno do Supabase).
create table if not exists public.perfis (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  email      text not null,
  criado_em  timestamptz not null default now()
);

-- status geral de acesso à conta. Só o servidor escreve aqui (gatilho,
-- webhook de pagamento com service role, e a própria conta só pode se
-- auto-desativar quando o trial vence — nunca se reativar sozinha, ver
-- policy "auto_desativar" mais abaixo). Reflete se a conta tem trial ou
-- assinatura em dia: sem contrato válido = inativo = todos os módulos
-- bloqueados, só a tela de contratar plano funciona.
alter table public.perfis add column if not exists status text not null default 'ativo';
alter table public.perfis drop constraint if exists perfis_status_check;
alter table public.perfis add constraint perfis_status_check check (status in ('ativo', 'inativo'));

create table if not exists public.configuracoes (
  user_id           uuid primary key references auth.users(id) on delete cascade,
  pct_necessidades  numeric(5,2) not null default 50,
  pct_desejos       numeric(5,2) not null default 30,
  pct_prioridades   numeric(5,2) not null default 20
);

-- migração: qual modelo de orçamento a conta usa, e quais itens do menu
-- lateral o usuário escolheu esconder (customização da navegação).
alter table public.configuracoes add column if not exists modelo_orcamento text not null default '50-30-20';
alter table public.configuracoes drop constraint if exists configuracoes_modelo_orcamento_check;
alter table public.configuracoes add constraint configuracoes_modelo_orcamento_check
  check (modelo_orcamento in ('50-30-20', 'base-zero'));
alter table public.configuracoes add column if not exists menu_itens_ocultos text[] not null default '{}';

-- último momento em que o usuário confirmou a leitura do diálogo de
-- novidades (ver src/lib/atualizacoes.ts) — null = nunca confirmou, então
-- toda a lista aparece como não vista.
alter table public.configuracoes add column if not exists atualizacoes_vistas_em timestamptz;

-- pra quem não tem renda mensal fixa: quando true, a renda usada em todo o
-- método (Trilho, metas, Diagnóstico) passa a ser o saldo atual do
-- Patrimônio (soma de subcontas_externas), recalculado sempre, em vez da
-- soma das entradas cadastradas em Renda.
alter table public.configuracoes add column if not exists usar_patrimonio_como_renda boolean not null default false;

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

-- assinatura/plano de cada conta: nasce em trial de 30 dias, depois precisa
-- de assinatura mensal ou anual recorrente (Mercado Pago PreApproval) pra
-- continuar com acesso. Só o gatilho (novo cadastro) e o webhook de
-- pagamento (via service role) escrevem aqui — o cliente só lê a própria
-- linha.
create table if not exists public.assinaturas (
  user_id             uuid primary key references auth.users(id) on delete cascade,
  plano               text not null default 'trial' check (plano in ('trial','mensal','anual')),
  status              text not null default 'ativa' check (status in ('ativa','pendente','cancelada','atrasada')),
  trial_termina_em    timestamptz,
  proximo_vencimento  timestamptz,
  mp_payment_id       text,
  mp_preapproval_id   text,
  atualizado_em       timestamptz not null default now()
);

-- migração: modelo anterior era "grátis" vitalício vs "pro" pago uma vez
-- (Preference/Checkout Pro). Virou trial de 30 dias + assinatura recorrente
-- mensal/anual (PreApproval) — troca as colunas e a constraint de `plano`.
alter table public.assinaturas add column if not exists mp_payment_id text;
alter table public.assinaturas add column if not exists mp_preapproval_id text;
alter table public.assinaturas add column if not exists trial_termina_em timestamptz;
alter table public.assinaturas add column if not exists proximo_vencimento timestamptz;
alter table public.assinaturas drop constraint if exists assinaturas_plano_check;
update public.assinaturas set plano = 'trial' where plano = 'gratis';
update public.assinaturas set plano = 'anual' where plano = 'pro';
alter table public.assinaturas alter column plano set default 'trial';
alter table public.assinaturas add constraint assinaturas_plano_check check (plano in ('trial','mensal','anual'));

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

-- alocação de renda por categoria pro modelo "Orçamento Base Zero" — cada
-- categoria recebe um valor planejado; a soma deve fechar com a renda do mês
-- (essa é a regra do método: saldo final planejado é sempre zero).
create table if not exists public.metas_categoria (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  categoria_id    uuid not null references public.categorias(id) on delete cascade,
  valor_planejado numeric(12,2) not null default 0 check (valor_planejado >= 0),
  criado_em       timestamptz not null default now(),
  unique (user_id, categoria_id)
);

-- Simulador de empréstimo — dinheiro que o usuário emprestou pra alguém e
-- está acompanhando o recebimento de volta (perspectiva de quem empresta,
-- não de quem toma o empréstimo). Tabela Price (parcela fixa, juros
-- compostos): dado valor + prazo + (taxa OU parcela), calcula o resto.
create table if not exists public.emprestimos (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users(id) on delete cascade,
  nome             text not null,
  tipo             text not null default 'emprestei' check (tipo in ('emprestei','peguei_emprestado')),
  valor            numeric(12,2) not null check (valor > 0),
  data_inicio      date not null,
  prazo_meses      int not null check (prazo_meses > 0),
  taxa_mensal      numeric(7,4) not null check (taxa_mensal >= 0), -- % ao mês, sempre resolvida (mesmo no modo "definir parcela")
  valor_prestacao  numeric(12,2) not null check (valor_prestacao > 0),
  ativo            boolean not null default true,
  criado_em        timestamptz not null default now()
);

-- migração: dá pra registrar tanto o que EU emprestei pra alguém quanto o
-- que EU peguei emprestado (de alguém ou de uma instituição).
alter table public.emprestimos add column if not exists tipo text not null default 'emprestei';
alter table public.emprestimos drop constraint if exists emprestimos_tipo_check;
alter table public.emprestimos add constraint emprestimos_tipo_check check (tipo in ('emprestei','peguei_emprestado'));

-- uma linha por parcela — gerada de uma vez ao criar o empréstimo (tabela de
-- amortização não muda depois, só o campo "pago" de cada parcela).
create table if not exists public.parcelas_emprestimo (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  emprestimo_id   uuid not null references public.emprestimos(id) on delete cascade,
  numero          int not null check (numero > 0),
  data_vencimento date not null,
  valor_parcela   numeric(12,2) not null,
  valor_juros     numeric(12,2) not null,
  valor_principal numeric(12,2) not null,
  saldo_devedor   numeric(12,2) not null,
  pago            boolean not null default false,
  data_pagamento  date,
  criado_em       timestamptz not null default now(),
  unique (emprestimo_id, numero)
);

create index if not exists parcelas_emprestimo_user_idx on public.parcelas_emprestimo (user_id, data_vencimento);

-- Notas fiscais importadas (upload de PDF de NFC-e/NF-e) — extração de
-- produtos e preços é "melhor esforço" via texto do PDF, sempre revisada
-- pelo usuário antes de salvar (mesmo padrão da importação de extrato).
create table if not exists public.notas_fiscais (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  nome_arquivo    text not null,
  estabelecimento text,
  data_compra     date,
  valor_total     numeric(12,2),
  criado_em       timestamptz not null default now()
);

create table if not exists public.produtos_nota (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users(id) on delete cascade,
  nota_fiscal_id uuid not null references public.notas_fiscais(id) on delete cascade,
  nome_produto   text not null,
  quantidade     numeric(12,3) not null default 1 check (quantidade > 0),
  valor_unitario numeric(12,2) not null check (valor_unitario >= 0),
  valor_total    numeric(12,2) not null check (valor_total >= 0),
  criado_em      timestamptz not null default now()
);

create index if not exists produtos_nota_user_nome_idx on public.produtos_nota (user_id, nome_produto);

-- migração: link opcional de um lançamento pra nota fiscal que o gerou (à
-- vista = 1 lançamento; parcelado = N lançamentos, um por mês) — nulo pra
-- todo lançamento que não veio de importação de nota.
alter table public.lancamentos add column if not exists nota_fiscal_id uuid references public.notas_fiscais(id) on delete set null;

-- Patrimônio — visão de saldo total, fora do fluxo mensal (renda/gastos do
-- método). "Conta" é a instituição (Nubank, Mercado Pago...); cada uma tem
-- N "subcontas" (conta corrente, investimento, cofrinho...) com saldo
-- próprio. 100% manual por enquanto: o usuário atualiza o saldo à mão,
-- nada aqui é debitado automaticamente por lançamento nenhum (ver
-- docs/gerenciamento-carteira.md — conexão automática via Open Finance é
-- cara demais pro estágio atual do projeto, ficou só documentado).
create table if not exists public.contas_externas (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  nome       text not null,
  cor        text not null default '#1F6FEB',
  criado_em  timestamptz not null default now(),
  unique (user_id, nome)
);

create table if not exists public.subcontas_externas (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users(id) on delete cascade,
  conta_id       uuid not null references public.contas_externas(id) on delete cascade,
  nome           text not null,
  tipo           text not null default 'conta_corrente'
                 check (tipo in ('conta_corrente','poupanca','investimento','cofrinho','outro')),
  saldo          numeric(12,2) not null default 0,
  atualizado_em  timestamptz not null default now(),
  criado_em      timestamptz not null default now(),
  unique (conta_id, nome)
);

create index if not exists subcontas_externas_conta_idx on public.subcontas_externas (conta_id);

-- migração: tipo "poupança" adicionado depois do lançamento inicial da tabela.
alter table public.subcontas_externas drop constraint if exists subcontas_externas_tipo_check;
alter table public.subcontas_externas add constraint subcontas_externas_tipo_check
  check (tipo in ('conta_corrente','poupanca','investimento','cofrinho','outro'));

-- migração: de qual subconta o dinheiro sai quando o lançamento é marcado
-- como pago (opcional — sem isso, o lançamento continua 100% sem efeito no
-- saldo, igual antes). Em despesas_fixas é só o padrão copiado pra cada
-- lançamento gerado no mês (ver gerarFixasDoMes); a dedução em si sempre
-- acontece no lançamento, nunca na conta fixa em si.
alter table public.lancamentos add column if not exists subconta_saida_id uuid references public.subcontas_externas(id) on delete set null;
alter table public.despesas_fixas add column if not exists subconta_saida_id uuid references public.subcontas_externas(id) on delete set null;

-- migração: contas fixas parceladas (ex.: financiamento em 10x). Quando
-- parcelas_total é null, é a recorrência normal de sempre (sem mudança).
-- Quando preenchido, parcelas_inicial é o número da parcela que corresponde
-- a parcelas_mes_inicio — normalmente 1, mas pode ser maior se o usuário já
-- vem pagando há alguns meses e está só catalogando agora.
alter table public.despesas_fixas add column if not exists parcelas_total int check (parcelas_total is null or parcelas_total >= 1);
alter table public.despesas_fixas add column if not exists parcelas_inicial int not null default 1 check (parcelas_inicial >= 1);
alter table public.despesas_fixas add column if not exists parcelas_mes_inicio date;

-- migração: identidade da parcela congelada em cada lançamento gerado (ver
-- gerarFixasDoMes) — igual descricao/valor já são copiados hoje, não é
-- recalculado depois, então editar parcelas_total numa fixa não reescreve
-- lançamentos já gerados.
alter table public.lancamentos add column if not exists parcela_numero int;
alter table public.lancamentos add column if not exists parcela_total int;

-- migração: limite de ocorrências pra recorrência normal (ex.: aluguel com
-- contrato de 12 meses, que precisa ser renovado depois). Diferente de
-- parcelas_total: aqui não há cronograma fixo por mês, só um teto de
-- quantas vezes "Gerar contas do mês" pode gerar essa fixa antes de parar
-- (contagem feita pelos lançamentos já existentes, não por competência).
-- Mutuamente exclusivo com parcelas_total (a UI nunca permite os dois juntos).
alter table public.despesas_fixas add column if not exists limite_ocorrencias int check (limite_ocorrencias is null or limite_ocorrencias >= 1);

-- migração: renomeia o nome antigo (subconta_externa_id) pra quem já rodou
-- a versão anterior desse arquivo — sem isso, os dois blocos acima criariam
-- uma coluna nova do lado da antiga em vez de reaproveitar.
do $$
begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'lancamentos' and column_name = 'subconta_externa_id') then
    update public.lancamentos set subconta_saida_id = subconta_externa_id where subconta_saida_id is null;
    alter table public.lancamentos drop column subconta_externa_id;
  end if;
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'despesas_fixas' and column_name = 'subconta_externa_id') then
    update public.despesas_fixas set subconta_saida_id = subconta_externa_id where subconta_saida_id is null;
    alter table public.despesas_fixas drop column subconta_externa_id;
  end if;
end $$;

-- migração: pra transferência/investimento — além de sair de uma subconta
-- (subconta_saida_id), o lançamento pode também creditar outra
-- (subconta_entrada_id), ex.: "saiu da conta corrente, entrou no CDB". Só em
-- lancamentos (despesas fixas continuam sendo sempre saída pura).
alter table public.lancamentos add column if not exists subconta_entrada_id uuid references public.subcontas_externas(id) on delete set null;

-- migração: "conta de renda" — a subconta marcada como onde o dinheiro
-- normalmente entra/sai (ex.: a conta corrente principal). O diálogo de
-- pagamento usa isso pra não perguntar de novo toda hora: crédito sempre
-- entra aqui, débito sempre sai daqui (só pergunta a segunda ponta quando
-- for uma transferência). Só uma por conta, por isso é uma referência aqui
-- em configuracoes em vez de uma flag em cada subconta.
alter table public.configuracoes add column if not exists subconta_renda_id uuid references public.subcontas_externas(id) on delete set null;

-- Ajuste atômico de saldo (evita ler-e-escrever em JS, que teria corrida se
-- duas chamadas acontecessem ao mesmo tempo). Sem "security definer" de
-- propósito — roda com o papel de quem chamou, então a RLS de
-- subcontas_externas (cada um só mexe no que é seu) continua valendo aqui.
create or replace function public.ajustar_saldo_subconta(p_subconta_id uuid, p_delta numeric)
returns void language sql as $$
  update public.subcontas_externas
  set saldo = saldo + p_delta, atualizado_em = now()
  where id = p_subconta_id;
$$;

grant execute on function public.ajustar_saldo_subconta(uuid, numeric) to authenticated;

-- Feedback de satisfação por tela (escala de 1 a 5 carinhas, péssimo a
-- ótimo), disparado pelo usuário no Manual ou no diálogo de ajuda ("?") de
-- cada tela — pra medir percepção de uso. Uma linha por (usuário, tela):
-- marcar de novo troca o voto, não empilha.
create table if not exists public.feedback_telas (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users(id) on delete cascade,
  tela           text not null,
  nota           smallint not null check (nota between 1 and 5),
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now(),
  unique (user_id, tela)
);

-- migração: a primeira versão dessa tabela era só 👍/👎 (coluna `gostou`
-- boolean). Vira escala de 1-5: quem já tinha votado positivo/negativo
-- entra como 5/1 (extremos), o usuário pode refinar depois votando de novo.
do $$
begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'feedback_telas' and column_name = 'gostou') then
    alter table public.feedback_telas add column if not exists nota smallint;
    update public.feedback_telas set nota = case when gostou then 5 else 1 end where nota is null;
    alter table public.feedback_telas alter column nota set not null;
    alter table public.feedback_telas drop constraint if exists feedback_telas_nota_check;
    alter table public.feedback_telas add constraint feedback_telas_nota_check check (nota between 1 and 5);
    alter table public.feedback_telas drop column gostou;
  end if;
end $$;

-- ---------- Cada usuário só enxerga o que é dele ----------

alter table public.configuracoes  enable row level security;
alter table public.categorias     enable row level security;
alter table public.receitas       enable row level security;
alter table public.despesas_fixas enable row level security;
alter table public.lancamentos    enable row level security;
alter table public.assinaturas    enable row level security;
alter table public.metas_categoria enable row level security;
alter table public.emprestimos enable row level security;
alter table public.parcelas_emprestimo enable row level security;
alter table public.notas_fiscais enable row level security;
alter table public.produtos_nota enable row level security;
alter table public.contas_externas enable row level security;
alter table public.subcontas_externas enable row level security;
alter table public.feedback_telas enable row level security;

do $$
declare t text;
begin
  foreach t in array array['configuracoes','categorias','receitas','despesas_fixas','lancamentos','metas_categoria','emprestimos','parcelas_emprestimo','notas_fiscais','produtos_nota','contas_externas','subcontas_externas','feedback_telas'] loop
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

-- a própria conta pode se auto-desativar quando o trial vence (checagem
-- feita a cada carregamento do app, ver src/lib/planos.ts), mas o `check`
-- só permite gravar 'inativo' — nunca 'ativo'. Reativar (trial renovado ou
-- pagamento confirmado) só acontece via webhook, com service role.
drop policy if exists "auto_desativar" on public.perfis;
create policy "auto_desativar" on public.perfis
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id and status = 'inativo');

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

  insert into public.assinaturas (user_id, plano, status, trial_termina_em)
    values (new.id, 'trial', 'ativa', now() + interval '30 days')
    on conflict do nothing;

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

-- backfill: toda conta existente ganha uma linha de assinatura. NÃO seta
-- trial_termina_em aqui de propósito — este arquivo é reexecutado a cada
-- nova migração, e uma data fixa "a partir de agora" resetaria o trial de
-- todo mundo pra sempre. Ver migração única em separado (rollout do novo
-- modelo de cobrança) pra dar os 30 dias iniciais a quem já tem conta.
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
