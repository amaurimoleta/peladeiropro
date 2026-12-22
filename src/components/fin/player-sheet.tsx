'use client'

// Ficha do jogador (card, atributos, cobrança e histórico), aberta de qualquer tela pelo nome do jogador.
import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { ChevronRight, Link2, MessageCircle, Send } from '@/components/fin/icons'
import { Button } from '@/components/ui/button'
import { useFinance, type FinFee } from '@/components/fin/finance-provider'
import { Chip, Modal } from '@/components/fin/ui'
import { MEMBER_TYPE_LABELS, monthName, money } from '@/lib/finance/core'
import * as A from '@/lib/finance/actions'
import { usePlayerLink } from '@/components/fin/player-link'
import { FeeSheet } from '@/components/fin/fee-sheet'
import { PlayerAttrs, PlayerCard, playerStats } from '@/components/fin/player-card'

interface Sheets { openPlayer: (memberId: string) => void; openPayment: (memberId: string, month: string) => void }
const Ctx = createContext<Sheets | null>(null)

const noop = () => {}
/** Abre a ficha do jogador. Fora do provedor (ex.: páginas públicas) não faz nada. */
export function usePlayerSheet() { return useContext(Ctx)?.openPlayer ?? noop }

export function PlayerSheetProvider({ children }: { children: React.ReactNode }) {
  const { data } = useFinance()
  const [memberId, setMemberId] = useState<string | null>(null)
  const [feeId, setFeeId] = useState<string | null>(null)
  const fees = data?.fees
  const openPlayer = useCallback((id: string) => { setFeeId(null); setMemberId(id) }, [])
  const openPayment = useCallback((id: string, month: string) => {
    const f = fees?.find(x => x.member_id === id && x.reference_month === month)
    if (f) setFeeId(f.id)
    else setMemberId(id)
  }, [fees])
  const value = useMemo(() => ({ openPlayer, openPayment }), [openPlayer, openPayment])
  const fee = feeId ? fees?.find(f => f.id === feeId) : undefined
  return (
    <Ctx.Provider value={value}>
      {children}
      {/* Aberto a partir da ficha, o lançamento volta para ela ao fechar. */}
      {fee
        ? <FeeSheet key={fee.id} fee={fee} pay onClose={() => setFeeId(null)} onOpenPlayer={openPlayer} />
        : memberId && <PlayerSheet memberId={memberId} onPay={f => setFeeId(f.id)} onClose={() => setMemberId(null)} />}
    </Ctx.Provider>
  )
}

/** Devedor clicável: abre direto o lançamento do pagamento do mês. Sem administrador (página pública), é só texto. */
export function DebtorChip({ id, name, month, className = '', children }: { id: string; name: string; month: string; className?: string; children?: React.ReactNode }) {
  const sheets = useContext(Ctx)
  if (!sheets) return <span className={className}>{name}{children}</span>
  return <button type="button" aria-label={`Lançar pagamento de ${name}`} onClick={() => sheets.openPayment(id, month)} className={`min-h-11 hover:brightness-125 active:scale-[0.97] ${className}`}>{name}{children}</button>
}

/** Nome do jogador clicável: abre a ficha. */
export function PlayerName({ id, name, className = '' }: { id: string; name: string; className?: string }) {
  const open = useContext(Ctx)?.openPlayer
  if (!open) return <span className={`min-w-0 truncate ${className}`}>{name}</span>
  return (
    <button type="button" onClick={e => { e.stopPropagation(); open(id) }} className={`relative min-w-0 truncate text-left underline-offset-4 before:absolute before:-inset-y-2.5 before:inset-x-0 before:content-[''] hover:underline focus-visible:underline ${className}`}>
      {name}
    </button>
  )
}

export function StatusChip({ fee, today }: { fee: FinFee; today: string }) {
  if (fee.status === 'paid') return <Chip kind="pago">Pago</Chip>
  if (fee.status === 'waived' || fee.status === 'dm_leave') return <Chip kind="disp">{fee.status === 'dm_leave' ? 'DM' : fee.waiver_reason && fee.waiver_reason.length < 12 ? fee.waiver_reason : 'Dispensado'}</Chip>
  return <Chip kind="aberto">{fee.due_date < today ? 'Atrasado' : 'Em aberto'}</Chip>
}

function PlayerSheet({ memberId, onPay, onClose }: { memberId: string; onPay: (fee: FinFee) => void; onClose: () => void }) {
  const { data, today, supabase } = useFinance()
  const d = data!
  const member = d.members.find(m => m.id === memberId)
  const playerLink = usePlayerLink(supabase, memberId)
  if (!member) return null
  const history = d.fees.filter(f => f.member_id === memberId).sort((a, b) => b.reference_month.localeCompare(a.reference_month))
  const open = A.openFeesOf(d, memberId)
  const owed = open.reduce((s, f) => s + f.amount, 0)
  const paid = history.filter(f => f.status === 'paid')
  const link = open.length ? A.chargeHref(d, member, open, playerLink) : null
  const rankMembers = d.members.filter(m => m.member_type === 'mensalista').map(m => ({ id: m.id, name: m.name }))
  const stats = playerStats(memberId, d.fees, rankMembers, today)
  const posLabel = (member.position || (member.member_type === 'isento' ? 'ISE' : member.member_type === 'avulso' ? 'AVU' : 'MEN')).slice(0, 3).toUpperCase()
  const shareLink = playerLink
    ? (member.phone ? A.whatsappLink(member.phone, A.playerLinkMessage(d, member, playerLink)) : null) ?? A.whatsappShare(A.playerLinkMessage(d, member, playerLink))
    : null
  async function copyLink() {
    if (!playerLink) return
    try { await navigator.clipboard.writeText(playerLink); toast.success('Link do jogador copiado') } catch { toast.error('Não deu para copiar o link') }
  }

  return (
    <Modal open onOpenChange={o => !o && onClose()} title={member.name} description={`${MEMBER_TYPE_LABELS[member.member_type] || member.member_type} · ${paid.length} mensalidade${paid.length === 1 ? '' : 's'} paga${paid.length === 1 ? '' : 's'}`}>
      <div className="grid gap-4">
        <div className="grid items-center gap-4 rounded-2xl bg-[radial-gradient(ellipse_at_top,rgba(0,200,83,0.14),transparent_70%)] py-2 sm:grid-cols-[auto_1fr]">
          <PlayerCard name={member.name} photoUrl={member.photo_url} avatar={member.avatar} positionLabel={posLabel} stats={stats} groupName={d.group.name} crest={d.group.crest} width={260} />
          <div className="grid gap-2">
            <p className="text-[0.75rem] font-bold uppercase tracking-wider text-muted-foreground">Atributos{stats.rank ? ` · ${stats.rank}º no ranking geral` : ''}</p>
            <PlayerAttrs stats={stats} />
          </div>
        </div>
        <div className="rounded-xl bg-muted p-4">
          {owed > 0 ? (
            <p className="text-base">Deve <span className="whitespace-nowrap font-heading text-lg font-extrabold txt-debito">{money(owed)}</span> em {open.length} {open.length > 1 ? 'meses' : 'mês'}</p>
          ) : (
            <p className="text-base font-semibold txt-gramado">Em dia</p>
          )}
        </div>
        {open.length > 0 && link && (
          <>
            <a href={link} target="_blank" rel="noreferrer" className="btn-modern-green flex h-12 items-center justify-center gap-2 text-base text-brand-navy"><MessageCircle className="size-5" /> Cobrar no WhatsApp</a>
            {!member.phone && <p className="-mt-2 text-sm text-muted-foreground">Sem WhatsApp cadastrado: você escolhe o contato. Pela página da cobrança ele cadastra o número.</p>}
          </>
        )}
        <div className="grid gap-2 rounded-xl border p-3">
          <p className="text-sm text-muted-foreground">Link do jogador: ele vê o que está em aberto, copia o PIX{member.phone ? '' : ' e cadastra o WhatsApp'}, sem login.</p>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" className="h-11" disabled={!playerLink} onClick={copyLink}><Link2 className="size-4" /> Copiar link</Button>
            {shareLink ? (
              <a href={shareLink} target="_blank" rel="noreferrer" className="flex h-11 items-center justify-center gap-2 rounded-xl border text-base font-medium hover:bg-muted"><Send className="size-4" /> Enviar</a>
            ) : (
              <Button variant="outline" className="h-11" disabled><Send className="size-4" /> Enviar</Button>
            )}
          </div>
        </div>
        <ul className="max-h-72 divide-y overflow-y-auto rounded-xl border">
          {history.map(f => {
            const unpaid = f.status === 'pending' || f.status === 'overdue'
            const row = (
              <>
                <span className="text-base">{monthName(f.reference_month, { capital: true })}</span>
                <span className="flex items-center gap-2">
                  <span className="whitespace-nowrap text-sm tabular-nums">{f.status === 'waived' || f.status === 'dm_leave' ? '—' : money(f.amount)}</span>
                  <StatusChip fee={f} today={today} />
                  {unpaid && <ChevronRight className="-mr-1 size-4 text-muted-foreground" aria-hidden />}
                </span>
              </>
            )
            return (
              <li key={f.id}>
                {unpaid
                  ? <button type="button" aria-label={`Lançar pagamento de ${monthName(f.reference_month)}`} onClick={() => onPay(f)} className="flex min-h-11 w-full items-center justify-between gap-3 px-3 py-2 text-left hover:bg-muted">{row}</button>
                  : <div className="flex items-center justify-between gap-3 px-3 py-2">{row}</div>}
              </li>
            )
          })}
          {history.length === 0 && <li className="px-3 py-4 text-center text-base text-muted-foreground">Nenhuma mensalidade ainda.</li>}
        </ul>
      </div>
    </Modal>
  )
}

