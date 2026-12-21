-- Foto de cada jogador, enviada pelo admin no cadastro. Fica no depósito público "avatars",
-- na pasta do admin que enviou (a regra do depósito já só deixa gravar na própria pasta).
alter table public.group_members add column if not exists photo_url text;
comment on column public.group_members.photo_url is 'Foto do jogador (pública, no depósito avatars), enviada pelo admin.';
