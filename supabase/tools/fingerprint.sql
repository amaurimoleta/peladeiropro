-- Impressão digital da estrutura do schema public: compare a saída entre dois bancos.
with
cols as (select string_agg(c.relname||'.'||a.attname||':'||format_type(a.atttypid,a.atttypmod)||':'||a.attnotnull||':'||coalesce(pg_get_expr(d.adbin,d.adrelid),''), '|' order by c.relname,a.attname) s, count(*) n
  from pg_attribute a join pg_class c on c.oid=a.attrelid join pg_namespace ns on ns.oid=c.relnamespace left join pg_attrdef d on d.adrelid=a.attrelid and d.adnum=a.attnum
  where ns.nspname='public' and c.relkind='r' and a.attnum>0 and not a.attisdropped),
cons as (select string_agg(c.relname||'.'||co.conname||':'||pg_get_constraintdef(co.oid), '|' order by c.relname,co.conname) s, count(*) n
  from pg_constraint co join pg_class c on c.oid=co.conrelid join pg_namespace ns on ns.oid=c.relnamespace where ns.nspname='public'),
idx as (select string_agg(pg_get_indexdef(i.indexrelid), '|' order by pg_get_indexdef(i.indexrelid)) s, count(*) n
  from pg_index i join pg_class c on c.oid=i.indrelid join pg_namespace ns on ns.oid=c.relnamespace where ns.nspname='public'),
pol as (select string_agg(tablename||'.'||policyname||':'||cmd||':'||array_to_string(roles,',')||':'||coalesce(qual,'')||':'||coalesce(with_check,''), '|' order by tablename,policyname) s, count(*) n
  from pg_policies where schemaname='public'),
fns as (select string_agg(p.proname||'('||pg_get_function_identity_arguments(p.oid)||'):'||md5(p.prosrc)||':'||p.prosecdef||':'||coalesce(array_to_string(p.proconfig,','),'')||':'||has_function_privilege('anon',p.oid,'execute')||':'||has_function_privilege('authenticated',p.oid,'execute'), '|' order by p.proname) s, count(*) n
  from pg_proc p join pg_namespace ns on ns.oid=p.pronamespace where ns.nspname='public' and p.proname not like 'tmp_snap_%'),
trg as (select string_agg(c.relname||'.'||t.tgname||':'||t.tgtype||':'||p.proname, '|' order by c.relname,t.tgname) s, count(*) n
  from pg_trigger t join pg_class c on c.oid=t.tgrelid join pg_proc p on p.oid=t.tgfoid join pg_namespace pn on pn.oid=p.pronamespace where not t.tgisinternal and pn.nspname='public'),
rls as (select string_agg(c.relname||':'||c.relrowsecurity, '|' order by c.relname) s, count(*) n
  from pg_class c join pg_namespace ns on ns.oid=c.relnamespace where ns.nspname='public' and c.relkind='r')
select 'colunas' k, n, md5(s) h from cols union all select 'restricoes', n, md5(s) from cons union all select 'indices', n, md5(s) from idx
union all select 'politicas', n, md5(s) from pol union all select 'funcoes', n, md5(s) from fns union all select 'gatilhos', n, md5(s) from trg
union all select 'rls', n, md5(s) from rls;
