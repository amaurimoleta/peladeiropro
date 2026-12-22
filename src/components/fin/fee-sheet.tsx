'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { MessageCircle } from '@/components/fin/icons'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useFinance, type FinFee } from '@/components/fin/finance-provider'
import { Field, Modal, NativeSelect, parseAmount } from '@/components/fin/ui'
import { WAIVER_LABELS, WAIVER_REASONS, type WaiverReason, formatDateBR, monthName, money, priceAt, waiverLabel } from '@/lib/finance/core'
import * as A from '@/lib/finance/actions'
import { usePlayerLink } from '@/components/fin/player-link'

/** Janela de uma mensalidade: pagar, dispensar, cobrar ou desfazer. Com `pay`, já abre no lançamento do pagamento. */
export function FeeSheet({ fee, pay = false, onClose, onOpenPlayer }: { fee: FinFee; pay?: boolean; onClose: () => void; onOpenPlayer: (memberId: string) => void }) {
  const { data, supabase, reload, today } = useFinance()
  const d = data!
  const member = d.members.find(m => m.id === fee.member_id)
  const [mode, setMode] = useState<'menu' | 'pagar' | 'dispensar'>(pay && !A.isClosed(d, fee.reference_month) && (fee.status === 'pending' || fee.status === 'overdue') ? 'pagar' : 'menu')
  const [date, setDate] = useState(today)
  const [amount, setAmount] = useState(String(fee.amount || priceAt(d.prices, 'mensalidade', fee.reference_month) || ''))
  const [reason, setReason] = useState<WaiverReason>('DM')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  async function run(fn: () => Promise<unknown>, ok: string) {
    setBusy(true)
    try {
      await fn()
      toast.success(ok)
      await reload()
      onClose()
    } catch (e) {
      toast.error('Não consegui salvar', { description: (e as Error).message })
    } finally {
      setBusy(false)
    }
  }

  const title = `${member?.name || 'Jogador'} · ${monthName(fee.reference_month, { year: false })}`
  const isOpen = fee.status === 'pending' || fee.status === 'overdue'
  const playerLink = usePlayerLink(supabase, isOpen ? member?.id : null)
  const isWaived = fee.status === 'waived' || fee.status === 'dm_leave'
  const closed = A.isClosed(d, fee.reference_month)
  const wa = isOpen && member ? A.chargeHref(d, member, A.openFeesOf(d, member.id), playerLink) : null

  return (
    <Modal open onOpenChange={o => !o && onClose()} title={title} description={isWaived ? `Dispensado: ${waiverLabel(fee)}` : fee.status === 'paid' ? `Pago em ${formatDateBR(fee.paid_at || '')} · ${money(fee.amount)}` : `Em aberto · ${money(fee.amount)}`}>
      {mode === 'menu' && (
        <div className="grid gap-2">
          {closed && <p className="text-base text-muted-foreground">Mês fechado. Reabra na Prestação de contas para alterar.</p>}
          {!closed && isOpen && (
            <>
              <Button onClick={() => setMode('pagar')} className="btn-modern-green h-12 text-base text-brand-navy">Marcar como pago</Button>
              <Button variant="outline" onClick={() => setMode('dispensar')} className="h-12">Dispensar neste mês</Button>
            </>
          )}
          {wa && (
            <a href={wa} target="_blank" rel="noreferrer" className="flex h-12 items-center justify-center gap-2 rounded-xl border text-base font-semibold hover:bg-muted"><MessageCircle className="size-5" /> Cobrar no WhatsApp</a>
          )}
          {!closed && fee.status === 'paid' && (
            <Button variant="outline" disabled={busy} onClick={() => run(() => A.unpayFee(supabase, d, fee), 'Pagamento desfeito')} className="h-12">
              Desfazer pagamento
            </Button>
          )}
          {!closed && isWaived && (
            <Button variant="outline" disabled={busy} onClick={() => run(() => A.unwaiveFee(supabase, d, fee), 'Voltou a cobrar')} className="h-12">
              Voltar a cobrar ({money(priceAt(d.prices, 'mensalidade', fee.reference_month) ?? 0)})
            </Button>
          )}
          {member && <Button variant="ghost" onClick={() => onOpenPlayer(member.id)} className="h-11">Ver ficha de {member.name.split(' ')[0]}</Button>}
        </div>
      )}

      {mode === 'pagar' && (
        <form
          className="grid gap-4"
          onSubmit={e => {
            e.preventDefault()
            const v = parseAmount(amount)
            if (v === null) return toast.error('Valor inválido')
            run(() => A.payFee(supabase, d, { memberId: fee.member_id, month: fee.reference_month, feeId: fee.id, date, amount: v }), 'Pagamento lançado')
          }}
        >
          <Field label="Pago em"><Input type="date" value={date} max={today} onChange={e => setDate(e.target.value)} required /></Field>
          <Field label="Valor (R$)"><Input inputMode="decimal" value={amount} onChange={e => setAmount(e.target.value)} required /></Field>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => setMode('menu')} className="flex-1">Voltar</Button>
            <Button type="submit" disabled={busy} className="btn-modern-green flex-1 text-brand-navy">Confirmar</Button>
          </div>
        </form>
      )}

      {mode === 'dispensar' && (
        <form
          className="grid gap-4"
          onSubmit={e => {
            e.preventDefault()
            run(() => A.waiveFees(supabase, d, { memberId: fee.member_id, months: [fee.reference_month], reason, note }), 'Mensalidade dispensada')
          }}
        >
          <Field label="Motivo">
            <NativeSelect value={reason} onChange={e => setReason(e.target.value as WaiverReason)}>
              {WAIVER_REASONS.map(r => <option key={r} value={r}>{WAIVER_LABELS[r]}</option>)}
            </NativeSelect>
          </Field>
          {reason === 'Outro' && <Field label="Qual motivo?"><Input value={note} onChange={e => setNote(e.target.value)} placeholder="Ex.: Trabalho" maxLength={40} /></Field>}
          <p className="text-sm text-muted-foreground">Dispensado não entra no previsto nem no “em aberto”. Dá para voltar a cobrar depois.</p>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => setMode('menu')} className="flex-1">Voltar</Button>
            <Button type="submit" disabled={busy} className="flex-1 bg-brand-navy text-white hover:bg-brand-navy-light">Dispensar</Button>
          </div>
        </form>
      )}
    </Modal>
  )
}
