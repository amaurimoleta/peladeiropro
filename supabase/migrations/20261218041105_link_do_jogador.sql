-- Link individual do jogador (sem login): vê o que tem em aberto, o PIX do grupo e cadastra o próprio telefone.
create table if not exists public.player_links (
  member_id uuid primary key references public.group_members(id) on delete cascade,
  group_id uuid not null references public.groups(id) on delete cascade,
  token text not null unique default encode(extensions.gen_random_bytes(16), 'hex'),
  created_at timestamptz not null default now()
);
alter table public.player_links enable row level security;
create policy player_links_admin on public.player_links for all
  using (public.is_group_admin(group_id) or public.is_master_user())
  with check (public.is_group_admin(group_id) or public.is_master_user());

-- Admin pega (ou cria) o link de um jogador do grupo.
create or replace function public.player_link_token(p_member uuid)
returns text language plpgsql volatile security definer set search_path = public as $$
declare gid uuid; tok text;
begin
  select group_id into gid from public.group_members where id = p_member;
  if gid is null or not (public.is_group_admin(gid) or public.is_master_user()) then raise exception 'sem permissão'; end if;
  insert into public.player_links (member_id, group_id) values (p_member, gid) on conflict (member_id) do nothing;
  select token into tok from public.player_links where member_id = p_member;
  return tok;
end $$;
revoke all on function public.player_link_token(uuid) from public, anon;
grant execute on function public.player_link_token(uuid) to authenticated;

-- Situação do jogador pelo link: só os dados dele e o PIX do grupo.
create or replace function public.get_player_status(p_token text)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'name', m.name,
    'member_type', m.member_type,
    'has_phone', coalesce(length(regexp_replace(m.phone, '\D', '', 'g')), 0) >= 10,
    'group_name', trim(g.name),
    'pix_key', g.pix_key,
    'pix_key_type', g.pix_key_type,
    'pix_beneficiary_name', g.pix_beneficiary_name,
    'open', coalesce((select json_agg(json_build_object('month', f.reference_month, 'amount', f.amount, 'due_date', f.due_date) order by f.reference_month)
                      from public.monthly_fees f where f.member_id = m.id and f.status in ('pending', 'overdue')), '[]'::json),
    'paid', coalesce((select json_agg(json_build_object('month', x.reference_month, 'paid_at', x.paid_at) order by x.reference_month desc)
                      from (select reference_month, paid_at from public.monthly_fees where member_id = m.id and status = 'paid'
                            order by reference_month desc limit 3) x), '[]'::json))
  from public.player_links l
  join public.group_members m on m.id = l.member_id
  join public.groups g on g.id = l.group_id
  where l.token = p_token and m.status = 'active'
$$;
grant execute on function public.get_player_status(text) to anon, authenticated;

-- Jogador cadastra o próprio telefone pelo link.
create or replace function public.set_player_phone(p_token text, p_phone text)
returns boolean language plpgsql volatile security definer set search_path = public as $$
declare mid uuid; gid uuid; digits text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
begin
  if length(digits) < 10 or length(digits) > 13 then raise exception 'telefone inválido'; end if;
  select l.member_id, l.group_id into mid, gid from public.player_links l
    join public.group_members m on m.id = l.member_id where l.token = p_token and m.status = 'active';
  if mid is null then raise exception 'link inválido'; end if;
  update public.group_members set phone = digits where id = mid;
  insert into public.audit_logs (group_id, user_name, action, entity_type, entity_id, details)
    values (gid, 'Jogador (pelo link)', 'player_phone_set', 'group_member', mid, '{}'::jsonb);
  return true;
end $$;
grant execute on function public.set_player_phone(text, text) to anon, authenticated;
