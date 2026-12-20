-- Brasão do grupo: formato, cores, desenho e sigla escolhidos em Grupo.
alter table public.groups add column if not exists crest jsonb;

-- O link público mostra o brasão.
CREATE OR REPLACE FUNCTION public.get_public_report(p_slug text)
 RETURNS json
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select json_build_object(
    'group', json_build_object(
      'id', g.id,
      'name', g.name,
      'initial_balance', g.initial_balance,
      'pix_key', g.pix_key,
      'pix_key_type', g.pix_key_type,
      'pix_beneficiary_name', g.pix_beneficiary_name,
      'badge_url', g.badge_url,
      'crest', g.crest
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
$function$;
