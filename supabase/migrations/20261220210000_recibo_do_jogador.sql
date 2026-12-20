-- Página do jogador: recibos dos pagamentos (valor, data e código), brasão do grupo e até 12 meses pagos.
CREATE OR REPLACE FUNCTION public.get_player_status(p_token text)
 RETURNS json
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select json_build_object(
    'name', m.name,
    'member_type', m.member_type,
    'has_phone', coalesce(length(regexp_replace(m.phone, '\D', '', 'g')), 0) >= 10,
    'group_name', trim(g.name),
    'crest', g.crest,
    'pix_key', g.pix_key,
    'pix_key_type', g.pix_key_type,
    'pix_beneficiary_name', g.pix_beneficiary_name,
    'open', coalesce((select json_agg(json_build_object('month', f.reference_month, 'amount', f.amount, 'due_date', f.due_date) order by f.reference_month)
                      from public.monthly_fees f where f.member_id = m.id and f.status in ('pending', 'overdue')), '[]'::json),
    'paid', coalesce((select json_agg(json_build_object('month', x.reference_month, 'paid_at', x.paid_at, 'amount', x.amount, 'code', upper(left(replace(x.id::text, '-', ''), 8))) order by x.reference_month desc)
                      from (select id, reference_month, paid_at, amount from public.monthly_fees where member_id = m.id and status = 'paid'
                            order by reference_month desc limit 12) x), '[]'::json))
  from public.player_links l
  join public.group_members m on m.id = l.member_id
  join public.groups g on g.id = l.group_id
  where l.token = p_token and m.status = 'active'
$function$;
