-- Limpeza: o controle de jogos saiu do PeladeiroPro (os dados foram guardados em backup em 22/12/2026).
alter table public.guest_players drop column if exists match_id;
alter table public.group_members drop column if exists team_id;
drop table if exists public.match_attendance, public.match_confirmations, public.match_photos,
  public.match_stats, public.mvp_votes, public.team_members, public.tournament_teams,
  public.matches, public.teams, public.tournaments cascade;
-- Avisos e notificações push nunca foram usados.
drop table if exists public.announcements, public.push_subscriptions cascade;
