-- Avatar 3D personalizado do jogador (opcional). Sem valor, o app escolhe um pelo nome.
alter table public.group_members
  add column if not exists avatar smallint check (avatar between 1 and 99);
comment on column public.group_members.avatar is 'Número do avatar 3D em /avatars (17 em diante são personalizados).';
