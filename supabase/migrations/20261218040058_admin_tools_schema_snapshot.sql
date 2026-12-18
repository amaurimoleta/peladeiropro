-- Gera, a partir do catálogo, o SQL da estrutura do schema public (tabelas, restrições,
-- índices, RLS, políticas, funções, gatilhos, permissões) e dos depósitos do Storage.
-- Uso: select admin_tools.schema_snapshot();
create schema if not exists admin_tools;
revoke all on schema admin_tools from public, anon, authenticated;

create or replace function admin_tools.schema_snapshot()
returns text language plpgsql stable set search_path = pg_catalog as $fn$
declare
  out text := '';
  r record;
  cols text;
begin
  out := out || '-- Estrutura do PeladeiroPro gerada por admin_tools.schema_snapshot()' || E'\n'
             || 'create extension if not exists "uuid-ossp" with schema extensions;' || E'\n'
             || 'create extension if not exists pgcrypto with schema extensions;' || E'\n\n';

  -- Tabelas e colunas (sem restrições)
  for r in select c.oid, c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
           where n.nspname = 'public' and c.relkind = 'r' order by c.relname loop
    select string_agg(format('  %I %s%s%s', a.attname, format_type(a.atttypid, a.atttypmod),
             case when d.adbin is not null then ' default ' || pg_get_expr(d.adbin, d.adrelid) else '' end,
             case when a.attnotnull then ' not null' else '' end), E',\n' order by a.attnum)
      into cols
      from pg_attribute a left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
      where a.attrelid = r.oid and a.attnum > 0 and not a.attisdropped;
    out := out || format('create table public.%I (%s%s%s);', r.relname, E'\n', cols, E'\n') || E'\n';
  end loop;
  out := out || E'\n';

  -- Chaves primárias e únicas, depois checks, depois estrangeiras
  for r in select c.relname, co.conname, pg_get_constraintdef(co.oid) def, co.contype
           from pg_constraint co join pg_class c on c.oid = co.conrelid join pg_namespace n on n.oid = c.relnamespace
           where n.nspname = 'public' and co.contype in ('p','u','c','f')
           order by case co.contype when 'p' then 1 when 'u' then 2 when 'c' then 3 else 4 end, c.relname, co.conname loop
    out := out || format('alter table public.%I add constraint %I %s;', r.relname, r.conname, r.def) || E'\n';
  end loop;
  out := out || E'\n';

  -- Índices que não vêm de restrições
  for r in select pg_get_indexdef(i.indexrelid) def from pg_index i
           join pg_class c on c.oid = i.indrelid join pg_namespace n on n.oid = c.relnamespace
           join pg_class ic on ic.oid = i.indexrelid
           where n.nspname = 'public' and not exists (select 1 from pg_constraint co where co.conindid = i.indexrelid)
           order by ic.relname loop
    out := out || r.def || ';' || E'\n';
  end loop;
  out := out || E'\n';

  -- Funções
  for r in select p.oid from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' order by p.proname loop
    out := out || pg_get_functiondef(r.oid) || ';' || E'\n\n';
  end loop;

  -- Gatilhos (public e auth.users)
  for r in select pg_get_triggerdef(t.oid) def from pg_trigger t
           join pg_class c on c.oid = t.tgrelid join pg_namespace n on n.oid = c.relnamespace
           where not t.tgisinternal and (n.nspname = 'public' or (n.nspname = 'auth' and c.relname = 'users'))
             and exists (select 1 from pg_proc p join pg_namespace pn on pn.oid = p.pronamespace where p.oid = t.tgfoid and pn.nspname = 'public')
           order by c.relname, t.tgname loop
    out := out || r.def || ';' || E'\n';
  end loop;
  out := out || E'\n';

  -- RLS e políticas
  for r in select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
           where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity order by c.relname loop
    out := out || format('alter table public.%I enable row level security;', r.relname) || E'\n';
  end loop;
  for r in select * from pg_policies where schemaname = 'public' order by tablename, policyname loop
    out := out || format('create policy %I on public.%I as %s for %s to %s%s%s;', r.policyname, r.tablename,
      lower(r.permissive), r.cmd, array_to_string(r.roles, ', '),
      case when r.qual is not null then ' using (' || r.qual || ')' else '' end,
      case when r.with_check is not null then ' with check (' || r.with_check || ')' else '' end) || E'\n';
  end loop;
  out := out || E'\n';

  -- Permissões de funções (quem pode executar)
  for r in select p.oid, p.proname, pg_get_function_identity_arguments(p.oid) args,
                  has_function_privilege('anon', p.oid, 'execute') a,
                  has_function_privilege('authenticated', p.oid, 'execute') u
           from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' order by p.proname loop
    out := out || format('revoke execute on function public.%I(%s) from public, anon, authenticated;', r.proname, r.args) || E'\n';
    if r.a then out := out || format('grant execute on function public.%I(%s) to anon;', r.proname, r.args) || E'\n'; end if;
    if r.u then out := out || format('grant execute on function public.%I(%s) to authenticated;', r.proname, r.args) || E'\n'; end if;
  end loop;
  out := out || 'grant execute on function public.handle_new_user() to supabase_auth_admin;' || E'\n'
             || 'revoke insert, update on public.profiles from anon, authenticated;' || E'\n'
             || 'grant update (full_name, phone, avatar_url) on public.profiles to authenticated;' || E'\n\n';

  -- Depósitos do Storage
  for r in select id, public from storage.buckets order by id loop
    out := out || format('insert into storage.buckets (id, name, public) values (%L, %L, %s) on conflict (id) do nothing;', r.id, r.id, case when r.public then 'true' else 'false' end) || E'\n';
  end loop;
  return out;
end $fn$;
revoke all on function admin_tools.schema_snapshot() from public, anon, authenticated;
