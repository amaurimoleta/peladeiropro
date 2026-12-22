-- Teste rápido de uso num banco restaurado a partir de supabase/schema.sql.
begin;
insert into auth.users (id, email, raw_user_meta_data) values ('00000000-0000-0000-0000-000000000001', 'admin@example.invalid', '{"full_name":"Admin Teste"}');
insert into auth.users (id, email, raw_user_meta_data) values ('00000000-0000-0000-0000-000000000002', 'outro@example.invalid', '{"full_name":"Outro"}');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
grant select, insert, update, delete on all tables in schema public to authenticated;
set local role authenticated;
insert into public.groups (id, name, created_by, monthly_fee_amount) values ('10000000-0000-0000-0000-000000000001', 'Grupo Teste', auth.uid(), 80);
insert into public.group_members (id, group_id, profile_id, name, role) values ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', auth.uid(), 'Admin Teste', 'admin');
insert into public.monthly_fees (group_id, member_id, reference_month, amount, due_date) values ('10000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', '2020-01', 80, '2020-01-10');
reset role;
select 'perfil criado: ' || (select full_name from public.profiles where id = '00000000-0000-0000-0000-000000000001');
select 'slug gerado: ' || ((select public_slug from public.groups) is not null);
select 'atrasadas marcadas: ' || public.mark_overdue_fees();
-- Assinatura: grupo novo começa em teste; vencida bloqueia gravação.
select 'teste gratis criado: ' || ((select status from public.subscriptions where group_id = '10000000-0000-0000-0000-000000000001') = 'trial');
update public.subscriptions set trial_ends_at = now() - interval '1 day' where group_id = '10000000-0000-0000-0000-000000000001';
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
set local role authenticated;
do $$ begin
  begin
    insert into public.expenses (group_id, category, amount, expense_date) values ('10000000-0000-0000-0000-000000000001', 'outros', 10, current_date);
    raise notice 'BLOQUEIO FALHOU';
  exception when sqlstate 'P0001' then raise notice 'bloqueio ok';
  end;
end $$;
select 'vencida pode ler: ' || ((select count(*) from public.monthly_fees) = 1);
reset role;
select 'bloqueio vencida: ' || (not public.subscription_ok('10000000-0000-0000-0000-000000000001'));
-- Cobrança automática (Stripe): segredo errado recusa; certo libera e registra a fatura uma vez só.
insert into public.billing_secrets (name, hash) values ('stripe_sync', encode(extensions.digest('segredo-teste', 'sha256'), 'hex'));
set local role anon;
do $$ begin
  begin
    perform public.billing_apply_stripe('errado', '10000000-0000-0000-0000-000000000001', 'mensal', 'active', now() + interval '1 month', 'cus_x', 'sub_x');
    raise notice 'SEGREDO FALHOU';
  exception when sqlstate '42501' then raise notice 'segredo recusado ok';
  end;
end $$;
select 'stripe ativa: ' || public.billing_apply_stripe('segredo-teste', '10000000-0000-0000-0000-000000000001', 'mensal', 'active', now() + interval '1 month', 'cus_x', 'sub_x', false, 'in_1', 19.90, now(), 'pix');
select public.billing_apply_stripe('segredo-teste', '10000000-0000-0000-0000-000000000001', 'mensal', 'active', now() + interval '1 month', 'cus_x', 'sub_x', false, 'in_1', 19.90, now(), 'pix');
reset role;
select 'fatura uma vez: ' || ((select count(*) from public.subscription_payments where external_id = 'in_1') = 1);
select 'grava de novo: ' || public.subscription_ok('10000000-0000-0000-0000-000000000001');
select 'falha mantem periodo: ' || public.billing_apply_stripe('segredo-teste', '10000000-0000-0000-0000-000000000001', 'mensal', 'past_due', now() + interval '2 month', 'cus_x', 'sub_x')
  || ' ' || ((select current_period_end from public.subscriptions where group_id = '10000000-0000-0000-0000-000000000001') < now() + interval '40 day');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
set local role authenticated;
select 'outro usuario ve grupos: ' || (select count(*) from public.groups);
reset role;
rollback;
