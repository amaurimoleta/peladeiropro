import type { NextRequest } from 'next/server'
import { getStripe, stripeReady } from '@/lib/saas/stripe'
import { crossSite, groupBillingAccess, jsonError } from '@/lib/saas/billing-auth'

// Portal da Stripe: trocar cartão, ver faturas ou cancelar a assinatura automática.
export async function POST(request: NextRequest) {
  if (crossSite(request)) return jsonError('Origem não permitida.', 403)
  if (!stripeReady()) return jsonError('Pagamento automático ainda não está ativo.', 503)
  const body = await request.json().catch(() => ({}))
  const access = await groupBillingAccess(body.groupId)
  if ('error' in access) return jsonError(access.error!, access.status!)
  const { data: sub } = await access.supabase.from('subscriptions').select('stripe_customer_id').eq('group_id', body.groupId).maybeSingle()
  if (!sub?.stripe_customer_id) return jsonError('Este grupo ainda não tem pagamento automático.', 404)
  try {
    const portal = await getStripe().billingPortal.sessions.create({
      customer: sub.stripe_customer_id,
      locale: 'pt-BR',
      return_url: `${request.nextUrl.origin}/dashboard/${body.groupId}/assinatura`,
    })
    return Response.json({ url: portal.url })
  } catch (e) {
    console.error('portal', e instanceof Error ? e.message : e)
    return jsonError('Não foi possível abrir o portal agora.', 502)
  }
}
