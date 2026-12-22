'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { CreditCard, Crown, Settings2, ShieldCheck, Users } from '@/components/fin/icons'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Field, Modal, NativeSelect, Panel } from '@/components/fin/ui'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'
import { brl, dateBR, subscriptionState, type Plan, type PlatformSettings, type Subscription } from '@/lib/saas/subscription'

export interface AdminGroup {
  id: string
  name: string
  owner: string
  createdAt: string
  players: number
  sub: Subscription | null
  paidTotal: number
}

const num = (s: string) => Number(s.replace(/\./g, '').replace(',', '.'))
const fmt = (n: number) => n.toFixed(2).replace('.', ',')

export function AdminPanel({ groups, settings, stripe }: { groups: AdminGroup[]; settings: PlatformSettings; stripe: { ready: boolean; mode: 'live' | 'test' | null } }) {
  const [stripeOn, setStripeOn] = useState(settings.stripe_enabled === true)
  const [stripeBusy, setStripeBusy] = useState(false)
  async function toggleStripe(enable: boolean) {
    setStripeBusy(true)
    try {
      const r = await fetch('/api/billing/setup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ enable }) })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(j.error || 'Não deu certo agora.')
      setStripeOn(j.enabled === true)
      toast.success(j.enabled ? 'Pagamento automático ligado' : 'Pagamento automático desligado')
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Não deu certo agora.') } finally { setStripeBusy(false) }
  }
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [pay, setPay] = useState<AdminGroup | null>(null)
  const [plan, setPlan] = useState<Plan>('mensal')
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [form, setForm] = useState({
    monthly: fmt(settings.monthly_price), yearly: fmt(settings.yearly_price), trial: String(settings.trial_days), grace: String(settings.grace_days),
    pixKey: settings.pix_key ?? '', pixName: settings.pix_beneficiary_name ?? '', whatsapp: settings.support_whatsapp ?? '',
  })

  const rows = useMemo(() => groups.map(g => ({ ...g, state: subscriptionState(g.sub, settings) })), [groups, settings])
  const count = (k: string[]) => rows.filter(r => k.includes(r.state.kind)).length
  const mrr = rows.reduce((s, r) => s + (r.state.kind === 'active' || r.state.kind === 'grace' ? (r.sub?.plan === 'anual' ? settings.yearly_price / 12 : settings.monthly_price) : 0), 0)
  const received = rows.reduce((s, r) => s + r.paidTotal, 0)

  async function run(label: string, fn: () => PromiseLike<{ error: { message: string } | null }>) {
    setBusy(true)
    const { error } = await fn()
    setBusy(false)
    if (error) { toast.error(`Não deu para ${label}`, { description: error.message }); return false }
    toast.success('Feito'); router.refresh(); return true
  }
  const sb = () => createClient()

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault()
    const monthly = num(form.monthly), yearly = num(form.yearly), trial = Number(form.trial), grace = Number(form.grace)
    if (![monthly, yearly, trial, grace].every(n => Number.isFinite(n) && n >= 0)) { toast.error('Confira os valores'); return }
    await run('salvar', () => sb().from('platform_settings').update({
      monthly_price: monthly, yearly_price: yearly, trial_days: trial, grace_days: grace,
      pix_key: form.pixKey.trim() || null, pix_beneficiary_name: form.pixName.trim() || null,
      support_whatsapp: form.whatsapp.replace(/\D/g, '') || null, updated_at: new Date().toISOString(),
    }).eq('id', true))
  }

  function openPay(g: AdminGroup) {
    const p: Plan = g.sub?.plan ?? 'mensal'
    setPlan(p); setAmount(fmt(p === 'anual' ? settings.yearly_price : settings.monthly_price)); setNote(''); setPay(g)
  }
  async function registerPayment(e: React.FormEvent) {
    e.preventDefault()
    if (!pay) return
    const v = num(amount)
    if (!Number.isFinite(v) || v < 0) { toast.error('Valor inválido'); return }
    const ok = await run('registrar', () => sb().rpc('register_subscription_payment', { p_group: pay.id, p_plan: plan, p_amount: v, p_note: note.trim() || null }))
    if (ok) setPay(null)
  }
  const setStatus = (g: AdminGroup, patch: Partial<Subscription>, label: string) =>
    run(label, () => sb().from('subscriptions').upsert({ group_id: g.id, ...(g.sub ?? {}), ...patch, updated_at: new Date().toISOString() }))
  const extendTrial = (g: AdminGroup) => {
    const base = Math.max(Date.now(), g.sub?.trial_ends_at ? Date.parse(g.sub.trial_ends_at) : 0)
    return setStatus(g, { status: 'trial', trial_ends_at: new Date(base + 15 * 86_400_000).toISOString() }, 'estender o teste')
  }

  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ['Grupos', String(rows.length)],
          ['Pagantes', String(count(['active', 'grace']))],
          ['Em teste', String(count(['trial']))],
          ['Receita mensal', brl(mrr)],
        ].map(([l, v]) => (
          <div key={l} className="card-modern p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{l}</p>
            <p className="mt-1 font-heading text-[1.5rem] font-extrabold leading-tight">{v}</p>
          </div>
        ))}
      </div>
      <p className="-mt-1 text-sm text-muted-foreground">
        Receita mensal = planos pagos em dia (anual dividido por 12). Total já recebido: <b className="text-foreground">{brl(received)}</b> · média por grupo pagante: <b className="text-foreground">{brl(count(['active', 'grace']) ? mrr / count(['active', 'grace']) : 0)}</b>/mês.
        {count(['expired', 'canceled']) > 0 && <> · <span className="txt-debito">{count(['expired', 'canceled'])} vencido(s)</span></>}
      </p>

      <Panel title="Grupos e assinaturas" icon={Users}>
        <ul className="divide-y divide-border">
          {rows.map(g => {
            const k = g.state.kind
            return (
              <li key={g.id} className="grid gap-2 py-3 sm:grid-cols-[1fr_auto] sm:items-center">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{g.name}</p>
                  <p className="text-sm text-muted-foreground">{g.owner} · {g.players} {g.players === 1 ? "jogador" : "jogadores"} · desde {dateBR(g.createdAt)}</p>
                  <p className="mt-0.5 text-sm">
                    <span className={cn('font-bold', !g.state.canWrite ? 'txt-debito' : k === 'grace' ? 'text-[#FFB020]' : 'txt-gramado')}>{g.state.label}</span>
                    {g.state.until && <span className="text-muted-foreground"> · {k === 'trial' ? 'teste até' : k === 'grace' ? 'carência até' : 'até'} {dateBR(g.state.until)}</span>}
                    {g.sub?.provider === 'stripe' && <span className="text-muted-foreground"> · automático{g.sub.stripe_status === 'past_due' ? <span className="txt-debito"> (cobrança falhou)</span> : g.sub.cancel_at_period_end ? ' (não renova)' : ''}</span>}
                    {g.paidTotal > 0 && <span className="text-muted-foreground"> · pago {brl(g.paidTotal)}</span>}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Button size="sm" disabled={busy} onClick={() => openPay(g)}><CreditCard className="size-4" />Registrar pagamento</Button>
                  {k !== 'courtesy' && <Button size="sm" variant="outline" disabled={busy} onClick={() => setStatus(g, { status: 'courtesy' }, 'dar cortesia')}><Crown className="size-4" />Cortesia</Button>}
                  {(k === 'trial' || k === 'expired') && <Button size="sm" variant="outline" disabled={busy} onClick={() => extendTrial(g)}>+15 dias de teste</Button>}
                  {k !== 'canceled' && <Button size="sm" variant="ghost" disabled={busy} onClick={() => { if (confirm(`Cancelar a assinatura de ${g.name}? O grupo fica só para consulta.`)) setStatus(g, { status: 'canceled' }, 'cancelar') }}>Cancelar</Button>}
                </div>
              </li>
            )
          })}
        </ul>
      </Panel>

      <Panel title="Pagamento automático (Stripe)" icon={ShieldCheck} tone={stripeOn ? 'gramado' : undefined}>
        <p className="text-base">
          {!stripe.ready
            ? <span className="txt-debito">As chaves da Stripe não chegaram ao servidor. Confira a integração da Stripe no projeto da Vercel.</span>
            : stripeOn
              ? <>Ligado{stripe.mode === 'test' ? <> em <b className="text-[#FFB020]">modo de teste</b> (nenhuma cobrança é real)</> : <> em <b>modo real</b></>}. Os grupos assinam por PIX Automático ou cartão e a liberação é automática.</>
              : <>Desligado. Ao ligar, o PeladeiroPro cadastra o aviso de pagamentos e o portal do cliente na sua conta Stripe{stripe.mode === 'test' ? <> (chaves de <b className="text-[#FFB020]">teste</b>)</> : null}.</>}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {stripeOn
            ? <Button variant="outline" disabled={stripeBusy} onClick={() => { if (confirm('Desligar o pagamento automático? Quem já assina continua sendo cobrado pela Stripe.')) toggleStripe(false) }}>Desligar</Button>
            : <Button disabled={stripeBusy || !stripe.ready} onClick={() => toggleStripe(true)}><ShieldCheck className="size-4" />{stripeBusy ? 'Ligando…' : 'Ligar pagamento automático'}</Button>}
        </div>
        <p className="mt-2 text-sm text-muted-foreground">PIX Automático e cartão precisam estar ativos em Configurações → Formas de pagamento, no painel da Stripe.</p>
      </Panel>

      <Panel title="Preços e recebimento" icon={Settings2}>
        <form onSubmit={saveSettings} className="grid gap-3 sm:grid-cols-2">
          <Field label="Plano mensal (R$)"><Input inputMode="decimal" value={form.monthly} onChange={e => setForm({ ...form, monthly: e.target.value })} /></Field>
          <Field label="Plano anual (R$)"><Input inputMode="decimal" value={form.yearly} onChange={e => setForm({ ...form, yearly: e.target.value })} /></Field>
          <Field label="Dias de teste grátis" hint="Vale para grupos novos"><Input inputMode="numeric" value={form.trial} onChange={e => setForm({ ...form, trial: e.target.value })} /></Field>
          <Field label="Dias de carência após vencer"><Input inputMode="numeric" value={form.grace} onChange={e => setForm({ ...form, grace: e.target.value })} /></Field>
          <Field label="Chave PIX para receber as assinaturas"><Input value={form.pixKey} onChange={e => setForm({ ...form, pixKey: e.target.value })} /></Field>
          <Field label="Nome do favorecido"><Input value={form.pixName} onChange={e => setForm({ ...form, pixName: e.target.value })} /></Field>
          <Field label="WhatsApp do suporte" hint="Recebe os comprovantes"><Input inputMode="tel" value={form.whatsapp} onChange={e => setForm({ ...form, whatsapp: e.target.value })} /></Field>
          <div className="flex items-end"><Button type="submit" disabled={busy} className="h-11 w-full">Salvar</Button></div>
        </form>
        <p className="mt-3 text-sm text-muted-foreground">A chave PIX, o favorecido e o WhatsApp aparecem para quem administra grupos, na tela Assinatura, e na página de preços.</p>
      </Panel>

      <Modal open={!!pay} onOpenChange={o => { if (!o) setPay(null) }} title="Registrar pagamento" description={pay ? `${pay.name}: o período é estendido a partir do vencimento atual (ou de hoje).` : undefined}>
        <form onSubmit={registerPayment} className="grid gap-3">
          <Field label="Plano">
            <NativeSelect value={plan} onChange={e => { const p = e.target.value as Plan; setPlan(p); setAmount(fmt(p === 'anual' ? settings.yearly_price : settings.monthly_price)) }}>
              <option value="mensal">Mensal (+1 mês)</option>
              <option value="anual">Anual (+12 meses)</option>
            </NativeSelect>
          </Field>
          <Field label="Valor recebido (R$)"><Input inputMode="decimal" value={amount} onChange={e => setAmount(e.target.value)} /></Field>
          <Field label="Observação" hint="Opcional, ex.: PIX de 22/12"><Input value={note} onChange={e => setNote(e.target.value)} /></Field>
          <Button type="submit" disabled={busy} className="h-11">Confirmar pagamento</Button>
        </form>
      </Modal>
    </div>
  )
}
