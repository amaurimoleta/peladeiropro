-- Placar público: devolve o número do avatar 3D de cada jogador (nunca a foto).
CREATE OR REPLACE FUNCTION public.get_public_scoreboard(p_slug text)
 RETURNS json
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with g as (select id, name, crest from public.groups where public_slug = p_slug limit 1),
  m as (
    select gm.id, trim(gm.name) as name, gm.avatar, row_number() over (order by gm.name, gm.id) as k
    from public.group_members gm join g on g.id = gm.group_id
    where gm.member_type <> 'isento'
  )
  select case when not exists (select 1 from g) then null else json_build_object(
    'group', (select json_build_object('name', trim(g.name), 'crest', g.crest) from g),
    'members', coalesce((select json_agg(json_build_object('id', 'j' || m.k, 'name', m.name, 'avatar', m.avatar)) from m), '[]'::json),
    'fees', coalesce((select json_agg(json_build_object(
        'member_id', 'j' || m.k, 'reference_month', f.reference_month, 'due_date', f.due_date,
        'status', f.status, 'paid_at', f.paid_at, 'amount', f.amount))
      from public.monthly_fees f join m on m.id = f.member_id
      where f.reference_month >= to_char((current_date - interval '24 months'), 'YYYY-MM')), '[]'::json)
  ) end
$function$;
