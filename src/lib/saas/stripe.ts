import Stripe from 'stripe'
import { createClient as createSupabase } from '@supabase/supabase-js'

// Cobrança da assinatura pela Stripe. Só roda no servidor.
// Tudo que vem do navegador ou do webhook é conferido na própria Stripe antes de gravar.

export type Plan = 'mensal' | 'anual'

let client: Stripe | null = null

export function stripeReady(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY && process.env.BILLING_SYNC_SECRET)
}

export function stripeMode(): 'live' | 'test' | null {
  const k = process.env.STRIPE_SECRET_KEY ?? ''
  if (!k) return null
  return k.startsWith('sk_live') || k.startsWith('rk_live') ? 'live' : 'test'
}

export function getStripe(): Stripe {
  if (client) return client
  const key = process.env.STRIPE_SECRET_KEY
  if (!key) throw new Error('Stripe não configurada')
  // STRIPE_API_BASE só existe nos testes automáticos (Stripe falsa local).
  const base = process.env.STRIPE_API_BASE ? new URL(process.env.STRIPE_API_BASE) : null
  client = new Stripe(key, {
    maxNetworkRetries: 2,
    timeout: 20000,
    appInfo: { name: 'PeladeiroPro' },
    ...(base ? { host: base.hostname, port: base.port, protocol: base.protocol.replace(':', '') as 'http' | 'https' } : {}),
  })
  return client
}

function supabaseAnon() {
  return createSupabase(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

const idOf = (v: string | { id: string } | null | undefined) => (typeof v === 'string' ? v : v?.id ?? null)

function planOf(sub: Stripe.Subscription): Plan {
  const m = sub.metadata?.plan
  if (m === 'mensal' || m === 'anual') return m
  return sub.items.data[0]?.price?.recurring?.interval === 'year' ? 'anual' : 'mensal'
}

function periodEnd(sub: Stripe.Subscription): Date {
  if (sub.status === 'trialing' && sub.trial_end) return new Date(sub.trial_end * 1000)
  const ends = sub.items.data.map(i => i.current_period_end).filter(Boolean)
  return new Date((ends.length ? Math.min(...ends) : Math.floor(Date.now() / 1000)) * 1000)
}

function methodOf(sub: Stripe.Subscription): string | null {
  const pm = sub.default_payment_method
  if (pm && typeof pm !== 'string') return pm.type ?? null
  return null
}

/** Lê a assinatura na Stripe (fonte da verdade) e grava o estado no banco. */
export async function syncSubscription(subscriptionId: string, invoice?: Stripe.Invoice | null) {
  const stripe = getStripe()
  const sub = await stripe.subscriptions.retrieve(subscriptionId, { expand: ['default_payment_method'] })
  const groupId = sub.metadata?.group_id
  if (!groupId) return { skipped: 'sem grupo' as const }
  const paid = invoice && invoice.status === 'paid' && invoice.amount_paid > 0
  const { data, error } = await supabaseAnon().rpc('billing_apply_stripe', {
    p_secret: process.env.BILLING_SYNC_SECRET,
    p_group: groupId,
    p_plan: planOf(sub),
    p_stripe_status: sub.status,
    p_period_end: periodEnd(sub).toISOString(),
    p_customer: idOf(sub.customer),
    p_subscription: sub.id,
    p_cancel_at_period_end: Boolean(sub.cancel_at_period_end || sub.cancel_at),
    p_invoice: paid ? invoice!.id : null,
    p_amount: paid ? invoice!.amount_paid / 100 : null,
    p_paid_at: paid && invoice!.status_transitions?.paid_at ? new Date(invoice!.status_transitions.paid_at * 1000).toISOString() : null,
    p_method: paid ? methodOf(sub) : null,
  })
  if (error) throw new Error('Falha ao gravar a assinatura: ' + error.message)
  return { groupId, status: data as string }
}

/** Assinatura de uma fatura (API nova: invoice.parent.subscription_details). */
export function invoiceSubscriptionId(invoice: Stripe.Invoice): string | null {
  return idOf(invoice.parent?.subscription_details?.subscription ?? null)
}
