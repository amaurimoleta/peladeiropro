-- Agendamentos: segredo próprio para as funções, sem lembrete duplicado e com rotina de atraso.
-- O segredo é gerado aqui dentro e fica no Vault: não aparece em código nem em logs.
do $$
begin
  if not exists (select 1 from vault.secrets where name = 'peladeiro_cron_secret') then
    perform vault.create_secret(encode(gen_random_bytes(32), 'hex'), 'peladeiro_cron_secret', 'Autoriza os agendamentos do PeladeiroPro');
  end if;
end $$;

-- As funções conferem o cabeçalho com este segredo. Só o service role pode chamar.
create or replace function public.check_cron_secret(p text) returns boolean
language sql stable security definer set search_path = public, vault as $$
  select coalesce(p, '') <> '' and exists (
    select 1 from vault.decrypted_secrets where name = 'peladeiro_cron_secret' and decrypted_secret = p);
$$;
revoke all on function public.check_cron_secret(text) from public, anon, authenticated;
grant execute on function public.check_cron_secret(text) to service_role;

-- Remove os três agendamentos antigos (havia dois lembretes diários) e recria.
select cron.unschedule(jobname) from cron.job
 where jobname in ('send-payment-reminders', 'generate-monthly-report', 'daily-fee-reminders', 'peladeiro-reminders', 'peladeiro-monthly-report', 'peladeiro-overdue');

select cron.schedule('peladeiro-overdue', '0 6 * * *', $c$select public.mark_overdue_fees()$c$);

select cron.schedule('peladeiro-reminders', '0 12 * * *', $c$
  select net.http_post(
    url := 'https://aozqropxpbjtkweutqhi.supabase.co/functions/v1/send-reminders',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'peladeiro_cron_secret')),
    body := '{}'::jsonb)
$c$);

select cron.schedule('peladeiro-monthly-report', '0 11 1 * *', $c$
  select net.http_post(
    url := 'https://aozqropxpbjtkweutqhi.supabase.co/functions/v1/generate-monthly-report',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'peladeiro_cron_secret')),
    body := '{}'::jsonb)
$c$);
