// Assinatura do PeladeiroPro (SaaS): regras puras, usadas no servidor e no navegador.
// O banco aplica a mesma regra (função subscription_ok); aqui é só para mostrar na tela.

export type SubStatus = 'trial' | 'active' | 'canceled' | 'courtesy'
export type Plan = 'mensal' | 'anual'

export interface Subscription {
  group_id: string
  status: SubStatus
  plan: Plan | null
  trial_ends_at: string | null
  current_period_end: string | null
  notes?: string | null
}

export interface PlatformSettings {
  monthly_price: number
  yearly_price: number
  trial_days: number
  grace_days: number
  pix_key: string | null
  pix_key_type: string | null
  pix_beneficiary_name: string | null
  support_whatsapp: string | null
}

export const DEFAULT_SETTINGS: PlatformSettings = {
  monthly_price: 19.9, yearly_price: 199, trial_days: 30, grace_days: 5,
  pix_key: null, pix_key_type: null, pix_beneficiary_name: null, support_whatsapp: null,
}

export type SubKind = 'courtesy' | 'trial' | 'active' | 'grace' | 'expired' | 'canceled'

export interface SubState {
  kind: SubKind
  canWrite: boolean
  /** dias até o fim do teste, do período pago ou da carência (inteiro, mínimo 0) */
  daysLeft: number | null
  /** data que importa para a pessoa (fim do teste, vencimento ou fim da carência) */
  until: string | null
  label: string
}

const DAY = 86_400_000
const days = (iso: string, now: number) => Math.max(0, Math.ceil((new Date(iso).getTime() - now) / DAY))

export function subscriptionState(sub: Subscription | null | undefined, settings: Pick<PlatformSettings, 'grace_days'> = DEFAULT_SETTINGS, now = Date.now()): SubState {
  if (!sub) return { kind: 'courtesy', canWrite: true, daysLeft: null, until: null, label: 'Liberado' }
  if (sub.status === 'courtesy') return { kind: 'courtesy', canWrite: true, daysLeft: null, until: null, label: 'Cortesia' }
  if (sub.status === 'canceled') return { kind: 'canceled', canWrite: false, daysLeft: 0, until: null, label: 'Cancelada' }
  if (sub.status === 'trial') {
    const end = sub.trial_ends_at
    if (end && new Date(end).getTime() > now) return { kind: 'trial', canWrite: true, daysLeft: days(end, now), until: end, label: 'Teste grátis' }
    return { kind: 'expired', canWrite: false, daysLeft: 0, until: end, label: 'Teste encerrado' }
  }
  const end = sub.current_period_end
  if (!end) return { kind: 'expired', canWrite: false, daysLeft: 0, until: null, label: 'Vencida' }
  const endMs = new Date(end).getTime()
  if (endMs > now) return { kind: 'active', canWrite: true, daysLeft: days(end, now), until: end, label: sub.plan === 'anual' ? 'Plano anual' : 'Plano mensal' }
  const grace = new Date(endMs + settings.grace_days * DAY).toISOString()
  if (new Date(grace).getTime() > now) return { kind: 'grace', canWrite: true, daysLeft: days(grace, now), until: grace, label: 'Vencida, em carência' }
  return { kind: 'expired', canWrite: false, daysLeft: 0, until: end, label: 'Vencida' }
}

/** Economia do plano anual frente a 12 mensalidades. */
export function yearlySaving(s: Pick<PlatformSettings, 'monthly_price' | 'yearly_price'>) {
  const full = s.monthly_price * 12
  return { amount: Math.max(0, full - s.yearly_price), months: s.monthly_price > 0 ? Math.max(0, Math.round((full - s.yearly_price) / s.monthly_price)) : 0 }
}

export function brl(n: number) {
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

export function dateBR(iso: string | null) {
  return iso ? new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' }) : '—'
}

/** Link do WhatsApp do suporte, com mensagem pronta. */
export function supportLink(whatsapp: string | null, text: string) {
  const digits = (whatsapp || '').replace(/\D/g, '')
  if (digits.length < 10) return null
  return `https://wa.me/${digits.length <= 11 ? '55' + digits : digits}?text=${encodeURIComponent(text)}`
}
