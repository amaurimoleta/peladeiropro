-- Comprovantes e fotos não são mais usados pelo app: depósitos privados e sem envio/exclusão por usuários.
drop policy if exists receipts_upload on storage.objects;
drop policy if exists receipts_read on storage.objects;
drop policy if exists receipts_delete on storage.objects;
drop policy if exists avatars_upload on storage.objects;
drop policy if exists avatars_read on storage.objects;
drop policy if exists avatars_delete on storage.objects;
update storage.buckets set public = false where id in ('receipts', 'avatars');
