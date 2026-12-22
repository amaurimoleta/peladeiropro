-- Cobrança automática da assinatura pela Stripe (PIX Automático e cartão).
-- O app no servidor confere tudo na própria Stripe e grava aqui por uma função
-- protegida por um segredo compartilhado. O banco guarda só o hash do segredo.

alter table public.subscriptions
  add column if not exists provider text not null default 'manual' check (provider in ('manual', 'stripe')),
  add column if not exists stripe_customer_id text,
  add column if not exists stripe_subscription_id text,
  add column if not exists stripe_status text,
  add column if not exists cancel_at_period_end boolean not null default false;
create unique index if not exists subscriptions_stripe_subscription on public.subscriptions (stripe_subscription_id) where stripe_subscription_id is not null;

alter table public.subscription_payments
  add column if not exists external_id text,
  add column if not exists method text;
create unique index if not exists subscription_payments_external on public.subscription_payments (external_id) where external_id is not null;

alter table public.platform_settings add column if not exists stripe_enabled boolean not null default false;

-- Hash do segredo que autoriza o servidor do app a gravar a assinatura.
create table if not exists public.billing_secrets (
  name text primary key,
  hash text not null,
  created_at timestamptz not null default now()
);
alter table public.billing_secrets enable row level security;
revoke all on public.billing_secrets from public, anon, authenticated;

create or replace function public.billing_secret_ok(p text)
returns boolean language sql stable security definer set search_path = public, extensions as $$
  select coalesce(p, '') <> '' and exists (
    select 1 from public.billing_secrets where name = 'stripe_sync' and hash = encode(digest(p, 'sha256'), 'hex'));
$$;
revoke all on function public.billing_secret_ok(text) from public, anon, authenticated;

-- Aplica o estado da assinatura que o servidor leu na Stripe.
-- active: libera até o fim do período pago. past_due: mantém o último período pago
-- (a carência conta a partir dele). trialing: teste até a data da Stripe.
-- canceled/unpaid: cancelada. incomplete (PIX ainda processando): não muda nada.
-- Grupo em cortesia continua em cortesia. Cada fatura paga entra uma vez no histórico.
create or replace function public.billing_apply_stripe(
  p_secret text, p_group uuid, p_plan text, p_stripe_status text, p_period_end timestamptz,
  p_customer text, p_subscription text, p_cancel_at_period_end boolean default false,
  p_invoice text default null, p_amount numeric default null, p_paid_at timestamptz default null, p_method text default null)
returns text language plpgsql security definer set search_path = public as $$
declare
  cur public.subscriptions%rowtype;
  novo text;
  meses int := case p_plan when 'anual' then 12 when 'mensal' then 1 else null end;
begin
  if not public.billing_secret_ok(p_secret) then raise exception 'não autorizado' using errcode = '42501'; end if;
  if meses is null then raise exception 'plano inválido'; end if;
  if not exists (select 1 from public.groups where id = p_group) then raise exception 'grupo não encontrado'; end if;

  insert into public.subscriptions (group_id, status) values (p_group, 'trial') on conflict (group_id) do nothing;
  select * into cur from public.subscriptions where group_id = p_group for update;

  novo := case
    when cur.status = 'courtesy' then 'courtesy'
    when p_stripe_status = 'active' then 'active'
    when p_stripe_status = 'past_due' then 'active'
    when p_stripe_status = 'trialing' then 'trial'
    when p_stripe_status in ('canceled', 'unpaid', 'incomplete_expired') then 'canceled'
    else cur.status end;

  update public.subscriptions set
    provider = 'stripe',
    status = novo,
    plan = p_plan,
    stripe_customer_id = coalesce(p_customer, stripe_customer_id),
    stripe_subscription_id = coalesce(p_subscription, stripe_subscription_id),
    stripe_status = p_stripe_status,
    cancel_at_period_end = coalesce(p_cancel_at_period_end, false),
    trial_ends_at = case when p_stripe_status = 'trialing' then greatest(coalesce(trial_ends_at, p_period_end), p_period_end) else trial_ends_at end,
    current_period_end = case
      when p_stripe_status = 'active' then p_period_end
      when p_stripe_status = 'past_due' then coalesce(current_period_end, now())
      else current_period_end end,
    updated_at = now()
  where group_id = p_group;

  if p_invoice is not null and coalesce(p_amount, 0) > 0 then
    insert into public.subscription_payments (group_id, plan, amount, months, paid_at, period_end, note, external_id, method, created_by)
    values (p_group, p_plan, p_amount, meses, coalesce(p_paid_at, now()), coalesce(p_period_end, now()),
            'Stripe', p_invoice, p_method, null)
    on conflict (external_id) where external_id is not null do nothing;
  end if;
  return novo;
end $$;
revoke all on function public.billing_apply_stripe(text, uuid, text, text, timestamptz, text, text, boolean, text, numeric, timestamptz, text) from public;
grant execute on function public.billing_apply_stripe(text, uuid, text, text, timestamptz, text, text, boolean, text, numeric, timestamptz, text) to anon, authenticated;
