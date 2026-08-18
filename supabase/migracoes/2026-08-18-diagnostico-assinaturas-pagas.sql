-- Só leitura — roda no SQL Editor de produção pra ver o cenário real de
-- pagamentos antes de decidir o que fazer com quem já assina.

-- Quantas contas em cada situação de plano/status:
select plano, status, count(*) as quantidade
from public.assinaturas
group by plano, status
order by plano, status;

-- Detalhe de quem tem assinatura paga de verdade autorizada no Mercado Pago
-- (mp_preapproval_id preenchido = já passou pelo checkout ao menos uma vez):
select a.user_id, p.email, a.plano, a.status, a.proximo_vencimento, a.mp_preapproval_id, a.atualizado_em
from public.assinaturas a
join public.perfis p on p.user_id = a.user_id
where a.mp_preapproval_id is not null
order by a.atualizado_em desc;
