-- Migração de produção — 2026-08-17
-- Cobre tudo que mudou em supabase/schema.sql nesta leva de funcionalidades:
-- Patrimônio (contas/subcontas), integração Renda<->Patrimônio, diálogo de
-- pagamento por débito/crédito (conta de renda) e feedback por tela.
--
-- Idempotente igual o schema.sql inteiro (create table/add column sempre com
-- "if not exists", constraints com "drop ... if exists" antes do "add"),
-- então é seguro colar tudo de uma vez no SQL Editor de produção mesmo com
-- dados reais já existentes. Extraído 1:1 do diff de supabase/schema.sql
-- desta sessão, na ordem certa de dependência (tabela antes de coluna que
-- referencia ela, etc.).
--
-- Depois de rodar: Settings → Data API → desligar/ligar "Automatically
-- expose new tables" → Save (recarrega o schema cache do PostgREST — sem
-- isso a API pode voltar PGRST204/PGRST205 mesmo com a coluna já existindo).

-- ---------- 1. Renda <-> Patrimônio ----------

-- pra quem não tem renda mensal fixa: quando true, a renda usada em todo o
-- método (Trilho, metas, Diagnóstico) passa a ser o saldo atual do
-- Patrimônio (soma de subcontas_externas), recalculado sempre, em vez da
-- soma das entradas cadastradas em Renda.
alter table public.configuracoes add column if not exists usar_patrimonio_como_renda boolean not null default false;

-- ---------- 2. Patrimônio — contas e subcontas ----------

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

-- ---------- 3. Diálogo de pagamento (débito/crédito) ----------

-- migração: de qual subconta o dinheiro sai quando o lançamento é marcado
-- como pago (opcional — sem isso, o lançamento continua 100% sem efeito no
-- saldo, igual antes). Em despesas_fixas é só o padrão copiado pra cada
-- lançamento gerado no mês (ver gerarFixasDoMes); a dedução em si sempre
-- acontece no lançamento, nunca na conta fixa em si.
alter table public.lancamentos add column if not exists subconta_saida_id uuid references public.subcontas_externas(id) on delete set null;
alter table public.despesas_fixas add column if not exists subconta_saida_id uuid references public.subcontas_externas(id) on delete set null;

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

-- ---------- 4. Feedback por tela ----------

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

-- ---------- 5. Segurança (RLS) das tabelas novas ----------

alter table public.contas_externas enable row level security;
alter table public.subcontas_externas enable row level security;
alter table public.feedback_telas enable row level security;

-- Recria a policy "dono" (cada usuário só enxerga/mexe no que é dele) pra
-- todas as tabelas do app, agora incluindo as 3 novas. Idempotente: sempre
-- dropa e recria, então roda de novo sem erro mesmo pras tabelas antigas.
do $$
declare t text;
begin
  foreach t in array array['configuracoes','categorias','receitas','despesas_fixas','lancamentos','metas_categoria','emprestimos','parcelas_emprestimo','notas_fiscais','produtos_nota','contas_externas','subcontas_externas','feedback_telas'] loop
    execute format('drop policy if exists "dono" on public.%I', t);
    execute format(
      'create policy "dono" on public.%I for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id)',
      t
    );
  end loop;
end $$;
