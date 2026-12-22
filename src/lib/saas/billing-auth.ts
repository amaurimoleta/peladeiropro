import { createClient } from '@/lib/supabase/server'

// Quem pode mexer na assinatura de um grupo: administrador ou tesoureiro do grupo, ou o master.
export async function groupBillingAccess(groupId: unknown) {
  if (typeof groupId !== 'string' || !/^[0-9a-f-]{36}$/i.test(groupId)) return { error: 'Grupo inválido.', status: 400 } as const
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Faça login de novo.', status: 401 } as const
  const [{ data: member }, { data: profile }] = await Promise.all([
    supabase.from('group_members').select('role').eq('group_id', groupId).eq('profile_id', user.id).eq('status', 'active').maybeSingle(),
    supabase.from('profiles').select('is_master').eq('id', user.id).single(),
  ])
  const ok = profile?.is_master === true || member?.role === 'admin' || member?.role === 'treasurer'
  if (!ok) return { error: 'Só quem administra o grupo pode cuidar da assinatura.', status: 403 } as const
  return { supabase, user, isMaster: profile?.is_master === true } as const
}

export const jsonError = (error: string, status: number) => Response.json({ error }, { status })

/** Recusa pedidos vindos de outro site (o navegador sempre manda Origin em POST). */
export function crossSite(request: Request): boolean {
  const origin = request.headers.get('origin')
  if (!origin) return false
  try { return new URL(origin).host !== new URL(request.url).host } catch { return true }
}
