-- PeladeiroPro como serviço por assinatura (SaaS): cada grupo tem uma assinatura.
-- Sem assinatura em dia, o grupo fica só para consulta (nada some, só não grava).

-- Configuração da plataforma (uma linha só; preços públicos, editados pelo master).
create table if not exists public.platform_settings (
  id boolean primary key default true check (id),
  monthly_price numeric(10,2) not null default 19.90 check (monthly_price >= 0),
  yearly_price numeric(10,2) not null default 199.00 check (yearly_price >= 0),
  trial_days int not null default 30 check (trial_days between 0 and 365),
  grace_days int not null default 5 check (grace_days between 0 and 60),
  pix_key text,
  pix_key_type text,
  pix_beneficiary_name text,
  support_whatsapp text,
  updated_at timestamptz not null default now()
);
insert into public.platform_settings (id) values (true) on conflict (id) do nothing;
alter table public.platform_settings enable row level security;
drop policy if exists platform_settings_read on public.platform_settings;
create policy platform_settings_read on public.platform_settings for select using (true);
drop policy if exists platform_settings_master on public.platform_settings;
create policy platform_settings_master on public.platform_settings for update using (public.is_master_user()) with check (public.is_master_user());
grant select on public.platform_settings to anon, authenticated;
grant update on public.platform_settings to authenticated;

-- Assinatura de cada grupo.
create table if not exists public.subscriptions (
  group_id uuid primary key references public.groups(id) on delete cascade,
  status text not null default 'trial' check (status in ('trial', 'active', 'canceled', 'courtesy')),
  plan text check (plan in ('mensal', 'anual')),
  trial_ends_at timestamptz,
  current_period_end timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.subscriptions enable row level security;
drop policy if exists subscriptions_read on public.subscriptions;
create policy subscriptions_read on public.subscriptions for select using (public.is_group_member(group_id) or public.is_group_admin(group_id) or public.is_master_user());
drop policy if exists subscriptions_master on public.subscriptions;
create policy subscriptions_master on public.subscriptions for all using (public.is_master_user()) with check (public.is_master_user());
grant select, insert, update, delete on public.subscriptions to authenticated;

-- Pagamentos da assinatura (histórico).
create table if not exists public.subscription_payments (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  plan text not null check (plan in ('mensal', 'anual')),
  amount numeric(10,2) not null check (amount >= 0),
  months int not null check (months between 1 and 36),
  paid_at timestamptz not null default now(),
  period_end timestamptz not null,
  note text,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists idx_subscription_payments_group on public.subscription_payments (group_id, paid_at desc);
alter table public.subscription_payments enable row level security;
drop policy if exists subscription_payments_read on public.subscription_payments;
create policy subscription_payments_read on public.subscription_payments for select using (public.is_group_admin(group_id) or public.is_master_user());
grant select on public.subscription_payments to authenticated;

-- Grupo pode gravar? Cortesia sempre; teste até o fim; ativa até o vencimento + carência.
create or replace function public.subscription_ok(gid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((
    select case s.status
      when 'courtesy' then true
      when 'trial' then coalesce(s.trial_ends_at > now(), false)
      when 'active' then coalesce(s.current_period_end + make_interval(days => (select grace_days from public.platform_settings)) > now(), false)
      else false end
    from public.subscriptions s where s.group_id = gid
  ), true)  -- grupo sem registro (não deveria existir): não bloqueia
$$;

-- Novo grupo começa em teste grátis.
create or replace function public.start_trial()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.subscriptions (group_id, status, trial_ends_at)
  values (new.id, 'trial', now() + make_interval(days => (select trial_days from public.platform_settings)))
  on conflict (group_id) do nothing;
  return new;
end $$;
drop trigger if exists start_trial on public.groups;
create trigger start_trial after insert on public.groups for each row execute function public.start_trial();

-- Bloqueio de gravação com assinatura vencida (rotinas automáticas e o master passam).
create or replace function public.guard_subscription()
returns trigger language plpgsql security definer set search_path = public as $$
declare gid uuid;
begin
  if auth.uid() is null or public.is_master_user() then
    return coalesce(new, old);
  end if;
  gid := coalesce(new.group_id, old.group_id);
  if not public.subscription_ok(gid) then
    raise exception 'Assinatura do grupo vencida: o grupo está só para consulta. Renove em Mais → Assinatura.'
      using errcode = 'P0001';
  end if;
  return coalesce(new, old);
end $$;

do $$
declare t text;
begin
  foreach t in array array['monthly_fees','expenses','revenues','guest_players','group_members','group_prices',
                           'recurring_expenses','closed_months','custom_expense_categories','player_links'] loop
    execute format('drop trigger if exists guard_subscription on public.%I', t);
    execute format('create trigger guard_subscription before insert or update or delete on public.%I for each row execute function public.guard_subscription()', t);
  end loop;
end $$;

-- Master registra um pagamento: estende o período a partir do vencimento atual (ou de hoje).
create or replace function public.register_subscription_payment(p_group uuid, p_plan text, p_amount numeric, p_note text default null)
returns timestamptz language plpgsql security definer set search_path = public as $$
declare months int := case p_plan when 'anual' then 12 when 'mensal' then 1 else null end;
        base timestamptz; fim timestamptz;
begin
  if not public.is_master_user() then raise exception 'sem permissão'; end if;
  if months is null then raise exception 'plano inválido'; end if;
  select greatest(coalesce(current_period_end, now()), now()) into base from public.subscriptions where group_id = p_group for update;
  if base is null then base := now(); end if;
  fim := base + make_interval(months => months);
  insert into public.subscriptions (group_id, status, plan, current_period_end, updated_at)
    values (p_group, 'active', p_plan, fim, now())
    on conflict (group_id) do update set status = 'active', plan = p_plan, current_period_end = fim, updated_at = now();
  insert into public.subscription_payments (group_id, plan, amount, months, period_end, note)
    values (p_group, p_plan, coalesce(p_amount, 0), months, fim, p_note);
  return fim;
end $$;
revoke all on function public.register_subscription_payment(uuid, text, numeric, text) from public, anon;
grant execute on function public.register_subscription_payment(uuid, text, numeric, text) to authenticated;
revoke all on function public.guard_subscription() from public, anon, authenticated;
revoke all on function public.start_trial() from public, anon, authenticated;

-- Grupos que já existiam antes da assinatura (os grupos fundadores): cortesia.
insert into public.subscriptions (group_id, status, notes)
select g.id, 'courtesy', 'Grupo fundador' from public.groups g on conflict (group_id) do nothing;
