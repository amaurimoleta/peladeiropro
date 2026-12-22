-- Estrutura do PeladeiroPro gerada por admin_tools.schema_snapshot()
create extension if not exists "uuid-ossp" with schema extensions;
create extension if not exists pgcrypto with schema extensions;

create table public.announcements (
  id uuid default gen_random_uuid() not null,
  group_id uuid not null,
  author_id uuid,
  title text not null,
  content text not null,
  pinned boolean default false,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);
create table public.audit_logs (
  id uuid default gen_random_uuid() not null,
  group_id uuid not null,
  user_id uuid,
  user_name text,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  details jsonb,
  created_at timestamp with time zone default now()
);
create table public.closed_months (
  group_id uuid not null,
  month text not null,
  closed_at timestamp with time zone default now() not null,
  closed_by uuid default auth.uid()
);
create table public.custom_expense_categories (
  id uuid default gen_random_uuid() not null,
  group_id uuid not null,
  name text not null,
  color text default '#6B7280'::text,
  created_at timestamp with time zone default now()
);
create table public.expenses (
  id uuid default extensions.uuid_generate_v4() not null,
  group_id uuid not null,
  category text not null,
  description text not null,
  amount numeric(10,2) not null,
  expense_date date not null,
  paid_by_member_id uuid,
  notes text,
  created_at timestamp with time zone default now() not null,
  custom_category_id uuid
);
create table public.group_invites (
  id uuid default gen_random_uuid() not null,
  group_id uuid not null,
  token text default encode(extensions.gen_random_bytes(16), 'hex'::text) not null,
  created_by uuid,
  expires_at timestamp with time zone default (now() + '7 days'::interval),
  max_uses integer default 50,
  uses integer default 0,
  created_at timestamp with time zone default now()
);
create table public.group_members (
  id uuid default extensions.uuid_generate_v4() not null,
  group_id uuid not null,
  profile_id uuid,
  name text not null,
  phone text,
  photo_url text,
  avatar smallint check (avatar between 1 and 99),
  role text default 'member'::text not null,
  status text default 'active'::text not null,
  joined_at timestamp with time zone default now() not null,
  created_at timestamp with time zone default now() not null,
  member_type text default 'mensalista'::text not null,
  avatar_url text,
  team text,
  "position" text,
  team_id uuid
);
create table public.group_prices (
  id uuid default gen_random_uuid() not null,
  group_id uuid not null,
  kind text not null,
  amount numeric(10,2) not null,
  valid_from text not null,
  created_by uuid default auth.uid(),
  created_at timestamp with time zone default now() not null
);
create table public.groups (
  id uuid default extensions.uuid_generate_v4() not null,
  name text not null,
  description text,
  pix_key text,
  pix_key_type text,
  pix_beneficiary_name text,
  monthly_fee_amount numeric(10,2) default 0 not null,
  due_day integer default 10 not null,
  public_slug text,
  created_by uuid not null,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null,
  cover_url text,
  goalkeeper_pays_fee boolean default true not null,
  initial_balance numeric default 0 not null,
  pix_key_2 text,
  pix_key_type_2 text,
  pix_key_3 text,
  pix_key_type_3 text,
  pix_brcode text,
  theme_color text default '#1B1F4B'::text,
  theme_secondary_color text default '#00C853'::text,
  badge_url text,
  crest jsonb
);
create table public.guest_players (
  id uuid default extensions.uuid_generate_v4() not null,
  group_id uuid not null,
  name text not null,
  phone text,
  match_date date not null,
  amount numeric(10,2) default 0 not null,
  paid boolean default false not null,
  paid_at timestamp with time zone,
  notes text,
  created_at timestamp with time zone default now() not null,
  match_id uuid,
  receipt_url text
);
create table public.match_attendance (
  id uuid default gen_random_uuid() not null,
  match_id uuid not null,
  member_id uuid not null,
  present boolean default true not null,
  created_at timestamp with time zone default now()
);
create table public.match_confirmations (
  id uuid default gen_random_uuid() not null,
  match_id uuid not null,
  member_id uuid not null,
  status text default 'confirmed'::text not null,
  created_at timestamp with time zone default now()
);
create table public.match_photos (
  id uuid default gen_random_uuid() not null,
  match_id uuid not null,
  group_id uuid not null,
  photo_url text not null,
  uploaded_by uuid,
  caption text,
  created_at timestamp with time zone default now()
);
create table public.match_stats (
  id uuid default gen_random_uuid() not null,
  match_id uuid not null,
  group_id uuid not null,
  member_id uuid not null,
  goals integer default 0 not null,
  assists integer default 0 not null,
  created_at timestamp with time zone default now()
);
create table public.matches (
  id uuid default gen_random_uuid() not null,
  group_id uuid not null,
  match_date date not null,
  location text,
  notes text,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null,
  team_a_name text,
  team_b_name text,
  score_a integer,
  score_b integer,
  tournament_id uuid,
  tournament_phase text,
  max_players integer
);
create table public.monthly_fees (
  id uuid default extensions.uuid_generate_v4() not null,
  group_id uuid not null,
  member_id uuid not null,
  reference_month text not null,
  amount numeric(10,2) not null,
  due_date date not null,
  paid_at timestamp with time zone,
  payment_method text,
  status text default 'pending'::text not null,
  notes text,
  created_at timestamp with time zone default now() not null,
  receipt_url text,
  carry_over numeric(10,2) default 0,
  waiver_reason text
);
create table public.mvp_votes (
  id uuid default gen_random_uuid() not null,
  match_id uuid not null,
  group_id uuid not null,
  voter_id uuid not null,
  voted_for_id uuid not null,
  created_at timestamp with time zone default now()
);
create table public.player_links (
  member_id uuid not null,
  group_id uuid not null,
  token text default encode(extensions.gen_random_bytes(16), 'hex'::text) not null,
  created_at timestamp with time zone default now() not null
);
create table public.profiles (
  id uuid not null,
  full_name text default ''::text not null,
  phone text,
  avatar_url text,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null,
  is_master boolean default false
);
create table public.push_subscriptions (
  id uuid default gen_random_uuid() not null,
  profile_id uuid not null,
  group_id uuid not null,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  created_at timestamp with time zone default now()
);
create table public.recurring_expenses (
  id uuid default gen_random_uuid() not null,
  group_id uuid not null,
  category text default 'other'::text not null,
  custom_category_id uuid,
  description text not null,
  amount numeric(10,2) not null,
  day_of_month integer default 1,
  active boolean default true,
  last_generated_month text,
  created_at timestamp with time zone default now()
);
create table public.revenues (
  id uuid default gen_random_uuid() not null,
  group_id uuid not null,
  description text not null,
  amount numeric(10,2) not null,
  revenue_date date not null,
  category text default 'other'::text not null,
  notes text,
  created_at timestamp with time zone default now()
);
create table public.team_members (
  id uuid default gen_random_uuid() not null,
  team_id uuid not null,
  member_id uuid not null,
  created_at timestamp with time zone default now() not null
);
create table public.teams (
  id uuid default gen_random_uuid() not null,
  group_id uuid not null,
  name text not null,
  color text default '#1B1F4B'::text,
  logo_url text,
  created_at timestamp with time zone default now() not null
);
create table public.tournament_teams (
  id uuid default gen_random_uuid() not null,
  tournament_id uuid not null,
  team_id uuid not null,
  created_at timestamp with time zone default now()
);
create table public.tournaments (
  id uuid default gen_random_uuid() not null,
  group_id uuid not null,
  name text not null,
  description text,
  start_date date,
  end_date date,
  status text default 'active'::text not null,
  points_win integer default 3 not null,
  points_draw integer default 1 not null,
  points_loss integer default 0 not null,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null,
  format text default 'league'::text not null
);

alter table public.announcements add constraint announcements_pkey PRIMARY KEY (id);
alter table public.audit_logs add constraint audit_logs_pkey PRIMARY KEY (id);
alter table public.closed_months add constraint closed_months_pkey PRIMARY KEY (group_id, month);
alter table public.custom_expense_categories add constraint custom_expense_categories_pkey PRIMARY KEY (id);
alter table public.expenses add constraint expenses_pkey PRIMARY KEY (id);
alter table public.group_invites add constraint group_invites_pkey PRIMARY KEY (id);
alter table public.group_members add constraint group_members_pkey PRIMARY KEY (id);
alter table public.group_prices add constraint group_prices_pkey PRIMARY KEY (id);
alter table public.groups add constraint groups_pkey PRIMARY KEY (id);
alter table public.guest_players add constraint guest_players_pkey PRIMARY KEY (id);
alter table public.match_attendance add constraint match_attendance_pkey PRIMARY KEY (id);
alter table public.match_confirmations add constraint match_confirmations_pkey PRIMARY KEY (id);
alter table public.match_photos add constraint match_photos_pkey PRIMARY KEY (id);
alter table public.match_stats add constraint match_stats_pkey PRIMARY KEY (id);
alter table public.matches add constraint matches_pkey PRIMARY KEY (id);
alter table public.monthly_fees add constraint monthly_fees_pkey PRIMARY KEY (id);
alter table public.mvp_votes add constraint mvp_votes_pkey PRIMARY KEY (id);
alter table public.player_links add constraint player_links_pkey PRIMARY KEY (member_id);
alter table public.profiles add constraint profiles_pkey PRIMARY KEY (id);
alter table public.push_subscriptions add constraint push_subscriptions_pkey PRIMARY KEY (id);
alter table public.recurring_expenses add constraint recurring_expenses_pkey PRIMARY KEY (id);
alter table public.revenues add constraint revenues_pkey PRIMARY KEY (id);
alter table public.team_members add constraint team_members_pkey PRIMARY KEY (id);
alter table public.teams add constraint teams_pkey PRIMARY KEY (id);
alter table public.tournament_teams add constraint tournament_teams_pkey PRIMARY KEY (id);
alter table public.tournaments add constraint tournaments_pkey PRIMARY KEY (id);
alter table public.custom_expense_categories add constraint custom_expense_categories_group_id_name_key UNIQUE (group_id, name);
alter table public.group_invites add constraint group_invites_token_key UNIQUE (token);
alter table public.group_prices add constraint group_prices_group_id_kind_valid_from_key UNIQUE (group_id, kind, valid_from);
alter table public.groups add constraint groups_public_slug_key UNIQUE (public_slug);
alter table public.match_attendance add constraint match_attendance_match_id_member_id_key UNIQUE (match_id, member_id);
alter table public.match_confirmations add constraint match_confirmations_match_id_member_id_key UNIQUE (match_id, member_id);
alter table public.mvp_votes add constraint mvp_votes_match_id_voter_id_key UNIQUE (match_id, voter_id);
alter table public.player_links add constraint player_links_token_key UNIQUE (token);
alter table public.push_subscriptions add constraint push_subscriptions_profile_id_endpoint_key UNIQUE (profile_id, endpoint);
alter table public.team_members add constraint team_members_team_id_member_id_key UNIQUE (team_id, member_id);
alter table public.tournament_teams add constraint tournament_teams_tournament_id_team_id_key UNIQUE (tournament_id, team_id);
alter table public.closed_months add constraint closed_months_month_check CHECK ((month ~ '^\d{4}-\d{2}$'::text));
alter table public.expenses add constraint expenses_category_check CHECK ((category = ANY (ARRAY['court_rental'::text, 'goalkeeper'::text, 'equipment'::text, 'drinks'::text, 'other'::text])));
alter table public.group_members add constraint group_members_role_check CHECK ((role = ANY (ARRAY['admin'::text, 'treasurer'::text, 'member'::text])));
alter table public.group_members add constraint group_members_status_check CHECK ((status = ANY (ARRAY['active'::text, 'inactive'::text])));
alter table public.group_prices add constraint group_prices_amount_check CHECK ((amount >= (0)::numeric));
alter table public.group_prices add constraint group_prices_kind_check CHECK ((kind = ANY (ARRAY['mensalidade'::text, 'avulso'::text])));
alter table public.group_prices add constraint group_prices_valid_from_check CHECK ((valid_from ~ '^\d{4}-(0[1-9]|1[0-2])$'::text));
alter table public.groups add constraint groups_due_day_check CHECK (((due_day >= 1) AND (due_day <= 28)));
alter table public.groups add constraint groups_pix_key_type_check CHECK ((pix_key_type = ANY (ARRAY['cpf'::text, 'cnpj'::text, 'email'::text, 'phone'::text, 'random'::text])));
alter table public.match_confirmations add constraint match_confirmations_status_check CHECK ((status = ANY (ARRAY['confirmed'::text, 'declined'::text, 'maybe'::text])));
alter table public.tournaments add constraint tournaments_format_check CHECK ((format = ANY (ARRAY['league'::text, 'playoff'::text, 'best_of_4'::text])));
alter table public.tournaments add constraint tournaments_status_check CHECK ((status = ANY (ARRAY['active'::text, 'finished'::text, 'cancelled'::text])));
alter table public.announcements add constraint announcements_author_id_fkey FOREIGN KEY (author_id) REFERENCES public.group_members(id) ON DELETE SET NULL;
alter table public.announcements add constraint announcements_group_id_fkey FOREIGN KEY (group_id) REFERENCES public.groups(id) ON DELETE CASCADE;
alter table public.audit_logs add constraint audit_logs_group_id_fkey FOREIGN KEY (group_id) REFERENCES public.groups(id) ON DELETE CASCADE;
alter table public.audit_logs add constraint audit_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id);
alter table public.closed_months add constraint closed_months_group_id_fkey FOREIGN KEY (group_id) REFERENCES public.groups(id) ON DELETE CASCADE;
alter table public.custom_expense_categories add constraint custom_expense_categories_group_id_fkey FOREIGN KEY (group_id) REFERENCES public.groups(id) ON DELETE CASCADE;
alter table public.expenses add constraint expenses_custom_category_id_fkey FOREIGN KEY (custom_category_id) REFERENCES public.custom_expense_categories(id) ON DELETE SET NULL;
alter table public.expenses add constraint expenses_group_id_fkey FOREIGN KEY (group_id) REFERENCES public.groups(id) ON DELETE CASCADE;
alter table public.expenses add constraint expenses_paid_by_member_id_fkey FOREIGN KEY (paid_by_member_id) REFERENCES public.group_members(id) ON DELETE SET NULL;
alter table public.group_invites add constraint group_invites_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id);
alter table public.group_invites add constraint group_invites_group_id_fkey FOREIGN KEY (group_id) REFERENCES public.groups(id) ON DELETE CASCADE;
alter table public.group_members add constraint group_members_group_id_fkey FOREIGN KEY (group_id) REFERENCES public.groups(id) ON DELETE CASCADE;
alter table public.group_members add constraint group_members_profile_id_fkey FOREIGN KEY (profile_id) REFERENCES auth.users(id) ON DELETE SET NULL;
alter table public.group_members add constraint group_members_team_id_fkey FOREIGN KEY (team_id) REFERENCES public.teams(id) ON DELETE SET NULL;
alter table public.group_prices add constraint group_prices_group_id_fkey FOREIGN KEY (group_id) REFERENCES public.groups(id) ON DELETE CASCADE;
alter table public.groups add constraint groups_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id);
alter table public.guest_players add constraint guest_players_group_id_fkey FOREIGN KEY (group_id) REFERENCES public.groups(id) ON DELETE CASCADE;
alter table public.guest_players add constraint guest_players_match_id_fkey FOREIGN KEY (match_id) REFERENCES public.matches(id) ON DELETE CASCADE;
alter table public.match_attendance add constraint match_attendance_match_id_fkey FOREIGN KEY (match_id) REFERENCES public.matches(id) ON DELETE CASCADE;
alter table public.match_attendance add constraint match_attendance_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.group_members(id) ON DELETE CASCADE;
alter table public.match_confirmations add constraint match_confirmations_match_id_fkey FOREIGN KEY (match_id) REFERENCES public.matches(id) ON DELETE CASCADE;
alter table public.match_confirmations add constraint match_confirmations_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.group_members(id) ON DELETE CASCADE;
alter table public.match_photos add constraint match_photos_group_id_fkey FOREIGN KEY (group_id) REFERENCES public.groups(id) ON DELETE CASCADE;
alter table public.match_photos add constraint match_photos_match_id_fkey FOREIGN KEY (match_id) REFERENCES public.matches(id) ON DELETE CASCADE;
alter table public.match_photos add constraint match_photos_uploaded_by_fkey FOREIGN KEY (uploaded_by) REFERENCES public.group_members(id) ON DELETE SET NULL;
alter table public.match_stats add constraint match_stats_group_id_fkey FOREIGN KEY (group_id) REFERENCES public.groups(id) ON DELETE CASCADE;
alter table public.match_stats add constraint match_stats_match_id_fkey FOREIGN KEY (match_id) REFERENCES public.matches(id) ON DELETE CASCADE;
alter table public.match_stats add constraint match_stats_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.group_members(id) ON DELETE CASCADE;
alter table public.matches add constraint matches_group_id_fkey FOREIGN KEY (group_id) REFERENCES public.groups(id) ON DELETE CASCADE;
alter table public.matches add constraint matches_tournament_id_fkey FOREIGN KEY (tournament_id) REFERENCES public.tournaments(id) ON DELETE SET NULL;
alter table public.monthly_fees add constraint monthly_fees_group_id_fkey FOREIGN KEY (group_id) REFERENCES public.groups(id) ON DELETE CASCADE;
alter table public.monthly_fees add constraint monthly_fees_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.group_members(id) ON DELETE CASCADE;
alter table public.mvp_votes add constraint mvp_votes_group_id_fkey FOREIGN KEY (group_id) REFERENCES public.groups(id) ON DELETE CASCADE;
alter table public.mvp_votes add constraint mvp_votes_match_id_fkey FOREIGN KEY (match_id) REFERENCES public.matches(id) ON DELETE CASCADE;
alter table public.mvp_votes add constraint mvp_votes_voted_for_id_fkey FOREIGN KEY (voted_for_id) REFERENCES public.group_members(id) ON DELETE CASCADE;
alter table public.mvp_votes add constraint mvp_votes_voter_id_fkey FOREIGN KEY (voter_id) REFERENCES public.group_members(id) ON DELETE CASCADE;
alter table public.player_links add constraint player_links_group_id_fkey FOREIGN KEY (group_id) REFERENCES public.groups(id) ON DELETE CASCADE;
alter table public.player_links add constraint player_links_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.group_members(id) ON DELETE CASCADE;
alter table public.profiles add constraint profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.push_subscriptions add constraint push_subscriptions_group_id_fkey FOREIGN KEY (group_id) REFERENCES public.groups(id) ON DELETE CASCADE;
alter table public.push_subscriptions add constraint push_subscriptions_profile_id_fkey FOREIGN KEY (profile_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
alter table public.recurring_expenses add constraint recurring_expenses_custom_category_id_fkey FOREIGN KEY (custom_category_id) REFERENCES public.custom_expense_categories(id) ON DELETE SET NULL;
alter table public.recurring_expenses add constraint recurring_expenses_group_id_fkey FOREIGN KEY (group_id) REFERENCES public.groups(id) ON DELETE CASCADE;
alter table public.revenues add constraint revenues_group_id_fkey FOREIGN KEY (group_id) REFERENCES public.groups(id) ON DELETE CASCADE;
alter table public.team_members add constraint team_members_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.group_members(id) ON DELETE CASCADE;
alter table public.team_members add constraint team_members_team_id_fkey FOREIGN KEY (team_id) REFERENCES public.teams(id) ON DELETE CASCADE;
alter table public.teams add constraint teams_group_id_fkey FOREIGN KEY (group_id) REFERENCES public.groups(id) ON DELETE CASCADE;
alter table public.tournament_teams add constraint tournament_teams_team_id_fkey FOREIGN KEY (team_id) REFERENCES public.teams(id) ON DELETE CASCADE;
alter table public.tournament_teams add constraint tournament_teams_tournament_id_fkey FOREIGN KEY (tournament_id) REFERENCES public.tournaments(id) ON DELETE CASCADE;
alter table public.tournaments add constraint tournaments_group_id_fkey FOREIGN KEY (group_id) REFERENCES public.groups(id) ON DELETE CASCADE;

CREATE INDEX idx_announcements_group ON public.announcements USING btree (group_id, created_at DESC);
CREATE INDEX idx_audit_logs_entity ON public.audit_logs USING btree (entity_type, entity_id);
CREATE INDEX idx_audit_logs_group ON public.audit_logs USING btree (group_id, created_at DESC);
CREATE INDEX idx_expenses_group ON public.expenses USING btree (group_id);
CREATE INDEX idx_group_invites_token ON public.group_invites USING btree (token);
CREATE INDEX idx_group_members_group ON public.group_members USING btree (group_id);
CREATE INDEX idx_group_members_team_id ON public.group_members USING btree (team_id);
CREATE INDEX idx_groups_slug ON public.groups USING btree (public_slug);
CREATE INDEX idx_guest_players_group ON public.guest_players USING btree (group_id);
CREATE INDEX idx_match_attendance_match ON public.match_attendance USING btree (match_id);
CREATE INDEX idx_match_confirmations_match ON public.match_confirmations USING btree (match_id);
CREATE INDEX idx_matches_group_date ON public.matches USING btree (group_id, match_date DESC);
CREATE INDEX idx_matches_tournament_id ON public.matches USING btree (tournament_id);
CREATE INDEX idx_monthly_fees_group ON public.monthly_fees USING btree (group_id);
CREATE INDEX idx_monthly_fees_member ON public.monthly_fees USING btree (member_id);
CREATE INDEX idx_monthly_fees_month ON public.monthly_fees USING btree (reference_month);
CREATE UNIQUE INDEX idx_monthly_fees_unique ON public.monthly_fees USING btree (group_id, member_id, reference_month);
CREATE INDEX idx_revenues_group_date ON public.revenues USING btree (group_id, revenue_date);
CREATE INDEX idx_team_members_member_id ON public.team_members USING btree (member_id);
CREATE INDEX idx_team_members_team_id ON public.team_members USING btree (team_id);
CREATE INDEX idx_teams_group_id ON public.teams USING btree (group_id);
CREATE INDEX idx_tournament_teams_team ON public.tournament_teams USING btree (team_id);
CREATE INDEX idx_tournament_teams_tournament ON public.tournament_teams USING btree (tournament_id);
CREATE INDEX idx_tournaments_group_id ON public.tournaments USING btree (group_id);

CREATE OR REPLACE FUNCTION public.accept_invite(p_token text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v public.group_invites; uname text;
begin
  if auth.uid() is null then raise exception 'login necessário'; end if;
  select * into v from public.group_invites where token = p_token for update;
  if not found or v.expires_at < now() or v.uses >= v.max_uses then raise exception 'convite inválido'; end if;
  if exists(select 1 from public.group_members where group_id = v.group_id and profile_id = auth.uid() and status = 'active') then
    return v.group_id;
  end if;
  select coalesce(nullif(full_name, ''), 'Membro') into uname from public.profiles where id = auth.uid();
  insert into public.group_members (group_id, profile_id, name, role, member_type)
    values (v.group_id, auth.uid(), coalesce(uname, 'Membro'), 'member', 'mensalista');
  update public.group_invites set uses = uses + 1 where id = v.id;
  return v.group_id;
end $function$
;

CREATE OR REPLACE FUNCTION public.check_cron_secret(p text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'vault'
AS $function$
  select coalesce(p, '') <> '' and exists (
    select 1 from vault.decrypted_secrets where name = 'peladeiro_cron_secret' and decrypted_secret = p);
$function$
;

CREATE OR REPLACE FUNCTION public.generate_slug()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.public_slug IS NULL THEN
    NEW.public_slug := LOWER(REPLACE(NEW.name, ' ', '-')) || '-' || SUBSTR(NEW.id::TEXT, 1, 8);
  END IF;
  RETURN NEW;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.get_invite(p_token text)
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v public.group_invites; g public.groups; member boolean := false;
begin
  select * into v from public.group_invites where token = p_token;
  if not found then return json_build_object('status', 'invalid'); end if;
  if v.expires_at < now() then return json_build_object('status', 'expired'); end if;
  if v.uses >= v.max_uses then return json_build_object('status', 'full'); end if;
  select * into g from public.groups where id = v.group_id;
  if auth.uid() is not null then
    select exists(select 1 from public.group_members where group_id = v.group_id and profile_id = auth.uid() and status = 'active') into member;
  end if;
  return json_build_object('status', case when member then 'member' else 'valid' end,
    'group_id', g.id, 'group_name', g.name, 'description', g.description);
end $function$
;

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
$function$
;

CREATE OR REPLACE FUNCTION public.get_public_group_name(p_slug text)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select name from public.groups where public_slug = p_slug
$function$
;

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
$function$
;

CREATE OR REPLACE FUNCTION public.guard_closed_month()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  col text := case tg_table_name
    when 'monthly_fees' then 'reference_month'
    when 'expenses' then 'expense_date'
    when 'guest_players' then 'match_date'
    when 'revenues' then 'revenue_date' end;
  r jsonb;
  m text;
begin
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
end $function$
;

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', ''));
  RETURN NEW;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.is_group_admin(gid uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM groups WHERE id = gid AND created_by = auth.uid()
  ) OR EXISTS (
    SELECT 1 FROM group_members 
    WHERE group_id = gid AND profile_id = auth.uid() AND role IN ('admin', 'treasurer')
  );
$function$
;

CREATE OR REPLACE FUNCTION public.is_group_creator(gid uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM groups 
    WHERE id = gid AND created_by = auth.uid()
  );
$function$
;

CREATE OR REPLACE FUNCTION public.is_group_member(gid uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM group_members 
    WHERE group_id = gid 
      AND profile_id = auth.uid() 
      AND status = 'active'
  );
$function$
;

CREATE OR REPLACE FUNCTION public.is_group_public(gid uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM groups WHERE id = gid AND public_slug IS NOT NULL
  );
$function$
;

CREATE OR REPLACE FUNCTION public.is_master_user()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT COALESCE(
    (SELECT is_master FROM public.profiles WHERE id = auth.uid()),
    false
  );
$function$
;

CREATE OR REPLACE FUNCTION public.mark_overdue_fees()
 RETURNS integer
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with u as (
    update monthly_fees f set status = 'overdue'
    where f.status = 'pending' and f.due_date < current_date
      and not exists (select 1 from closed_months c where c.group_id = f.group_id and c.month = f.reference_month)
    returning 1)
  select count(*)::int from u;
$function$
;

CREATE OR REPLACE FUNCTION public.player_link_token(p_member uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare gid uuid; tok text;
begin
  select group_id into gid from public.group_members where id = p_member;
  if gid is null or not (public.is_group_admin(gid) or public.is_master_user()) then raise exception 'sem permissão'; end if;
  insert into public.player_links (member_id, group_id) values (p_member, gid) on conflict (member_id) do nothing;
  select token into tok from public.player_links where member_id = p_member;
  return tok;
end $function$
;

CREATE OR REPLACE FUNCTION public.set_player_phone(p_token text, p_phone text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare mid uuid; gid uuid; digits text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
begin
  if length(digits) < 10 or length(digits) > 13 then raise exception 'telefone inválido'; end if;
  select l.member_id, l.group_id into mid, gid from public.player_links l
    join public.group_members m on m.id = l.member_id where l.token = p_token and m.status = 'active';
  if mid is null then raise exception 'link inválido'; end if;
  update public.group_members set phone = digits where id = mid;
  insert into public.audit_logs (group_id, user_name, action, entity_type, entity_id, details)
    values (gid, 'Jogador (pelo link)', 'player_phone_set', 'group_member', mid, '{}'::jsonb);
  return true;
end $function$
;

CREATE OR REPLACE FUNCTION public.update_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$function$
;

CREATE TRIGGER guard_closed_month BEFORE INSERT OR DELETE OR UPDATE ON public.expenses FOR EACH ROW EXECUTE FUNCTION public.guard_closed_month();
CREATE TRIGGER before_group_insert BEFORE INSERT ON public.groups FOR EACH ROW EXECUTE FUNCTION public.generate_slug();
CREATE TRIGGER update_groups_updated_at BEFORE UPDATE ON public.groups FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER guard_closed_month BEFORE INSERT OR DELETE OR UPDATE ON public.guest_players FOR EACH ROW EXECUTE FUNCTION public.guard_closed_month();
CREATE TRIGGER update_matches_updated_at BEFORE UPDATE ON public.matches FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER guard_closed_month BEFORE INSERT OR DELETE OR UPDATE ON public.monthly_fees FOR EACH ROW EXECUTE FUNCTION public.guard_closed_month();
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER guard_closed_month BEFORE INSERT OR DELETE OR UPDATE ON public.revenues FOR EACH ROW EXECUTE FUNCTION public.guard_closed_month();
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

alter table public.announcements enable row level security;
alter table public.audit_logs enable row level security;
alter table public.closed_months enable row level security;
alter table public.custom_expense_categories enable row level security;
alter table public.expenses enable row level security;
alter table public.group_invites enable row level security;
alter table public.group_members enable row level security;
alter table public.group_prices enable row level security;
alter table public.groups enable row level security;
alter table public.guest_players enable row level security;
alter table public.match_attendance enable row level security;
alter table public.match_confirmations enable row level security;
alter table public.match_photos enable row level security;
alter table public.match_stats enable row level security;
alter table public.matches enable row level security;
alter table public.monthly_fees enable row level security;
alter table public.mvp_votes enable row level security;
alter table public.player_links enable row level security;
alter table public.profiles enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.recurring_expenses enable row level security;
alter table public.revenues enable row level security;
alter table public.team_members enable row level security;
alter table public.teams enable row level security;
alter table public.tournament_teams enable row level security;
alter table public.tournaments enable row level security;
create policy announcements_delete on public.announcements as permissive for DELETE to public using (public.is_group_admin(group_id));
create policy announcements_insert on public.announcements as permissive for INSERT to public with check (public.is_group_admin(group_id));
create policy announcements_select on public.announcements as permissive for SELECT to public using ((public.is_group_member(group_id) OR public.is_group_public(group_id)));
create policy announcements_update on public.announcements as permissive for UPDATE to public using (public.is_group_admin(group_id));
create policy audit_logs_insert on public.audit_logs as permissive for INSERT to public with check (public.is_group_member(group_id));
create policy audit_logs_select on public.audit_logs as permissive for SELECT to public using ((public.is_group_member(group_id) OR public.is_master_user()));
create policy closed_months_manage on public.closed_months as permissive for ALL to public using ((public.is_group_admin(group_id) OR public.is_master_user())) with check ((public.is_group_admin(group_id) OR public.is_master_user()));
create policy closed_months_select on public.closed_months as permissive for SELECT to public using ((public.is_group_member(group_id) OR public.is_group_admin(group_id) OR public.is_master_user()));
create policy categories_manage on public.custom_expense_categories as permissive for ALL to public using (public.is_group_admin(group_id));
create policy categories_select on public.custom_expense_categories as permissive for SELECT to public using (public.is_group_member(group_id));
create policy expenses_delete on public.expenses as permissive for DELETE to public using ((public.is_group_admin(group_id) OR public.is_master_user()));
create policy expenses_insert on public.expenses as permissive for INSERT to public with check ((public.is_group_admin(group_id) OR public.is_master_user()));
create policy expenses_select on public.expenses as permissive for SELECT to public using ((public.is_group_member(group_id) OR public.is_master_user()));
create policy expenses_update on public.expenses as permissive for UPDATE to public using ((public.is_group_admin(group_id) OR public.is_master_user()));
create policy invites_delete on public.group_invites as permissive for DELETE to public using (public.is_group_admin(group_id));
create policy invites_insert on public.group_invites as permissive for INSERT to public with check (public.is_group_admin(group_id));
create policy invites_select on public.group_invites as permissive for SELECT to public using (public.is_group_admin(group_id));
create policy group_members_delete on public.group_members as permissive for DELETE to public using ((public.is_group_admin(group_id) OR public.is_master_user()));
create policy group_members_insert on public.group_members as permissive for INSERT to public with check ((public.is_group_admin(group_id) OR public.is_master_user()));
create policy group_members_select on public.group_members as permissive for SELECT to public using ((public.is_group_member(group_id) OR public.is_master_user()));
create policy group_members_self_join on public.group_members as permissive for INSERT to public with check (((profile_id = auth.uid()) AND (role = 'member'::text) AND (EXISTS ( SELECT 1
   FROM public.group_invites
  WHERE ((group_invites.group_id = group_members.group_id) AND (group_invites.expires_at > now()) AND (group_invites.uses < group_invites.max_uses))))));
create policy group_members_update on public.group_members as permissive for UPDATE to public using ((public.is_group_admin(group_id) OR public.is_master_user()));
create policy group_prices_manage on public.group_prices as permissive for ALL to public using ((public.is_group_admin(group_id) OR public.is_master_user())) with check ((public.is_group_admin(group_id) OR public.is_master_user()));
create policy group_prices_select on public.group_prices as permissive for SELECT to public using ((public.is_group_member(group_id) OR public.is_group_admin(group_id) OR public.is_master_user()));
create policy groups_delete on public.groups as permissive for DELETE to public using (((created_by = auth.uid()) OR public.is_master_user()));
create policy groups_insert on public.groups as permissive for INSERT to public with check ((auth.uid() = created_by));
create policy groups_select on public.groups as permissive for SELECT to public using (((created_by = auth.uid()) OR public.is_group_member(id) OR public.is_master_user()));
create policy groups_update on public.groups as permissive for UPDATE to public using (((created_by = auth.uid()) OR public.is_group_admin(id) OR public.is_master_user()));
create policy guest_players_delete on public.guest_players as permissive for DELETE to public using ((public.is_group_admin(group_id) OR public.is_master_user()));
create policy guest_players_insert on public.guest_players as permissive for INSERT to public with check ((public.is_group_admin(group_id) OR public.is_master_user()));
create policy guest_players_select on public.guest_players as permissive for SELECT to public using ((public.is_group_member(group_id) OR public.is_master_user()));
create policy guest_players_update on public.guest_players as permissive for UPDATE to public using ((public.is_group_admin(group_id) OR public.is_master_user()));
create policy match_attendance_delete on public.match_attendance as permissive for DELETE to public using ((EXISTS ( SELECT 1
   FROM public.matches m
  WHERE ((m.id = match_attendance.match_id) AND public.is_group_admin(m.group_id)))));
create policy match_attendance_insert on public.match_attendance as permissive for INSERT to public with check ((EXISTS ( SELECT 1
   FROM public.matches m
  WHERE ((m.id = match_attendance.match_id) AND public.is_group_admin(m.group_id)))));
create policy match_attendance_select on public.match_attendance as permissive for SELECT to public using ((EXISTS ( SELECT 1
   FROM public.matches m
  WHERE ((m.id = match_attendance.match_id) AND public.is_group_member(m.group_id)))));
create policy match_attendance_update on public.match_attendance as permissive for UPDATE to public using ((EXISTS ( SELECT 1
   FROM public.matches m
  WHERE ((m.id = match_attendance.match_id) AND public.is_group_admin(m.group_id)))));
create policy match_confirmations_delete on public.match_confirmations as permissive for DELETE to public using ((EXISTS ( SELECT 1
   FROM (public.matches m
     JOIN public.group_members gm ON (((gm.group_id = m.group_id) AND (gm.profile_id = auth.uid()) AND (gm.status = 'active'::text))))
  WHERE ((m.id = match_confirmations.match_id) AND ((match_confirmations.member_id = gm.id) OR (gm.role = ANY (ARRAY['admin'::text, 'treasurer'::text])))))));
create policy match_confirmations_insert on public.match_confirmations as permissive for INSERT to public with check ((EXISTS ( SELECT 1
   FROM public.matches m
  WHERE ((m.id = match_confirmations.match_id) AND public.is_group_member(m.group_id)))));
create policy match_confirmations_select on public.match_confirmations as permissive for SELECT to public using ((EXISTS ( SELECT 1
   FROM public.matches m
  WHERE ((m.id = match_confirmations.match_id) AND public.is_group_member(m.group_id)))));
create policy match_confirmations_update on public.match_confirmations as permissive for UPDATE to public using ((EXISTS ( SELECT 1
   FROM (public.matches m
     JOIN public.group_members gm ON (((gm.group_id = m.group_id) AND (gm.profile_id = auth.uid()) AND (gm.status = 'active'::text))))
  WHERE ((m.id = match_confirmations.match_id) AND ((match_confirmations.member_id = gm.id) OR (gm.role = ANY (ARRAY['admin'::text, 'treasurer'::text])))))));
create policy match_photos_delete on public.match_photos as permissive for DELETE to public using ((public.is_group_member(group_id) OR public.is_master_user()));
create policy match_photos_insert on public.match_photos as permissive for INSERT to public with check ((public.is_group_member(group_id) OR public.is_master_user()));
create policy match_photos_select on public.match_photos as permissive for SELECT to public using ((public.is_group_member(group_id) OR public.is_master_user()));
create policy match_stats_delete on public.match_stats as permissive for DELETE to public using ((public.is_group_member(group_id) OR public.is_master_user()));
create policy match_stats_insert on public.match_stats as permissive for INSERT to public with check ((public.is_group_member(group_id) OR public.is_master_user()));
create policy match_stats_select on public.match_stats as permissive for SELECT to public using ((public.is_group_member(group_id) OR public.is_master_user()));
create policy match_stats_update on public.match_stats as permissive for UPDATE to public using ((public.is_group_member(group_id) OR public.is_master_user()));
create policy matches_delete on public.matches as permissive for DELETE to public using ((public.is_group_member(group_id) OR public.is_master_user()));
create policy matches_insert on public.matches as permissive for INSERT to public with check ((public.is_group_member(group_id) OR public.is_master_user()));
create policy matches_select on public.matches as permissive for SELECT to public using ((public.is_group_member(group_id) OR public.is_master_user()));
create policy matches_update on public.matches as permissive for UPDATE to public using ((public.is_group_member(group_id) OR public.is_master_user()));
create policy monthly_fees_delete on public.monthly_fees as permissive for DELETE to public using ((public.is_group_admin(group_id) OR public.is_master_user()));
create policy monthly_fees_insert on public.monthly_fees as permissive for INSERT to public with check ((public.is_group_admin(group_id) OR public.is_master_user()));
create policy monthly_fees_select on public.monthly_fees as permissive for SELECT to public using ((public.is_group_member(group_id) OR public.is_master_user()));
create policy monthly_fees_update on public.monthly_fees as permissive for UPDATE to public using ((public.is_group_admin(group_id) OR public.is_master_user()));
create policy mvp_votes_delete on public.mvp_votes as permissive for DELETE to public using ((public.is_group_member(group_id) OR public.is_master_user()));
create policy mvp_votes_insert on public.mvp_votes as permissive for INSERT to public with check ((public.is_group_member(group_id) OR public.is_master_user()));
create policy mvp_votes_select on public.mvp_votes as permissive for SELECT to public using ((public.is_group_member(group_id) OR public.is_master_user()));
create policy player_links_admin on public.player_links as permissive for ALL to public using ((public.is_group_admin(group_id) OR public.is_master_user())) with check ((public.is_group_admin(group_id) OR public.is_master_user()));
create policy "Users can update own profile" on public.profiles as permissive for UPDATE to public using ((auth.uid() = id));
create policy "Users can view own profile" on public.profiles as permissive for SELECT to public using ((auth.uid() = id));
create policy profiles_select on public.profiles as permissive for SELECT to public using (((id = auth.uid()) OR public.is_master_user()));
create policy push_subs_delete on public.push_subscriptions as permissive for DELETE to public using ((profile_id = auth.uid()));
create policy push_subs_insert on public.push_subscriptions as permissive for INSERT to public with check ((profile_id = auth.uid()));
create policy push_subs_select on public.push_subscriptions as permissive for SELECT to public using (((profile_id = auth.uid()) OR public.is_master_user()));
create policy recurring_manage on public.recurring_expenses as permissive for ALL to public using ((public.is_group_admin(group_id) OR public.is_master_user())) with check ((public.is_group_admin(group_id) OR public.is_master_user()));
create policy recurring_select on public.recurring_expenses as permissive for SELECT to public using (public.is_group_member(group_id));
create policy revenues_delete on public.revenues as permissive for DELETE to public using ((public.is_group_admin(group_id) OR public.is_master_user()));
create policy revenues_insert on public.revenues as permissive for INSERT to public with check ((public.is_group_admin(group_id) OR public.is_master_user()));
create policy revenues_select on public.revenues as permissive for SELECT to public using ((public.is_group_member(group_id) OR public.is_master_user()));
create policy revenues_update on public.revenues as permissive for UPDATE to public using ((public.is_group_admin(group_id) OR public.is_master_user()));
create policy team_members_delete on public.team_members as permissive for DELETE to public using (((EXISTS ( SELECT 1
   FROM (public.teams t
     JOIN public.group_members gm ON ((gm.group_id = t.group_id)))
  WHERE ((t.id = team_members.team_id) AND (gm.profile_id = auth.uid()) AND (gm.role = ANY (ARRAY['admin'::text, 'treasurer'::text]))))) OR (EXISTS ( SELECT 1
   FROM (public.teams t
     JOIN public.groups g ON ((g.id = t.group_id)))
  WHERE ((t.id = team_members.team_id) AND (g.created_by = auth.uid()))))));
create policy team_members_insert on public.team_members as permissive for INSERT to public with check (((EXISTS ( SELECT 1
   FROM (public.teams t
     JOIN public.group_members gm ON ((gm.group_id = t.group_id)))
  WHERE ((t.id = team_members.team_id) AND (gm.profile_id = auth.uid()) AND (gm.role = ANY (ARRAY['admin'::text, 'treasurer'::text]))))) OR (EXISTS ( SELECT 1
   FROM (public.teams t
     JOIN public.groups g ON ((g.id = t.group_id)))
  WHERE ((t.id = team_members.team_id) AND (g.created_by = auth.uid()))))));
create policy team_members_select on public.team_members as permissive for SELECT to public using (((EXISTS ( SELECT 1
   FROM (public.teams t
     JOIN public.group_members gm ON ((gm.group_id = t.group_id)))
  WHERE ((t.id = team_members.team_id) AND (gm.profile_id = auth.uid())))) OR (EXISTS ( SELECT 1
   FROM (public.teams t
     JOIN public.groups g ON ((g.id = t.group_id)))
  WHERE ((t.id = team_members.team_id) AND (g.created_by = auth.uid()))))));
create policy teams_delete on public.teams as permissive for DELETE to public using ((public.is_group_member(group_id) OR public.is_master_user()));
create policy teams_insert on public.teams as permissive for INSERT to public with check ((public.is_group_member(group_id) OR public.is_master_user()));
create policy teams_select on public.teams as permissive for SELECT to public using ((public.is_group_member(group_id) OR public.is_master_user()));
create policy teams_update on public.teams as permissive for UPDATE to public using ((public.is_group_member(group_id) OR public.is_master_user()));
create policy tournament_teams_delete on public.tournament_teams as permissive for DELETE to public using (((EXISTS ( SELECT 1
   FROM (public.tournaments t
     JOIN public.group_members gm ON ((gm.group_id = t.group_id)))
  WHERE ((t.id = tournament_teams.tournament_id) AND (gm.profile_id = auth.uid()) AND (gm.role = ANY (ARRAY['admin'::text, 'treasurer'::text]))))) OR (EXISTS ( SELECT 1
   FROM (public.tournaments t
     JOIN public.groups g ON ((g.id = t.group_id)))
  WHERE ((t.id = tournament_teams.tournament_id) AND (g.created_by = auth.uid()))))));
create policy tournament_teams_insert on public.tournament_teams as permissive for INSERT to public with check (((EXISTS ( SELECT 1
   FROM (public.tournaments t
     JOIN public.group_members gm ON ((gm.group_id = t.group_id)))
  WHERE ((t.id = tournament_teams.tournament_id) AND (gm.profile_id = auth.uid()) AND (gm.role = ANY (ARRAY['admin'::text, 'treasurer'::text]))))) OR (EXISTS ( SELECT 1
   FROM (public.tournaments t
     JOIN public.groups g ON ((g.id = t.group_id)))
  WHERE ((t.id = tournament_teams.tournament_id) AND (g.created_by = auth.uid()))))));
create policy tournament_teams_select on public.tournament_teams as permissive for SELECT to public using (((EXISTS ( SELECT 1
   FROM (public.tournaments t
     JOIN public.group_members gm ON ((gm.group_id = t.group_id)))
  WHERE ((t.id = tournament_teams.tournament_id) AND (gm.profile_id = auth.uid())))) OR (EXISTS ( SELECT 1
   FROM (public.tournaments t
     JOIN public.groups g ON ((g.id = t.group_id)))
  WHERE ((t.id = tournament_teams.tournament_id) AND (g.created_by = auth.uid()))))));
create policy tournaments_delete on public.tournaments as permissive for DELETE to public using ((public.is_group_member(group_id) OR public.is_master_user()));
create policy tournaments_insert on public.tournaments as permissive for INSERT to public with check ((public.is_group_member(group_id) OR public.is_master_user()));
create policy tournaments_select on public.tournaments as permissive for SELECT to public using ((public.is_group_member(group_id) OR public.is_master_user()));
create policy tournaments_update on public.tournaments as permissive for UPDATE to public using ((public.is_group_member(group_id) OR public.is_master_user()));

revoke execute on function public.accept_invite(p_token text) from public, anon, authenticated;
grant execute on function public.accept_invite(p_token text) to authenticated;
revoke execute on function public.check_cron_secret(p text) from public, anon, authenticated;
revoke execute on function public.generate_slug() from public, anon, authenticated;
grant execute on function public.generate_slug() to anon;
grant execute on function public.generate_slug() to authenticated;
revoke execute on function public.get_invite(p_token text) from public, anon, authenticated;
grant execute on function public.get_invite(p_token text) to anon;
grant execute on function public.get_invite(p_token text) to authenticated;
revoke execute on function public.get_player_status(p_token text) from public, anon, authenticated;
grant execute on function public.get_player_status(p_token text) to anon;
grant execute on function public.get_player_status(p_token text) to authenticated;
revoke execute on function public.get_public_group_name(p_slug text) from public, anon, authenticated;
grant execute on function public.get_public_group_name(p_slug text) to anon;
grant execute on function public.get_public_group_name(p_slug text) to authenticated;
revoke execute on function public.get_public_report(p_slug text) from public, anon, authenticated;
grant execute on function public.get_public_report(p_slug text) to anon;
grant execute on function public.get_public_report(p_slug text) to authenticated;
revoke execute on function public.guard_closed_month() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.is_group_admin(gid uuid) from public, anon, authenticated;
grant execute on function public.is_group_admin(gid uuid) to anon;
grant execute on function public.is_group_admin(gid uuid) to authenticated;
revoke execute on function public.is_group_creator(gid uuid) from public, anon, authenticated;
grant execute on function public.is_group_creator(gid uuid) to anon;
grant execute on function public.is_group_creator(gid uuid) to authenticated;
revoke execute on function public.is_group_member(gid uuid) from public, anon, authenticated;
grant execute on function public.is_group_member(gid uuid) to anon;
grant execute on function public.is_group_member(gid uuid) to authenticated;
revoke execute on function public.is_group_public(gid uuid) from public, anon, authenticated;
grant execute on function public.is_group_public(gid uuid) to anon;
grant execute on function public.is_group_public(gid uuid) to authenticated;
revoke execute on function public.is_master_user() from public, anon, authenticated;
grant execute on function public.is_master_user() to anon;
grant execute on function public.is_master_user() to authenticated;
revoke execute on function public.mark_overdue_fees() from public, anon, authenticated;
revoke execute on function public.player_link_token(p_member uuid) from public, anon, authenticated;
grant execute on function public.player_link_token(p_member uuid) to authenticated;
revoke execute on function public.set_player_phone(p_token text, p_phone text) from public, anon, authenticated;
grant execute on function public.set_player_phone(p_token text, p_phone text) to anon;
grant execute on function public.set_player_phone(p_token text, p_phone text) to authenticated;
revoke execute on function public.update_updated_at() from public, anon, authenticated;
grant execute on function public.update_updated_at() to anon;
grant execute on function public.update_updated_at() to authenticated;
grant execute on function public.handle_new_user() to supabase_auth_admin;
revoke insert, update on public.profiles from anon, authenticated;
grant update (full_name, phone, avatar_url) on public.profiles to authenticated;

insert into storage.buckets (id, name, public) values ('avatars', 'avatars', false) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('receipts', 'receipts', false) on conflict (id) do nothing;

create or replace function public.get_public_scoreboard(p_slug text)
 returns json
 language sql
 stable security definer
 set search_path to 'public'
as $function$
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

revoke execute on function public.get_public_scoreboard(p_slug text) from public, anon, authenticated;
grant execute on function public.get_public_scoreboard(p_slug text) to anon;
grant execute on function public.get_public_scoreboard(p_slug text) to authenticated;

-- 20261221010000_perfil_foto
-- Perfil do usuário: apelido e foto.
alter table public.profiles add column if not exists nickname text
  check (nickname is null or char_length(nickname) <= 30);

-- Fotos de perfil: leitura pública pelo endereço (nome aleatório), gravação só na pasta do próprio usuário.
update storage.buckets
   set public = true,
       file_size_limit = 2097152,
       allowed_mime_types = array['image/jpeg','image/png','image/webp']
 where id = 'avatars';

drop policy if exists "avatars: dono envia" on storage.objects;
create policy "avatars: dono envia" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "avatars: dono troca" on storage.objects;
create policy "avatars: dono troca" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "avatars: dono apaga" on storage.objects;
create policy "avatars: dono apaga" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "avatars: dono lista" on storage.objects;
create policy "avatars: dono lista" on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- Revisão de segurança (20261222140000_seguranca_revisao.sql)

-- 1) "Meu perfil": o app salva o apelido, mas a coluna não estava liberada para edição.
grant update (nickname) on public.profiles to authenticated;

-- 2) Entrar em grupo só com o link do convite (função accept_invite, que confere o código).
--    A regra antiga deixava qualquer conta se inserir num grupo que tivesse um convite ativo,
--    sem ter o link, só sabendo o código do grupo.
drop policy if exists group_members_self_join on public.group_members;

-- 3) Regra repetida (a profiles_select já cobre "ver o próprio perfil").
drop policy if exists "Users can view own profile" on public.profiles;

-- 4) Mesmas regras, calculando o usuário uma vez por consulta (mais rápido).
drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile" on public.profiles for update using ((select auth.uid()) = id);
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select using (id = (select auth.uid()) or public.is_master_user());

drop policy if exists groups_insert on public.groups;
create policy groups_insert on public.groups for insert with check ((select auth.uid()) = created_by);
drop policy if exists groups_select on public.groups;
create policy groups_select on public.groups for select using (created_by = (select auth.uid()) or public.is_group_member(id) or public.is_master_user());
drop policy if exists groups_update on public.groups;
create policy groups_update on public.groups for update using (created_by = (select auth.uid()) or public.is_group_admin(id) or public.is_master_user());
drop policy if exists groups_delete on public.groups;
create policy groups_delete on public.groups for delete using (created_by = (select auth.uid()) or public.is_master_user());

drop policy if exists push_subs_select on public.push_subscriptions;
create policy push_subs_select on public.push_subscriptions for select using (profile_id = (select auth.uid()) or public.is_master_user());
drop policy if exists push_subs_insert on public.push_subscriptions;
create policy push_subs_insert on public.push_subscriptions for insert with check (profile_id = (select auth.uid()));
drop policy if exists push_subs_delete on public.push_subscriptions;
create policy push_subs_delete on public.push_subscriptions for delete using (profile_id = (select auth.uid()));

-- 5) Índices nas ligações usadas pelo app.
create index if not exists idx_group_members_profile_id on public.group_members (profile_id);
create index if not exists idx_group_invites_group_id on public.group_invites (group_id);
create index if not exists idx_player_links_group_id on public.player_links (group_id);
create index if not exists idx_recurring_expenses_group_id on public.recurring_expenses (group_id);
create index if not exists idx_recurring_expenses_custom_category_id on public.recurring_expenses (custom_category_id);
create index if not exists idx_expenses_custom_category_id on public.expenses (custom_category_id);
create index if not exists idx_expenses_paid_by_member_id on public.expenses (paid_by_member_id);
create index if not exists idx_groups_created_by on public.groups (created_by);

-- 6) Ninguém de fora apaga tabelas inteiras (TRUNCATE ignora as regras de linha).
do $$
declare t record;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('revoke truncate on public.%I from anon, authenticated', t.tablename);
  end loop;
end $$;

-- 7) Bucket do presente (fora do PeladeiroPro): visitante não envia nem troca arquivos.
drop policy if exists "anon upload presente-gi" on storage.objects;
drop policy if exists "anon update presente-gi" on storage.objects;

-- Limpeza do controle de jogos (20261222160000_limpeza_jogos.sql)
alter table public.guest_players drop column if exists match_id;
alter table public.group_members drop column if exists team_id;
drop table if exists public.match_attendance, public.match_confirmations, public.match_photos,
  public.match_stats, public.mvp_votes, public.team_members, public.tournament_teams,
  public.matches, public.teams, public.tournaments cascade;
-- Avisos e notificações push nunca foram usados.
drop table if exists public.announcements, public.push_subscriptions cascade;

-- Assinaturas (20261222170000_assinaturas.sql)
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
-- Placar e ranking públicos: só mensalistas (avulsos e isentos ficam de fora).
create or replace function public.get_public_scoreboard(p_slug text)
 returns json language sql stable security definer set search_path to 'public'
as $function$
  with g as (select id, name, crest from public.groups where public_slug = p_slug limit 1),
  m as (
    select gm.id, trim(gm.name) as name, gm.avatar, row_number() over (order by gm.name, gm.id) as k
    from public.group_members gm join g on g.id = gm.group_id
    where gm.member_type = 'mensalista'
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
