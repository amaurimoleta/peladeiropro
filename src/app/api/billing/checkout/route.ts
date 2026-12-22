import type { NextRequest } from 'next/server'
import type Stripe from 'stripe'
import { getStripe, stripeReady, type Plan } from '@/lib/saas/stripe'
import { crossSite, groupBillingAccess, jsonError } from '@/lib/saas/billing-auth'

// Abre o pagamento seguro da Stripe para assinar o plano do grupo (PIX Automático ou cartão).
export async function POST(request: NextRequest) {
  if (crossSite(request)) return jsonError('Origem não permitida.', 403)
  if (!stripeReady()) return jsonError('Pagamento automático ainda não está ativo.', 503)
  const body = await request.json().catch(() => ({}))
  const plan: Plan = body.plan === 'mensal' ? 'mensal' : 'anual'
  const access = await groupBillingAccess(body.groupId)
  if ('error' in access) return jsonError(access.error!, access.status!)
  const { supabase, user } = access
  const groupId = body.groupId as string

  const [{ data: settings }, { data: group }, { data: sub }] = await Promise.all([
    supabase.from('platform_settings').select('monthly_price, yearly_price, stripe_enabled').single(),
    supabase.from('groups').select('name').eq('id', groupId).single(),
    supabase.from('subscriptions').select('status, trial_ends_at, stripe_customer_id, stripe_subscription_id, stripe_status').eq('group_id', groupId).maybeSingle(),
  ])
  if (!settings?.stripe_enabled) return jsonError('Pagamento automático ainda não está ativo.', 503)
  if (sub?.status === 'courtesy') return jsonError('Este grupo é cortesia e não precisa assinar.', 409)
  if (sub?.stripe_subscription_id && ['active', 'trialing', 'past_due'].includes(sub.stripe_status ?? '')) {
    return jsonError('Este grupo já tem assinatura automática. Use “Gerenciar pagamento”.', 409)
  }

  const price = Number(plan === 'anual' ? settings.yearly_price : settings.monthly_price)
  const cents = Math.round(price * 100)
  if (!(cents >= 100)) return jsonError('Preço do plano inválido.', 500)
  const interval = plan === 'anual' ? 'year' : 'month'
  const origin = request.nextUrl.origin
  const back = `${origin}/dashboard/${groupId}/assinatura`

  // Teste grátis em andamento: a primeira cobrança fica para o fim do teste.
  const trialEnd = sub?.status === 'trial' && sub.trial_ends_at ? Math.floor(new Date(sub.trial_ends_at).getTime() / 1000) : 0
  const useTrial = trialEnd > Math.floor(Date.now() / 1000) + 2 * 86400

  const metadata = { group_id: groupId, plan }
  const params: Stripe.Checkout.SessionCreateParams = {
    mode: 'subscription',
    locale: 'pt-BR',
    client_reference_id: groupId,
    line_items: [{
      quantity: 1,
      price_data: {
        currency: 'brl',
        unit_amount: cents,
        recurring: { interval },
        product_data: { name: `PeladeiroPro · plano ${plan} · ${group?.name ?? 'grupo'}`.slice(0, 250) },
      },
    }],
    metadata,
    subscription_data: { metadata, ...(useTrial ? { trial_end: trialEnd } : {}) },
    ...(sub?.stripe_customer_id ? { customer: sub.stripe_customer_id } : { customer_email: user.email ?? undefined }),
    success_url: `${back}?checkout=ok&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${back}?checkout=cancelado`,
    allow_promotion_codes: true,
  }
  // PIX Automático: autorização no app do banco, com teto por ciclo acima do preço (folga para reajuste).
  const withPix: Stripe.Checkout.SessionCreateParams = {
    ...params,
    payment_method_options: {
      pix: { mandate_options: { amount: Math.round(cents * 1.5), amount_type: 'maximum', payment_schedule: plan === 'anual' ? 'annual' : 'monthly', reference: groupId.slice(0, 8) } },
    },
  }

  const stripe = getStripe()
  try {
    let session: Stripe.Checkout.Session
    try {
      session = await stripe.checkout.sessions.create(withPix)
    } catch (e) {
      // Conta sem PIX habilitado: segue só com os métodos ativos (cartão).
      if (e instanceof Error && /pix/i.test(e.message)) session = await stripe.checkout.sessions.create(params)
      else throw e
    }
    return Response.json({ url: session.url })
  } catch (e) {
    console.error('checkout', e instanceof Error ? e.message : e)
    return jsonError('Não foi possível abrir o pagamento agora. Tente de novo em instantes.', 502)
  }
}
