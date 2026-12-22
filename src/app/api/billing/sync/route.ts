import type { NextRequest } from 'next/server'
import { getStripe, stripeReady, syncSubscription } from '@/lib/saas/stripe'
import { crossSite, groupBillingAccess, jsonError } from '@/lib/saas/billing-auth'

// Volta do pagamento: confere a sessão na Stripe e atualiza a assinatura na hora,
// sem esperar o webhook. A sessão precisa ser deste grupo.
export async function POST(request: NextRequest) {
  if (crossSite(request)) return jsonError('Origem não permitida.', 403)
  if (!stripeReady()) return jsonError('Pagamento automático ainda não está ativo.', 503)
  const body = await request.json().catch(() => ({}))
  const access = await groupBillingAccess(body.groupId)
  if ('error' in access) return jsonError(access.error!, access.status!)
  if (typeof body.sessionId !== 'string' || !body.sessionId.startsWith('cs_')) return jsonError('Sessão inválida.', 400)
  try {
    const session = await getStripe().checkout.sessions.retrieve(body.sessionId, { expand: ['invoice'] })
    if (session.metadata?.group_id !== body.groupId) return jsonError('Sessão de outro grupo.', 403)
    const subId = typeof session.subscription === 'string' ? session.subscription : session.subscription?.id
    if (!subId) return Response.json({ status: 'pendente' })
    const invoice = session.invoice && typeof session.invoice !== 'string' ? session.invoice : null
    const r = await syncSubscription(subId, invoice)
    return Response.json({ status: 'status' in r ? r.status : 'pendente' })
  } catch (e) {
    console.error('sync', e instanceof Error ? e.message : e)
    return jsonError('Não foi possível confirmar o pagamento agora.', 502)
  }
}
