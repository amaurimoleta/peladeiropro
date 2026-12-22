-- Revisão de segurança (dezembro/2026)

-- 1) "Meu perfil": o app salva o apelido, mas a coluna não estava liberada para edição.
grant update (nickname) on public.profiles to authenticated;

-- 2) Entrar em grupo só com o link do convite (função accept_invite, que confere o código).
--    A regra antiga deixava qualquer conta se inserir num grupo que tivesse um convite ativo,
--    sem ter o link, só sabendo o código do grupo.
drop policy if exists group_members_self_join on public.group_members;

-- 3) Regra repetida (a profiles_select já cobre "ver o próprio perfil").
drop policy if exists "Users can view own profile" on public.profiles;

-- 4) Mesmas regras, calculando o usuário uma vez por consulta (mais rápido).
drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile" on public.profiles for update using ((select auth.uid()) = id);
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select using (id = (select auth.uid()) or public.is_master_user());

drop policy if exists groups_insert on public.groups;
create policy groups_insert on public.groups for insert with check ((select auth.uid()) = created_by);
drop policy if exists groups_select on public.groups;
create policy groups_select on public.groups for select using (created_by = (select auth.uid()) or public.is_group_member(id) or public.is_master_user());
drop policy if exists groups_update on public.groups;
create policy groups_update on public.groups for update using (created_by = (select auth.uid()) or public.is_group_admin(id) or public.is_master_user());
drop policy if exists groups_delete on public.groups;
create policy groups_delete on public.groups for delete using (created_by = (select auth.uid()) or public.is_master_user());

drop policy if exists push_subs_select on public.push_subscriptions;
create policy push_subs_select on public.push_subscriptions for select using (profile_id = (select auth.uid()) or public.is_master_user());
drop policy if exists push_subs_insert on public.push_subscriptions;
create policy push_subs_insert on public.push_subscriptions for insert with check (profile_id = (select auth.uid()));
drop policy if exists push_subs_delete on public.push_subscriptions;
create policy push_subs_delete on public.push_subscriptions for delete using (profile_id = (select auth.uid()));

-- 5) Índices nas ligações usadas pelo app.
create index if not exists idx_group_members_profile_id on public.group_members (profile_id);
create index if not exists idx_group_invites_group_id on public.group_invites (group_id);
create index if not exists idx_player_links_group_id on public.player_links (group_id);
create index if not exists idx_recurring_expenses_group_id on public.recurring_expenses (group_id);
create index if not exists idx_recurring_expenses_custom_category_id on public.recurring_expenses (custom_category_id);
create index if not exists idx_expenses_custom_category_id on public.expenses (custom_category_id);
create index if not exists idx_expenses_paid_by_member_id on public.expenses (paid_by_member_id);
create index if not exists idx_groups_created_by on public.groups (created_by);

-- 6) Ninguém de fora apaga tabelas inteiras (TRUNCATE ignora as regras de linha).
do $$
declare t record;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('revoke truncate on public.%I from anon, authenticated', t.tablename);
  end loop;
end $$;

-- 7) Bucket do presente (fora do PeladeiroPro): visitante não envia nem troca arquivos.
drop policy if exists "anon upload presente-gi" on storage.objects;
drop policy if exists "anon update presente-gi" on storage.objects;
