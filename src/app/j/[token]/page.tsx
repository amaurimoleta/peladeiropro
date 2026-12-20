'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { toast } from 'sonner'
import { Check, Copy, Export, Phone, Printer, SealCheck, X } from '@/components/fin/icons'
import { Crest, type CrestConfig } from '@/components/fin/crest'
import { createClient } from '@/lib/supabase/client'
import { Logo } from '@/components/shared/logo'
import { LoadingPage, Panel } from '@/components/fin/ui'
import { Input } from '@/components/ui/input'
import { type Month, formatDateBR, money, monthName } from '@/lib/finance/core'

type Paid = { month: Month; paid_at: string | null; amount?: number; code?: string }

type Status = {
  name: string
  member_type: string
  has_phone: boolean
  group_name: string
  crest?: Partial<CrestConfig> | null
  pix_key: string | null
  pix_beneficiary_name: string | null
  open: { month: Month; amount: number; due_date: string }[]
  paid: Paid[]
}

export default function PlayerPage() {
  const { token } = useParams<{ token: string }>()
  const [supabase] = useState(() => createClient())
  const [state, setState] = useState<{ data: Status | null; error: string | null; loading: boolean }>({ data: null, error: null, loading: true })
  const [phone, setPhone] = useState('')
  const [saving, setSaving] = useState(false)
  const [phoneSaved, setPhoneSaved] = useState(false)
  const [receipt, setReceipt] = useState<Paid | null>(null)

  useEffect(() => {
    supabase.rpc('get_player_status', { p_token: token }).then(({ data, error }) => {
      if (error) setState({ data: null, error: 'Não foi possível carregar agora. Tente de novo em instantes.', loading: false })
      else if (!data) setState({ data: null, error: 'Link inválido. Peça um link novo ao tesoureiro do grupo.', loading: false })
      else setState({ data: data as Status, error: null, loading: false })
    })
  }, [supabase, token])

  async function savePhone(e: React.FormEvent) {
    e.preventDefault()
    const digits = phone.replace(/\D/g, '')
    if (digits.length < 10 || digits.length > 13) {
      toast.error('Confira o número', { description: 'Use DDD + número, por exemplo (41) 99999-0000.' })
      return
    }
    setSaving(true)
    const { error } = await supabase.rpc('set_player_phone', { p_token: token, p_phone: digits })
    setSaving(false)
    if (error) {
      toast.error('Não deu para salvar', { description: 'Tente de novo em instantes.' })
      return
    }
    setPhoneSaved(true)
    toast.success('WhatsApp salvo. Valeu!')
  }

  async function copyPix(key: string) {
    try {
      await navigator.clipboard.writeText(key)
      toast.success('Chave PIX copiada')
    } catch {
      toast.error('Não deu para copiar. Selecione a chave e copie manualmente.')
    }
  }

  const d = state.data
  const first = d?.name.trim().split(/\s+/)[0] ?? ''
  const total = d?.open.reduce((s, f) => s + Number(f.amount), 0) ?? 0

  return (
    <div className="min-h-dvh bg-background">
      <header className="gradient-brand text-white">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-3 px-4 py-4">
          <Logo size="sm" variant="white" />
          <span className="text-sm text-white/75">Minha situação</span>
        </div>
        {d && (
          <div className="mx-auto max-w-lg px-4 pb-6">
            <p className="text-base text-white/80">{d.group_name}</p>
            <h1 className="font-heading text-2xl font-bold leading-tight">Fala, {first}!</h1>
          </div>
        )}
      </header>
      <main className="mx-auto grid max-w-lg gap-4 px-4 py-5">
        {state.loading && <LoadingPage />}
        {state.error && <p className="card-modern p-5 text-base">{state.error}</p>}
        {d && (
          <>
            <Panel>
              {d.member_type === 'isento' ? (
                <p className="text-base font-semibold txt-gramado">Você é isento de mensalidade neste grupo.</p>
              ) : d.open.length === 0 ? (
                <p className="text-base font-semibold txt-gramado">Tudo em dia. Valeu por manter a pelada de pé!</p>
              ) : (
                <div className="grid gap-3">
                  <p className="text-base">Em aberto</p>
                  <p className="font-heading text-[2rem] font-extrabold leading-none tabular-nums txt-debito">{money(total)}</p>
                  <ul className="divide-y rounded-xl border">
                    {d.open.map(f => (
                      <li key={f.month} className="flex items-center justify-between gap-3 px-3 py-2">
                        <span className="text-base">{monthName(f.month, { capital: true, year: true })}</span>
                        <span className="whitespace-nowrap text-base font-semibold tabular-nums">{money(Number(f.amount))}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Panel>

            {d.open.length > 0 && d.pix_key && (
              <Panel title="Pagar com PIX">
                <div className="grid gap-3">
                  <div className="rounded-xl bg-muted p-3">
                    <p className="break-all text-base font-semibold">{d.pix_key}</p>
                    {d.pix_beneficiary_name && <p className="text-sm text-muted-foreground">Favorecido: {d.pix_beneficiary_name}</p>}
                  </div>
                  <button type="button" onClick={() => copyPix(d.pix_key!)} className="btn-modern-green flex h-12 items-center justify-center gap-2 text-base text-brand-navy">
                    <Copy className="size-5" /> Copiar chave PIX
                  </button>
                  <p className="text-sm text-muted-foreground">Depois de pagar, mande o comprovante ao tesoureiro. A baixa aparece aqui quando ele registrar.</p>
                </div>
              </Panel>
            )}

            {d.paid.length > 0 && (
              <Panel title="Recibos">
                <ul className="divide-y rounded-xl border">
                  {d.paid.map(p => (
                    <li key={p.month}>
                      <button type="button" onClick={() => setReceipt(p)} className="flex min-h-12 w-full items-center gap-3 px-3 py-2 text-left hover:bg-muted/60">
                        <Check className="size-4 shrink-0 txt-gramado" aria-hidden />
                        <span className="min-w-0 flex-1">
                          <span className="block text-base">{monthName(p.month, { capital: true, year: true })}</span>
                          {p.paid_at && <span className="block text-[0.8125rem] text-muted-foreground">Pago em {formatDateBR(p.paid_at)}</span>}
                        </span>
                        {p.amount != null && <span className="whitespace-nowrap text-base font-semibold tabular-nums">{money(Number(p.amount))}</span>}
                        <span className="whitespace-nowrap text-sm font-semibold text-brand-navy underline-offset-2 dark:text-white">Recibo</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </Panel>
            )}

            {!d.has_phone && !phoneSaved && (
              <Panel title="Seu WhatsApp">
                <form onSubmit={savePhone} className="grid gap-3">
                  <p className="text-sm text-muted-foreground">O tesoureiro usa o número só para avisos de mensalidade do grupo.</p>
                  <label className="grid gap-1.5">
                    <span className="text-sm font-medium">DDD + número</span>
                    <Input type="tel" inputMode="tel" autoComplete="tel" placeholder="(41) 99999-0000" value={phone} onChange={e => setPhone(e.target.value)} />
                  </label>
                  <button type="submit" disabled={saving} className="btn-modern-green flex h-12 items-center justify-center gap-2 text-base text-brand-navy disabled:opacity-60">
                    <Phone className="size-5" /> {saving ? 'Salvando…' : 'Salvar WhatsApp'}
                  </button>
                </form>
              </Panel>
            )}
            {phoneSaved && <p className="card-modern p-4 text-base txt-gramado">WhatsApp salvo. Valeu!</p>}
          </>
        )}
        <p className="mt-4 text-center text-sm text-muted-foreground">Link pessoal: não repasse para outras pessoas.</p>
      </main>
      {d && receipt && <Receipt status={d} paid={receipt} onClose={() => setReceipt(null)} />}
    </div>
  )
}

function receiptText(d: Status, p: Paid): string {
  return [
    `*Recibo · ${d.group_name}*`,
    `Mensalidade de ${monthName(p.month, { capital: true, year: true })}`,
    `Jogador: ${d.name.trim()}`,
    p.amount != null ? `Valor: ${money(Number(p.amount))}` : null,
    p.paid_at ? `Pago em: ${formatDateBR(p.paid_at)}` : null,
    p.code ? `Código: ${p.code}` : null,
    '',
    'Emitido pelo PeladeiroPro',
  ].filter(x => x !== null).join('\n').replace(/\u00A0/g, ' ')
}

/** Recibo de uma mensalidade paga: para guardar, compartilhar ou salvar em PDF. */
function Receipt({ status: d, paid: p, onClose }: { status: Status; paid: Paid; onClose: () => void }) {
  useEffect(() => {
    document.body.classList.add('print-receipt')
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.classList.remove('print-receipt')
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  async function share() {
    const text = receiptText(d, p)
    try {
      if (navigator.share) await navigator.share({ title: `Recibo · ${monthName(p.month, { capital: true })}`, text })
      else {
        await navigator.clipboard.writeText(text)
        toast.success('Recibo copiado')
      }
    } catch (e) {
      if ((e as Error)?.name !== 'AbortError') toast.error('Não deu para compartilhar')
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-end sm:place-items-center">
      <button type="button" aria-label="Fechar o recibo" className="absolute inset-0 bg-brand-navy/50 backdrop-blur-[2px] print:hidden" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label="Recibo" className="relative w-full max-w-md p-3 sm:p-0">
        <article className="receipt-sheet overflow-hidden rounded-3xl bg-card shadow-2xl ring-1 ring-foreground/5">
          <header className="gradient-brand relative px-5 pb-5 pt-5 text-white">
            <div className="flex items-start justify-between gap-3">
              <Logo size="sm" variant="white" />
              <Crest name={d.group_name} crest={d.crest} size={48} className="drop-shadow-lg" />
            </div>
            <p className="mt-4 text-sm font-semibold uppercase tracking-wider text-white/70">Recibo de mensalidade</p>
            <p className="font-heading text-lg font-extrabold leading-tight">{d.group_name}</p>
          </header>
          <div className="relative px-5 py-5">
            <span className="absolute -top-6 right-5 grid size-12 place-items-center rounded-full bg-brand-green text-brand-navy shadow-lg">
              <SealCheck className="size-7" />
            </span>
            <p className="text-sm text-muted-foreground">Valor recebido</p>
            <p className="font-heading text-[2rem] font-extrabold leading-none tabular-nums txt-gramado">{p.amount != null ? money(Number(p.amount)) : '—'}</p>
            <dl className="mt-5 grid gap-2.5 text-base">
              <div className="flex justify-between gap-3 border-b pb-2.5"><dt className="text-muted-foreground">Jogador</dt><dd className="text-right font-semibold">{d.name.trim()}</dd></div>
              <div className="flex justify-between gap-3 border-b pb-2.5"><dt className="text-muted-foreground">Referente a</dt><dd className="text-right font-semibold">{monthName(p.month, { capital: true, year: true })}</dd></div>
              <div className="flex justify-between gap-3 border-b pb-2.5"><dt className="text-muted-foreground">Pago em</dt><dd className="text-right font-semibold tabular-nums">{p.paid_at ? formatDateBR(p.paid_at) : '—'}</dd></div>
              {p.code && <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Código</dt><dd className="text-right font-mono text-[0.9375rem] font-semibold tracking-wider">{p.code}</dd></div>}
            </dl>
            <p className="mt-5 text-[0.8125rem] text-muted-foreground">Pagamento registrado pelo tesoureiro do grupo no PeladeiroPro.</p>
          </div>
        </article>
        <div className="mt-3 grid grid-cols-[1fr_1fr_auto] gap-2 print:hidden">
          <button type="button" onClick={share} className="btn-modern-green flex h-12 items-center justify-center gap-2 text-base text-brand-navy">
            <Export className="size-5" /> Compartilhar
          </button>
          <button type="button" onClick={() => window.print()} className="flex h-12 items-center justify-center gap-2 rounded-xl border bg-card text-base font-semibold">
            <Printer className="size-5" /> PDF
          </button>
          <button type="button" onClick={onClose} aria-label="Fechar" className="grid size-12 place-items-center rounded-xl border bg-card">
            <X className="size-5" />
          </button>
        </div>
      </div>
    </div>
  )
}
