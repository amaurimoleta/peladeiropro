import type { SupabaseClient } from '@supabase/supabase-js'

/** Recorta a foto no centro em quadrado, até 512 px, e converte para WebP. */
export async function shrinkPhoto(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/')) throw new Error('Escolha uma imagem (JPG, PNG ou WebP).')
  const img = await createImageBitmap(file)
  const side = Math.min(img.width, img.height)
  const out = Math.min(512, side)
  const cv = document.createElement('canvas')
  cv.width = out; cv.height = out
  const ctx = cv.getContext('2d')!
  ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, out, out)
  return await new Promise<Blob>((ok, fail) => cv.toBlob(b => (b ? ok(b) : fail(new Error('Não consegui ler a foto'))), 'image/webp', 0.86))
}

/** Envia a foto de um jogador para a pasta do admin no depósito "avatars" e devolve o endereço público. */
export async function uploadMemberPhoto(sb: SupabaseClient, file: File): Promise<string> {
  const { data: { user } } = await sb.auth.getUser()
  if (!user) throw new Error('Entre de novo para enviar a foto.')
  const blob = await shrinkPhoto(file)
  const path = `${user.id}/jogadores/${crypto.randomUUID()}.webp`
  const up = await sb.storage.from('avatars').upload(path, blob, { contentType: 'image/webp', upsert: false })
  if (up.error) throw up.error
  return sb.storage.from('avatars').getPublicUrl(path).data.publicUrl
}

/** Apaga uma foto antiga do depósito, quando ela é da pasta do próprio usuário (senão a regra do depósito recusa em silêncio). */
export async function removeStoredPhoto(sb: SupabaseClient, url: string | null | undefined) {
  const path = url?.split('/storage/v1/object/public/avatars/')[1]
  if (path) await sb.storage.from('avatars').remove([decodeURIComponent(path)])
}
