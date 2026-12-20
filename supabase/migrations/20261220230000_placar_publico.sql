-- Placar e ranking dos pagadores na página pública do grupo.
-- Por decisão do grupo, mostra nomes de quem pagou e de quem está devendo.
-- Não expõe telefone, id interno nem chave do jogador: cada jogador recebe uma chave curta só desta resposta.
create or replace function public.get_public_scoreboard(p_slug text)
 returns json
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  with g as (select id, name, crest from public.groups where public_slug = p_slug limit 1),
  m as (
    select gm.id, trim(gm.name) as name, row_number() over (order by gm.name, gm.id) as k
    from public.group_members gm join g on g.id = gm.group_id
    where gm.member_type <> 'isento'
  )
  select case when not exists (select 1 from g) then null else json_build_object(
    'group', (select json_build_object('name', trim(g.name), 'crest', g.crest) from g),
    'members', coalesce((select json_agg(json_build_object('id', 'j' || m.k, 'name', m.name)) from m), '[]'::json),
    'fees', coalesce((select json_agg(json_build_object(
        'member_id', 'j' || m.k, 'reference_month', f.reference_month, 'due_date', f.due_date,
        'status', f.status, 'paid_at', f.paid_at, 'amount', f.amount))
      from public.monthly_fees f join m on m.id = f.member_id
      where f.reference_month >= to_char((current_date - interval '24 months'), 'YYYY-MM')), '[]'::json)
  ) end
$function$;

revoke execute on function public.get_public_scoreboard(p_slug text) from public, anon, authenticated;
grant execute on function public.get_public_scoreboard(p_slug text) to anon;
grant execute on function public.get_public_scoreboard(p_slug text) to authenticated;
