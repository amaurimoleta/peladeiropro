import type { SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2'

// Só o agendamento do banco conhece o segredo (guardado no Vault).
export async function authorized(req: Request, supabase: SupabaseClient): Promise<boolean> {
  const secret = req.headers.get('x-cron-secret') ?? ''
  if (!secret) return false
  const { data, error } = await supabase.rpc('check_cron_secret', { p: secret })
  return !error && data === true
}

export const denied = () =>
  new Response(JSON.stringify({ error: 'não autorizado' }), { status: 401, headers: { 'Content-Type': 'application/json' } })
