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
