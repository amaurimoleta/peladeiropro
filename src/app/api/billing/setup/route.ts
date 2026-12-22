import type { NextRequest } from 'next/server'
import type Stripe from 'stripe'
import { createClient } from '@/lib/supabase/server'
import { getStripe, stripeMode, stripeReady } from '@/lib/saas/stripe'
import { crossSite, jsonError } from '@/lib/saas/billing-auth'

const EVENTS: Stripe.WebhookEndpointCreateParams.EnabledEvent[] = [
  'checkout.session.completed', 'checkout.session.async_payment_succeeded', 'checkout.session.async_payment_failed',
  'customer.subscription.created', 'customer.subscription.updated', 'customer.subscription.deleted',
  'invoice.paid', 'invoice.payment_failed', 'invoice.payment_action_required',
]

async function requireMaster() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const { data: p } = await supabase.from('profiles').select('is_master').eq('id', user.id).single()
  return p?.is_master === true ? supabase : null
}

// Situação da Stripe para o painel do master.
export async function GET() {
  const supabase = await requireMaster()
  if (!supabase) return jsonError('Só o master.', 403)
  const { data: s } = await supabase.from('platform_settings').select('stripe_enabled').single()
  return Response.json({ ready: stripeReady(), mode: stripeMode(), enabled: s?.stripe_enabled === true })
}

// Master liga ou desliga o pagamento automático. Ao ligar: cadastra o webhook
// e o portal do cliente na Stripe (se ainda não existirem).
export async function POST(request: NextRequest) {
  if (crossSite(request)) return jsonError('Origem não permitida.', 403)
  const supabase = await requireMaster()
  if (!supabase) return jsonError('Só o master.', 403)
  const body = await request.json().catch(() => ({}))
  const enable = body.enable !== false
  if (enable && !stripeReady()) return jsonError('Faltam as chaves da Stripe no servidor.', 503)
  try {
    if (enable) {
      const stripe = getStripe()
      const url = `${request.nextUrl.origin}/api/stripe/webhook`
      const hooks = await stripe.webhookEndpoints.list({ limit: 100 })
      const hook = hooks.data.find(h => h.url === url)
      if (!hook) await stripe.webhookEndpoints.create({ url, enabled_events: EVENTS, description: 'PeladeiroPro · assinaturas' })
      else if (hook.status !== 'enabled' || EVENTS.some(e => !hook.enabled_events.includes(e))) {
        await stripe.webhookEndpoints.update(hook.id, { enabled_events: EVENTS, disabled: false })
      }
      const portals = await stripe.billingPortal.configurations.list({ is_default: true, limit: 1 })
      if (!portals.data.length) {
        await stripe.billingPortal.configurations.create({
          business_profile: { headline: 'PeladeiroPro · assinatura do grupo' },
          features: {
            invoice_history: { enabled: true },
            payment_method_update: { enabled: true },
            subscription_cancel: { enabled: true, mode: 'at_period_end' },
          },
        })
      }
    }
    const { error } = await supabase.from('platform_settings').update({ stripe_enabled: enable, updated_at: new Date().toISOString() }).eq('id', true)
    if (error) throw new Error(error.message)
    return Response.json({ ready: stripeReady(), mode: stripeMode(), enabled: enable })
  } catch (e) {
    console.error('setup', e instanceof Error ? e.message : e)
    return jsonError('Não foi possível configurar a Stripe: ' + (e instanceof Error ? e.message : 'erro'), 502)
  }
}
