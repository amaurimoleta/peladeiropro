'use client'

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Check, Copy, CreditCard, History, MessageCircle, ShieldCheck } from '@/components/fin/icons'
import { Button } from '@/components/ui/button'
import { useFinance } from '@/components/fin/finance-provider'
import { LoadingPage, PageTitle, Panel } from '@/components/fin/ui'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'
import {
  brl, dateBR, DEFAULT_SETTINGS, subscriptionState, supportLink, yearlySaving,
  type Plan, type PlatformSettings, type Subscription,
} from '@/lib/saas/subscription'

interface Payment { id: string; plan: Plan; amount: number; months: number; paid_at: string; period_end: string; method: string | null }

async function post(url: string, body: object) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.error || 'Não deu certo agora. Tente de novo.')
  return j
}

const INCLUDED = [
  'Mensalidades, avulsos e despesas sem planilha',
  'Copiloto por texto e voz para lançar pagamentos',
  'Cobrança no WhatsApp com o link de cada jogador',
  'Prestação de contas, placar e relatório anual públicos',
  'Jogadores ilimitados e sem precisar de conta',
]

export default function AssinaturaPage() {
  const { data, groupId } = useFinance()
  const [sub, setSub] = useState<Subscription | null | undefined>(undefined)
  const [settings, setSettings] = useState<PlatformSettings>(DEFAULT_SETTINGS)
  const [payments, setPayments] = useState<Payment[]>([])
  const [plan, setPlan] = useState<Plan>('anual')
  const [busy, setBusy] = useState<'checkout' | 'portal' | 'sync' | null>(null)

  const load = useCallback(async () => {
    const sb = createClient()
    const [s, p, h] = await Promise.all([
      sb.from('subscriptions').select('group_id, status, plan, trial_ends_at, current_period_end, notes, provider, stripe_status, stripe_customer_id, cancel_at_period_end').eq('group_id', groupId).maybeSingle(),
      sb.from('platform_settings').select('monthly_price, yearly_price, trial_days, grace_days, pix_key, pix_key_type, pix_beneficiary_name, support_whatsapp, stripe_enabled').maybeSingle(),
      sb.from('subscription_payments').select('id, plan, amount, months, paid_at, period_end, method').eq('group_id', groupId).order('paid_at', { ascending: false }),
    ])
    setSub((s.data as Subscription | null) ?? null)
    if (p.data) setSettings({ ...DEFAULT_SETTINGS, ...p.data, monthly_price: Number(p.data.monthly_price), yearly_price: Number(p.data.yearly_price) })
    setPayments(((h.data as Payment[] | null) ?? []).map(x => ({ ...x, amount: Number(x.amount) })))
  }, [groupId])

  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    const back = q.get('checkout')
    const session = q.get('session_id')
    if (back) window.history.replaceState(null, '', window.location.pathname)
    if (back === 'cancelado') toast('Pagamento não concluído. Você pode tentar de novo quando quiser.')
    if (back === 'ok' && session) {
      queueMicrotask(() => setBusy('sync'))
      post('/api/billing/sync', { groupId, sessionId: session })
        .then(r => toast.success(r.status === 'active' || r.status === 'trial' ? 'Assinatura confirmada. Obrigado!' : 'Pagamento recebido. A confirmação do PIX pode levar alguns minutos.'))
        .catch(e => toast.error(e.message))
        .finally(() => { setBusy(null); load() })
    } else {
      queueMicrotask(load)
    }
  }, [groupId, load])

  async function go(kind: 'checkout' | 'portal') {
    setBusy(kind)
    try {
      const r = await post(kind === 'checkout' ? '/api/billing/checkout' : '/api/billing/portal', { groupId, plan })
      window.location.assign(r.url)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Não deu certo agora.')
      setBusy(null)
    }
  }

  if (!data || sub === undefined) return <LoadingPage />

  const state = subscriptionState(sub, settings)
  const groupName = data.group.name.trim()
  const price = plan === 'anual' ? settings.yearly_price : settings.monthly_price
  const saving = yearlySaving(settings)
  const msg = `Olá! Quero ${state.kind === 'trial' ? 'assinar' : 'renovar'} o PeladeiroPro para o grupo "${groupName}" no plano ${plan} (${brl(price)}). Segue o comprovante do PIX.`
  const wa = supportLink(settings.support_whatsapp, msg)
  const tone = state.canWrite ? (state.kind === 'grace' ? 'warn' : 'ok') : 'bad'
  const online = settings.stripe_enabled === true
  const hasAuto = sub?.provider === 'stripe' && ['active', 'trialing', 'past_due'].includes(sub.stripe_status ?? '')
  const failing = sub?.provider === 'stripe' && sub.stripe_status === 'past_due'
  const firstCharge = state.kind === 'trial' && state.until && (state.daysLeft ?? 0) > 2 ? state.until : null

  async function copyPix() {
    try { await navigator.clipboard.writeText(settings.pix_key!); toast.success('Chave PIX copiada') } catch { toast.error('Não deu para copiar') }
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      <PageTitle icon={CreditCard} title="Assinatura" subtitle={`Plano do PeladeiroPro para ${groupName}`} />

      <section className={cn('card-modern p-5', tone === 'bad' && 'border-[#FF0039]/40', tone === 'warn' && 'border-[#FFB020]/40')}>
        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Situação</p>
        <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className={cn('font-heading text-[1.75rem] font-extrabold leading-tight', tone === 'bad' ? 'txt-debito' : tone === 'warn' ? 'text-[#FFB020]' : 'txt-gramado')}>{state.label}</h2>
          {state.kind === 'courtesy' && <span className="text-sm text-muted-foreground">Sem cobrança para este grupo</span>}
        </div>
        <p className="mt-2 text-base text-muted-foreground">
          {state.kind === 'trial' && <>Seu teste grátis vai até <b className="text-foreground">{dateBR(state.until)}</b> ({state.daysLeft} {state.daysLeft === 1 ? 'dia' : 'dias'}). {state.auto ? '' : ' Depois disso, o grupo fica só para consulta até a assinatura.'}</>}
          {state.kind === 'trial' && state.auto && <> A assinatura já está feita: a primeira cobrança automática acontece nessa data.</>}
          {state.kind === 'active' && (failing
            ? <>Pago até <b className="text-foreground">{dateBR(state.until)}</b>. A última cobrança automática não passou; a Stripe tenta de novo nos próximos dias.</>
            : state.auto
            ? <>Pago até <b className="text-foreground">{dateBR(state.until)}</b>. A renovação é automática.</>
            : sub?.cancel_at_period_end ? <>Pago até <b className="text-foreground">{dateBR(state.until)}</b>. A renovação automática foi cancelada.</>
            : <>Pago até <b className="text-foreground">{dateBR(state.until)}</b>. Renove antes para não interromper os lançamentos.</>)}
          {state.kind === 'grace' && <>A assinatura venceu. Você ainda pode lançar até <b className="text-foreground">{dateBR(state.until)}</b>.</>}
          {(state.kind === 'expired' || state.kind === 'canceled') && <>O grupo está <b className="text-foreground">só para consulta</b>: dá para ver tudo, mas não lançar. Nada foi apagado. Ao renovar, tudo volta a funcionar na hora.</>}
          {state.kind === 'courtesy' && <>Este grupo usa o PeladeiroPro sem custo.</>}
        </p>
      </section>

      {hasAuto && (
        <Panel title="Pagamento automático" icon={ShieldCheck} tone={failing ? undefined : 'gramado'}>
          <p className="text-base">
            {failing
              ? <span className="txt-debito font-semibold">A última cobrança não passou. Atualize a forma de pagamento para não interromper o grupo.</span>
              : sub?.cancel_at_period_end
                ? <>A assinatura termina em <b>{dateBR(state.until)}</b> e não será renovada.</>
                : <>Plano <b>{sub?.plan === 'anual' ? 'anual' : 'mensal'}</b>, cobrado sozinho por PIX Automático ou cartão.{state.until ? <> Próxima cobrança em <b>{dateBR(state.until)}</b>.</> : null}</>}
          </p>
          <Button type="button" variant="outline" className="mt-4 h-12 w-full text-base" disabled={busy !== null} onClick={() => go('portal')}>
            <CreditCard className="size-5" />{busy === 'portal' ? 'Abrindo…' : 'Gerenciar pagamento'}
          </Button>
          <p className="mt-2 text-sm text-muted-foreground">Trocar cartão, ver faturas ou cancelar a renovação.</p>
        </Panel>
      )}

      {state.kind !== 'courtesy' && !hasAuto && (
        <Panel title="Escolha o plano" icon={CreditCard} tone="gramado">
          <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Plano">
            {(['anual', 'mensal'] as Plan[]).map(p => {
              const on = plan === p
              const value = p === 'anual' ? settings.yearly_price : settings.monthly_price
              return (
                <button key={p} type="button" role="radio" aria-checked={on} onClick={() => setPlan(p)}
                  className={cn('relative grid gap-1 rounded-2xl border-2 p-4 text-left transition-colors', on ? 'border-brand-green bg-brand-green/[0.07]' : 'border-border hover:border-brand-green/40')}>
                  {p === 'anual' && saving.months > 0 && <span className="absolute right-3 top-3 rounded-full bg-brand-green px-2 py-0.5 text-xs font-bold text-brand-navy">{saving.months} meses grátis</span>}
                  <span className="text-sm font-bold uppercase tracking-wider text-muted-foreground">{p === 'anual' ? 'Anual' : 'Mensal'}</span>
                  <span className="font-heading text-[2rem] font-extrabold leading-none">{brl(value)}</span>
                  <span className="text-sm text-muted-foreground">{p === 'anual' ? `por ano · ${brl(value / 12)} por mês` : 'por mês'}</span>
                </button>
              )
            })}
          </div>
          <ul className="mt-4 grid gap-2">
            {INCLUDED.map(t => <li key={t} className="flex items-start gap-2 text-base"><Check className="mt-0.5 size-5 shrink-0 txt-gramado" />{t}</li>)}
          </ul>
          {online && (
            <div className="mt-5 grid gap-2">
              <Button type="button" className="btn-modern-green h-12 w-full text-base text-brand-navy" disabled={busy !== null} onClick={() => go('checkout')}>
                <ShieldCheck className="size-5" />{busy === 'checkout' ? 'Abrindo pagamento…' : busy === 'sync' ? 'Confirmando pagamento…' : `Assinar com PIX ou cartão · ${brl(price)}`}
              </Button>
              <p className="text-sm text-muted-foreground">
                Pagamento seguro pela Stripe. No PIX Automático você autoriza uma vez no app do banco e a renovação é automática; cancele quando quiser.
                {firstCharge ? <> A primeira cobrança só acontece em <b className="text-foreground">{dateBR(firstCharge)}</b>, no fim do teste.</> : null}
              </p>
            </div>
          )}
        </Panel>
      )}

      {state.kind !== 'courtesy' && !hasAuto && (
        <Panel title={online ? 'Prefere PIX avulso?' : 'Como pagar'} icon={MessageCircle}>
          <ol className="grid gap-3 text-base">
            <li><b>1.</b> Faça um PIX de <b>{brl(price)}</b>{settings.pix_beneficiary_name ? <> para <b>{settings.pix_beneficiary_name}</b></> : null}.</li>
            {settings.pix_key ? (
              <li className="flex flex-wrap items-center gap-2 rounded-xl bg-muted/60 p-3">
                <span className="min-w-0 flex-1 break-all font-mono text-sm">{settings.pix_key}</span>
                <Button type="button" variant="outline" size="sm" onClick={copyPix}><Copy className="size-4" />Copiar chave</Button>
              </li>
            ) : (
              <li className="rounded-xl bg-muted/60 p-3 text-sm text-muted-foreground">A chave PIX do PeladeiroPro aparece aqui assim que for cadastrada. Enquanto isso, fale com o suporte.</li>
            )}
            <li><b>2.</b> Mande o comprovante pelo WhatsApp. A liberação é feita no mesmo dia.</li>
          </ol>
          {wa ? (
            <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-modern-green mt-4 flex h-12 w-full items-center justify-center gap-2 text-base text-brand-navy">
              <MessageCircle className="size-5" />Enviar comprovante no WhatsApp
            </a>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">O WhatsApp do suporte ainda não foi cadastrado.</p>
          )}
        </Panel>
      )}

      {payments.length > 0 && (
        <Panel title="Pagamentos" icon={History}>
          <ul className="divide-y divide-border">
            {payments.map(p => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-2.5 text-base">
                <span>{dateBR(p.paid_at)} · {p.plan === 'anual' ? 'Anual' : 'Mensal'}{p.method ? <span className="text-muted-foreground"> · {p.method === 'pix' ? 'PIX Automático' : p.method === 'card' ? 'Cartão' : p.method}</span> : null}</span>
                <span className="text-right"><b>{brl(p.amount)}</b><span className="block text-xs text-muted-foreground">até {dateBR(p.period_end)}</span></span>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  )
}
