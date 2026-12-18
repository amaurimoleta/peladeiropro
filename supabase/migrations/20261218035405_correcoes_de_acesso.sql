-- Inclui também os ajustes registrados no banco como 20261218035443_endurecimento_funcoes e 20261218035521_cadastro_auth_admin.
-- Correções de acesso (18/12/2026)
-- 1. Usuário só pode alterar nome, telefone e foto do próprio perfil (antes podia se marcar como master).
revoke insert, update on public.profiles from anon, authenticated;
grant update (full_name, phone, avatar_url) on public.profiles to authenticated;

-- 2. Grupos deixam de ser legíveis por quem não tem login; a página pública usa funções próprias.
drop policy if exists groups_select on public.groups;
create policy groups_select on public.groups for select
  using (created_by = auth.uid() or public.is_group_member(id) or public.is_master_user());

create or replace function public.get_public_group_name(p_slug text)
returns text language sql stable security definer set search_path = public as $$
  select name from public.groups where public_slug = p_slug
$$;
grant execute on function public.get_public_group_name(text) to anon, authenticated;

-- 3. Convite: leitura e aceite por função, sem abrir as tabelas de convites e grupos.
create or replace function public.get_invite(p_token text)
returns json language plpgsql stable security definer set search_path = public as $$
declare v public.group_invites; g public.groups; member boolean := false;
begin
  select * into v from public.group_invites where token = p_token;
  if not found then return json_build_object('status', 'invalid'); end if;
  if v.expires_at < now() then return json_build_object('status', 'expired'); end if;
  if v.uses >= v.max_uses then return json_build_object('status', 'full'); end if;
  select * into g from public.groups where id = v.group_id;
  if auth.uid() is not null then
    select exists(select 1 from public.group_members where group_id = v.group_id and profile_id = auth.uid() and status = 'active') into member;
  end if;
  return json_build_object('status', case when member then 'member' else 'valid' end,
    'group_id', g.id, 'group_name', g.name, 'description', g.description);
end $$;
grant execute on function public.get_invite(text) to anon, authenticated;

create or replace function public.accept_invite(p_token text)
returns uuid language plpgsql volatile security definer set search_path = public as $$
declare v public.group_invites; uname text;
begin
  if auth.uid() is null then raise exception 'login necessário'; end if;
  select * into v from public.group_invites where token = p_token for update;
  if not found or v.expires_at < now() or v.uses >= v.max_uses then raise exception 'convite inválido'; end if;
  if exists(select 1 from public.group_members where group_id = v.group_id and profile_id = auth.uid() and status = 'active') then
    return v.group_id;
  end if;
  select coalesce(nullif(full_name, ''), 'Membro') into uname from public.profiles where id = auth.uid();
  insert into public.group_members (group_id, profile_id, name, role, member_type)
    values (v.group_id, auth.uid(), coalesce(uname, 'Membro'), 'member', 'mensalista');
  update public.group_invites set uses = uses + 1 where id = v.id;
  return v.group_id;
end $$;
revoke all on function public.accept_invite(text) from public, anon;
grant execute on function public.accept_invite(text) to authenticated;

-- 4. Endurecimento apontado pelo verificador do Supabase.
alter function public.is_master_user() set search_path = public;
alter function public.handle_new_user() set search_path = public;
alter function public.generate_slug() set search_path = public;
alter function public.update_updated_at() set search_path = public;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.guard_closed_month() from public, anon, authenticated;
grant execute on function public.handle_new_user() to supabase_auth_admin;
