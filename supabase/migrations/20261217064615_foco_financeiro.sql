-- Reformulação com foco financeiro.
-- Mudanças só aditivas: o app atual (branch principal) continua funcionando.

-- 1. Histórico de valores por grupo (mensalidade e avulso).
--    O valor vigente num mês é o registro de maior valid_from <= mês.
create table if not exists public.group_prices (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  kind text not null check (kind in ('mensalidade', 'avulso')),
  amount numeric(10,2) not null check (amount >= 0),
  valid_from text not null check (valid_from ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  unique (group_id, kind, valid_from)
);

alter table public.group_prices enable row level security;

drop policy if exists group_prices_select on public.group_prices;
create policy group_prices_select on public.group_prices
  for select using (public.is_group_member(group_id) or public.is_group_admin(group_id) or public.is_master_user());

drop policy if exists group_prices_manage on public.group_prices;
create policy group_prices_manage on public.group_prices
  for all using (public.is_group_admin(group_id) or public.is_master_user())
  with check (public.is_group_admin(group_id) or public.is_master_user());

-- Valores iniciais: mensalidade atual do grupo e o avulso mais usado.
insert into public.group_prices (group_id, kind, amount, valid_from, created_by)
select g.id, 'mensalidade', g.monthly_fee_amount, '2000-01', null
from public.groups g
on conflict do nothing;

insert into public.group_prices (group_id, kind, amount, valid_from, created_by)
select g.id, 'avulso',
  coalesce((select gp.amount from public.guest_players gp
            where gp.group_id = g.id
            group by gp.amount order by count(*) desc, max(gp.match_date) desc limit 1), 0),
  '2000-01', null
from public.groups g
on conflict do nothing;

-- 2. Motivo da dispensa da mensalidade no mês (DM, afastado, viagem, outro).
alter table public.monthly_fees add column if not exists waiver_reason text;

-- 3. Prestação de contas pública (link sem login).
--    Devolve só valores, datas e categorias: nenhum nome, telefone ou chave de jogador.
create or replace function public.get_public_report(p_slug text)
returns json
language sql
stable
security definer
set search_path = public
as $$
  select json_build_object(
    'group', json_build_object(
      'id', g.id,
      'name', g.name,
      'initial_balance', g.initial_balance,
      'pix_key', g.pix_key,
      'pix_key_type', g.pix_key_type,
      'pix_beneficiary_name', g.pix_beneficiary_name,
      'badge_url', g.badge_url
    ),
    'fees', coalesce((select json_agg(json_build_object(
        'reference_month', f.reference_month, 'amount', f.amount, 'status', f.status,
        'waiver_reason', f.waiver_reason, 'paid_at', f.paid_at))
      from monthly_fees f where f.group_id = g.id), '[]'::json),
    'guests', coalesce((select json_agg(json_build_object(
        'match_date', gp.match_date, 'amount', gp.amount, 'paid', gp.paid))
      from guest_players gp where gp.group_id = g.id), '[]'::json),
    'expenses', coalesce((select json_agg(json_build_object(
        'expense_date', e.expense_date, 'amount', e.amount, 'category', e.category,
        'custom_category', c.name, 'description', e.description))
      from expenses e left join custom_expense_categories c on c.id = e.custom_category_id
      where e.group_id = g.id), '[]'::json),
    'revenues', coalesce((select json_agg(json_build_object(
        'revenue_date', r.revenue_date, 'amount', r.amount, 'category', r.category,
        'description', r.description))
      from revenues r where r.group_id = g.id), '[]'::json)
  )
  from groups g
  where g.public_slug = p_slug
  limit 1;
$$;

revoke all on function public.get_public_report(text) from public;
grant execute on function public.get_public_report(text) to anon, authenticated;
