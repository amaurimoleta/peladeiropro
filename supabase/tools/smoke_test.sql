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
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
set local role authenticated;
select 'outro usuario ve grupos: ' || (select count(*) from public.groups);
reset role;
rollback;
