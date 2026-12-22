import { stripeMode, stripeReady } from '@/lib/saas/stripe'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from '@/components/fin/icons'
import { createClient } from '@/lib/supabase/server'
import { Logo } from '@/components/shared/logo'
import { AdminPanel, type AdminGroup } from './admin-panel'
import { DEFAULT_SETTINGS, type PlatformSettings, type Subscription } from '@/lib/saas/subscription'

// Painel do dono da plataforma: preços, PIX de recebimento e assinatura de cada grupo.
export default async function AdminPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')
  const { data: profile } = await supabase.from('profiles').select('is_master').eq('id', user.id).single()
  if (profile?.is_master !== true) redirect('/dashboard')

  const [{ data: groups }, { data: subs }, { data: settings }, { data: pays }] = await Promise.all([
    supabase.from('groups').select('id, name, created_by, created_at, group_members(count)').order('created_at', { ascending: false }),
    supabase.from('subscriptions').select('group_id, status, plan, trial_ends_at, current_period_end, notes, provider, stripe_status, cancel_at_period_end'),
    supabase.from('platform_settings').select('monthly_price, yearly_price, trial_days, grace_days, pix_key, pix_key_type, pix_beneficiary_name, support_whatsapp, stripe_enabled').maybeSingle(),
    supabase.from('subscription_payments').select('group_id, amount, paid_at'),
  ])
  const ids = [...new Set((groups ?? []).map(g => g.created_by).filter((x): x is string => !!x))]
  const { data: people } = ids.length ? await supabase.from('profiles').select('id, full_name').in('id', ids) : { data: [] }
  const owner = new Map((people ?? []).map(p => [p.id, p.full_name as string]))
  const subBy = new Map((subs ?? []).map(s => [s.group_id, s as Subscription]))
  const paidBy = new Map<string, number>()
  for (const p of pays ?? []) paidBy.set(p.group_id, (paidBy.get(p.group_id) ?? 0) + Number(p.amount))

  const rows: AdminGroup[] = (groups ?? []).map(g => ({
    id: g.id,
    name: (g.name as string).trim(),
    owner: g.created_by ? owner.get(g.created_by) ?? '—' : '—',
    createdAt: g.created_at as string,
    players: (g.group_members as { count: number }[] | null)?.[0]?.count ?? 0,
    sub: subBy.get(g.id) ?? null,
    paidTotal: paidBy.get(g.id) ?? 0,
  }))
  const s: PlatformSettings = settings
    ? { ...DEFAULT_SETTINGS, ...settings, monthly_price: Number(settings.monthly_price), yearly_price: Number(settings.yearly_price) }
    : DEFAULT_SETTINGS

  return (
    <div className="min-h-dvh bg-background">
      <header className="gradient-brand text-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-2 px-4">
          <Logo size="sm" variant="white" />
          <Link href="/dashboard" className="inline-flex min-h-11 items-center gap-1.5 px-2 text-sm font-semibold text-white/80 hover:text-white"><ArrowLeft className="size-4" />Grupos</Link>
        </div>
        <div className="mx-auto max-w-5xl px-4 pb-8 pt-2">
          <p className="text-base text-white/75">Master</p>
          <h1 className="font-heading text-2xl font-extrabold leading-tight tracking-tight">Painel da plataforma</h1>
          <p className="mt-1 text-base text-white/75">Assinaturas dos grupos, preços e como você recebe.</p>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">
        <AdminPanel groups={rows} settings={s} stripe={{ ready: stripeReady(), mode: stripeMode() }} />
      </main>
    </div>
  )
}
