-- Fechamento de mês, escrita só para quem administra, agendamentos protegidos e rotina de atraso.
-- Aditiva: não apaga dados.

-- 1) Meses fechados ---------------------------------------------------------
create table if not exists public.closed_months (
  group_id uuid not null references public.groups(id) on delete cascade,
  month text not null check (month ~ '^\d{4}-\d{2}$'),
  closed_at timestamptz not null default now(),
  closed_by uuid default auth.uid(),
  primary key (group_id, month)
);
alter table public.closed_months enable row level security;
create policy closed_months_select on public.closed_months
  for select using (public.is_group_member(group_id) or public.is_group_admin(group_id) or public.is_master_user());
create policy closed_months_manage on public.closed_months
  for all using (public.is_group_admin(group_id) or public.is_master_user())
  with check (public.is_group_admin(group_id) or public.is_master_user());

-- Bloqueia lançamentos em mês fechado (vale também para chamadas diretas à API).
create or replace function public.guard_closed_month() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  col text := case tg_table_name
    when 'monthly_fees' then 'reference_month'
    when 'expenses' then 'expense_date'
    when 'guest_players' then 'match_date'
    when 'revenues' then 'revenue_date' end;
  r jsonb;
  m text;
begin
  -- Lê a coluna pelo JSON da linha: cada tabela tem uma coluna de data diferente.
  foreach r in array (case tg_op
      when 'INSERT' then array[to_jsonb(new)]
      when 'DELETE' then array[to_jsonb(old)]
      else array[to_jsonb(new), to_jsonb(old)] end) loop
    m := left(r->>col, 7);
    if exists (select 1 from closed_months where group_id = (r->>'group_id')::uuid and month = m) then
      raise exception 'O mês % está fechado. Reabra o mês para alterar.', m using errcode = 'P0001';
    end if;
  end loop;
  return coalesce(new, old);
end $$;

drop trigger if exists guard_closed_month on public.monthly_fees;
create trigger guard_closed_month before insert or update or delete on public.monthly_fees for each row execute function public.guard_closed_month();
drop trigger if exists guard_closed_month on public.expenses;
create trigger guard_closed_month before insert or update or delete on public.expenses for each row execute function public.guard_closed_month();
drop trigger if exists guard_closed_month on public.guest_players;
create trigger guard_closed_month before insert or update or delete on public.guest_players for each row execute function public.guard_closed_month();
drop trigger if exists guard_closed_month on public.revenues;
create trigger guard_closed_month before insert or update or delete on public.revenues for each row execute function public.guard_closed_month();

-- 2) Escrita financeira só para admin, tesoureiro ou master -----------------
-- Antes, qualquer jogador com conta no grupo podia gravar mensalidades, despesas e avulsos.
do $$
declare t text;
begin
  foreach t in array array['monthly_fees','expenses','guest_players'] loop
    execute format('drop policy if exists %I on public.%I', t||'_insert', t);
    execute format('drop policy if exists %I on public.%I', t||'_update', t);
    execute format('drop policy if exists %I on public.%I', t||'_delete', t);
    execute format('create policy %I on public.%I for insert with check (public.is_group_admin(group_id) or public.is_master_user())', t||'_insert', t);
    execute format('create policy %I on public.%I for update using (public.is_group_admin(group_id) or public.is_master_user())', t||'_update', t);
    execute format('create policy %I on public.%I for delete using (public.is_group_admin(group_id) or public.is_master_user())', t||'_delete', t);
  end loop;
end $$;

drop policy if exists revenues_insert on public.revenues;
drop policy if exists revenues_update on public.revenues;
drop policy if exists revenues_delete on public.revenues;
create policy revenues_insert on public.revenues for insert with check (public.is_group_admin(group_id) or public.is_master_user());
create policy revenues_update on public.revenues for update using (public.is_group_admin(group_id) or public.is_master_user());
create policy revenues_delete on public.revenues for delete using (public.is_group_admin(group_id) or public.is_master_user());

drop policy if exists recurring_manage on public.recurring_expenses;
create policy recurring_manage on public.recurring_expenses for all
  using (public.is_group_admin(group_id) or public.is_master_user())
  with check (public.is_group_admin(group_id) or public.is_master_user());

drop policy if exists groups_update on public.groups;
create policy groups_update on public.groups for update
  using (created_by = auth.uid() or public.is_group_admin(id) or public.is_master_user());

-- 3) Rotina de atraso: mensalidade vencida e não paga vira "atrasada" -------
create or replace function public.mark_overdue_fees() returns integer
language sql security definer set search_path = public as $$
  with u as (
    update monthly_fees f set status = 'overdue'
    where f.status = 'pending' and f.due_date < current_date
      and not exists (select 1 from closed_months c where c.group_id = f.group_id and c.month = f.reference_month)
    returning 1)
  select count(*)::int from u;
$$;
revoke all on function public.mark_overdue_fees() from public, anon, authenticated;
