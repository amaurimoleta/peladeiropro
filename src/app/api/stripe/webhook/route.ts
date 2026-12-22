import type Stripe from 'stripe'
import { getStripe, stripeReady, syncSubscription, invoiceSubscriptionId } from '@/lib/saas/stripe'

// Avisos da Stripe (renovação paga, falha, cancelamento). O corpo recebido não é confiado:
// o evento é buscado de novo na Stripe pelo id, com a chave secreta. Evento falso não existe lá.
const HANDLED = new Set([
  'checkout.session.completed', 'checkout.session.async_payment_succeeded', 'checkout.session.async_payment_failed',
  'customer.subscription.created', 'customer.subscription.updated', 'customer.subscription.deleted',
  'invoice.paid', 'invoice.payment_failed', 'invoice.payment_action_required',
])

export async function POST(request: Request) {
  if (!stripeReady()) return new Response('desativado', { status: 503 })
  const body = await request.json().catch(() => null)
  const id = body?.id
  if (typeof id !== 'string' || !id.startsWith('evt_')) return new Response('evento inválido', { status: 400 })
  const stripe = getStripe()
  let event: Stripe.Event
  try {
    event = await stripe.events.retrieve(id)
  } catch {
    return new Response('evento não encontrado', { status: 400 })
  }
  if (!HANDLED.has(event.type)) return Response.json({ ignored: event.type })
  try {
    const obj = event.data.object as Stripe.Checkout.Session | Stripe.Subscription | Stripe.Invoice
    let subId: string | null = null
    let invoice: Stripe.Invoice | null = null
    if (obj.object === 'checkout.session') {
      subId = typeof obj.subscription === 'string' ? obj.subscription : obj.subscription?.id ?? null
    } else if (obj.object === 'subscription') {
      subId = obj.id
    } else if (obj.object === 'invoice') {
      subId = invoiceSubscriptionId(obj)
      if (event.type === 'invoice.paid' && obj.id) invoice = await stripe.invoices.retrieve(obj.id)
    }
    if (!subId) return Response.json({ ignored: 'sem assinatura' })
    const r = await syncSubscription(subId, invoice)
    return Response.json({ ok: true, ...r })
  } catch (e) {
    console.error('webhook', event.type, e instanceof Error ? e.message : e)
    return new Response('falha ao processar', { status: 500 })
  }
}
