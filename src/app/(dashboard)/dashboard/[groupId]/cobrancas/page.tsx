'use client'

import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Link2, ListChecks, Lock, MessageCircle, Plus, Receipt, Send, Ticket, Trash2, UserRound } from '@/components/fin/icons'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useFinance, type FinFee, type FinGuest } from '@/components/fin/finance-provider'
import { Amount, Avatar, Chip, Empty, Medal, Field, FilterChips, LoadingPage, Modal, MonthNav, NativeSelect, PageTitle, Segmented, parseAmount } from '@/components/fin/ui'
import { MEMBER_TYPE_LABELS, type Month, WAIVER_LABELS, WAIVER_REASONS, type WaiverReason, addMonths, formatDateBR, monthName, monthShort, money, priceAt, waiverLabel } from '@/lib/finance/core'
import * as A from '@/lib/finance/actions'
import { usePlayerLink } from '@/components/fin/player-link'
import { PlayerAttrs, PlayerCard, playerStats } from '@/components/fin/player-card'

type Filter = 'todos' | 'aberto' | 'pago' | 'disp'

export default function CobrancasPage() {
  const params = useSearchParams()
  const { data, thisMonth, error } = useFinance()
  const [month, setMonth] = useState<Month>(thisMonth)
  const aba = params.get('aba')
  const [tab, setTab] = useState<'mensalistas' | 'grade' | 'avulsos'>(aba === 'avulsos' ? 'avulsos' : aba === 'grade' ? 'grade' : 'mensalistas')

  if (error) return <p className="txt-debito">Erro ao carregar: {error}</p>
  if (!data) return <LoadingPage />

  return (
    <div>
      <PageTitle icon={Receipt} tone="gramado" title="Cobranças" subtitle="Mensalidades e avulsos do mês" />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <MonthNav month={month} onChange={setMonth} max={addMonths(thisMonth, 2)} />
        <Segmented value={tab} onChange={setTab} options={[{ value: 'mensalistas', label: 'Mensalistas' }, { value: 'grade', label: 'Grade' }, { value: 'avulsos', label: 'Avulsos' }]} />
      </div>
      {tab === 'mensalistas' ? <Mensalistas month={month} /> : tab === 'grade' ? <Grade month={month} /> : <Avulsos month={month} />}
    </div>
  )
}

function Mensalistas({ month }: { month: Month }) {
  const { data, supabase, reload, today } = useFinance()
  const [filter, setFilter] = useState<Filter>('todos')
  const [sel, setSel] = useState<FinFee | null>(null)
  const [player, setPlayer] = useState<string | null>(null)
  const [picking, setPicking] = useState(false)
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const [batchOpen, setBatchOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const d = data!
  const closed = A.isClosed(d, month)

  const byId = useMemo(() => new Map(d.members.map(m => [m.id, m])), [d.members])
  const fees = d.fees.filter(f => f.reference_month === month).sort((a, b) => (byId.get(a.member_id)?.name || '').localeCompare(byId.get(b.member_id)?.name || '', 'pt-BR'))
  const missing = A.missingFees(d, month)
  const price = priceAt(d.prices, 'mensalidade', month)
  const groups = {
    aberto: fees.filter(f => f.status === 'pending' || f.status === 'overdue'),
    pago: fees.filter(f => f.status === 'paid'),
    disp: fees.filter(f => f.status === 'waived' || f.status === 'dm_leave'),
  }
  const shown = filter === 'todos' ? fees : groups[filter]
  const charged = groups.aberto.length + groups.pago.length
  const pct = charged ? Math.round((groups.pago.length / charged) * 100) : 0

  async function generate() {
    setBusy(true)
    try {
      const n = await A.generateFees(supabase, d, month)
      toast.success(`${n} cobrança${n > 1 ? 's' : ''} gerada${n > 1 ? 's' : ''} para ${monthName(month)}`)
      await reload()
    } catch (e) {
      toast.error('Não consegui gerar', { description: (e as Error).message })
    } finally {
      setBusy(false)
    }
  }

  function toggle(id: string) {
    setPicked(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }
  function stopPicking() {
    setPicking(false)
    setPicked(new Set())
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      {closed && <ClosedNotice month={month} />}
      {!closed && missing.length > 0 && (
        <div className="card-modern flex flex-wrap items-center gap-3 p-4">
          <p className="min-w-[12rem] flex-1 text-base">
            {fees.length === 0 ? 'As cobranças deste mês ainda não foram geradas.' : `${missing.length} mensalista${missing.length > 1 ? 's' : ''} sem cobrança neste mês.`}
            <span className="block text-sm text-muted-foreground">
              {missing.length} × {price !== null ? money(price) : 'valor não definido'} (valor vigente em {monthName(month, { year: false })})
            </span>
          </p>
          <Button onClick={generate} disabled={busy || price === null} className="btn-modern-green h-11 w-full text-brand-navy sm:w-auto">
            Gerar {missing.length} cobrança{missing.length > 1 ? 's' : ''}
          </Button>
        </div>
      )}

      {fees.length > 0 && (
        <div className="card-modern grid gap-3 p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <p className="text-base"><span className="font-heading text-xl font-extrabold tabular-nums">{groups.pago.length}</span> de {charged} pagas</p>
            <p className="text-sm text-muted-foreground">
              <span className="whitespace-nowrap txt-gramado font-semibold">{money(groups.pago.reduce((s, f) => s + f.amount, 0))}</span> recebido
              {groups.aberto.length > 0 && <> · <span className="whitespace-nowrap txt-debito font-semibold">{money(groups.aberto.reduce((s, f) => s + f.amount, 0))}</span> em aberto</>}
            </p>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-[#FF0039]/15" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Mensalidades pagas">
            <div className="h-full rounded-full bg-brand-green" style={{ width: `${pct}%` }} />
          </div>
          {groups.disp.length > 0 && <p className="text-sm text-muted-foreground">{groups.disp.length} dispensado{groups.disp.length > 1 ? 's' : ''} no mês (fora da conta).</p>}
        </div>
      )}

      {fees.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <FilterChips
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'todos', label: 'Todos', count: fees.length },
              { value: 'aberto', label: 'Em aberto', count: groups.aberto.length },
              { value: 'pago', label: 'Pagos', count: groups.pago.length },
              { value: 'disp', label: 'Dispensados', count: groups.disp.length },
            ]}
          />
          {!closed && groups.aberto.length > 1 && (
            picking
              ? <Button variant="outline" onClick={stopPicking}>Cancelar seleção</Button>
              : <Button variant="outline" onClick={() => { setPicking(true); setFilter('aberto') }}><ListChecks className="size-5" /> Marcar vários</Button>
          )}
        </div>
      )}

      {fees.length === 0 && missing.length === 0 ? (
        <Empty icon={UserRound} title="Nenhum mensalista neste mês" text="Cadastre mensalistas na aba Grupo ou diga ao copiloto: “adiciona Lucas Prado como mensalista”." />
      ) : fees.length > 0 && (
        <div className="card-modern overflow-hidden p-0">
          <div className="hidden grid-cols-[minmax(0,1fr)_9rem_8rem_8rem] gap-3 border-b px-4 py-2 text-sm font-semibold text-muted-foreground sm:grid">
            <span>Jogador</span><span>Data</span><span>Situação</span><span className="text-right">Valor</span>
          </div>
          <ul className="divide-y">
            {shown.map(f => {
              const m = byId.get(f.member_id)
              const isOpen = f.status === 'pending' || f.status === 'overdue'
              const canPick = picking && isOpen
              const info = f.status === 'paid' && f.paid_at ? `Pago em ${formatDateBR(f.paid_at)}` : f.status === 'waived' || f.status === 'dm_leave' ? waiverLabel(f) : `Vence ${formatDateBR(f.due_date)}`
              return (
                <li key={f.id} className="flex items-stretch">
                  {picking && (
                    <label className={`grid w-12 shrink-0 place-items-center ${canPick ? 'cursor-pointer' : 'opacity-30'}`}>
                      <input type="checkbox" disabled={!canPick} checked={picked.has(f.id)} onChange={() => toggle(f.id)} aria-label={`Selecionar ${m?.name || 'jogador'}`} className="size-5 accent-[#00C853]" />
                    </label>
                  )}
                  <button
                    type="button"
                    onClick={() => (canPick ? toggle(f.id) : picking ? undefined : setSel(f))}
                    className={`flex min-w-0 flex-1 items-center gap-3 py-3 text-left hover:bg-muted/60 sm:grid sm:grid-cols-[auto_minmax(0,1fr)_9rem_8rem_8rem] ${picking ? 'pr-4' : 'px-4'}`}
                  >
                    <Avatar name={m?.name || '?'} photo={m?.photo_url} status={f.status === 'paid' ? 'pago' : isOpen ? 'aberto' : 'disp'} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-base font-medium leading-snug">{m?.name || 'Jogador removido'}</span>
                      <span className="block text-sm text-muted-foreground sm:hidden">{info}</span>
                    </span>
                    <span className="hidden text-sm text-muted-foreground sm:block">{info}</span>
                    <span className="hidden sm:block"><StatusChip fee={f} today={today} /></span>
                    <span className="flex shrink-0 flex-col items-end gap-1">
                      <span className="whitespace-nowrap text-base font-semibold tabular-nums">{f.status === 'waived' || f.status === 'dm_leave' ? '—' : money(f.amount)}</span>
                      <span className="sm:hidden"><StatusChip fee={f} today={today} /></span>
                    </span>
                  </button>
                </li>
              )
            })}
            {shown.length === 0 && <li className="px-4 py-6 text-center text-base text-muted-foreground">Nada aqui neste filtro.</li>}
          </ul>
        </div>
      )}

      {picking && picked.size > 0 && (
        <div className="sticky bottom-24 z-30 flex items-center justify-between gap-3 rounded-2xl bg-brand-navy p-3 pl-4 text-white shadow-lg min-[450px]:bottom-4">
          <span className="text-base">{picked.size} selecionada{picked.size > 1 ? 's' : ''} · {money(fees.filter(f => picked.has(f.id)).reduce((s, f) => s + f.amount, 0))}</span>
          <Button onClick={() => setBatchOpen(true)} className="btn-modern-green h-11 text-brand-navy">Marcar como pagas</Button>
        </div>
      )}

      {sel && <FeeSheet fee={sel} onClose={() => setSel(null)} onOpenPlayer={id => { setSel(null); setPlayer(id) }} />}
      {player && <PlayerSheet memberId={player} onClose={() => setPlayer(null)} />}
      {batchOpen && <BatchPay feeIds={[...picked]} onClose={() => setBatchOpen(false)} onDone={stopPicking} />}
    </div>
  )
}

function ClosedNotice({ month }: { month: Month }) {
  return (
    <div className="card-modern flex items-start gap-3 p-4">
      <Lock className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
      <p className="text-base">
        {monthName(month, { capital: true })} está fechado. Para alterar lançamentos, reabra o mês na Prestação de contas.
      </p>
    </div>
  )
}

function BatchPay({ feeIds, onClose, onDone }: { feeIds: string[]; onClose: () => void; onDone: () => void }) {
  const { data, supabase, reload, today } = useFinance()
  const d = data!
  const [date, setDate] = useState(today)
  const [busy, setBusy] = useState(false)
  const fees = d.fees.filter(f => feeIds.includes(f.id))
  const names = fees.map(f => d.members.find(m => m.id === f.member_id)?.name.split(' ')[0] || '?')

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      const undo = await A.payFeesBatch(supabase, d, { feeIds, date })
      await reload()
      toast.success(`${fees.length} mensalidades pagas`, {
        action: { label: 'Desfazer', onClick: () => void undo().then(reload).then(() => toast('Lançamento desfeito')) },
      })
      onDone()
      onClose()
    } catch (err) {
      toast.error('Não consegui salvar', { description: (err as Error).message })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal open onOpenChange={o => !o && onClose()} title={`Marcar ${fees.length} como pagas`} description={`${names.join(', ')} · total ${money(fees.reduce((s, f) => s + f.amount, 0))}`}>
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Pagas em"><Input type="date" value={date} max={today} onChange={e => setDate(e.target.value)} required /></Field>
        <Button type="submit" disabled={busy} className="btn-modern-green h-12 text-base text-brand-navy">Confirmar</Button>
      </form>
    </Modal>
  )
}

/** Ficha do jogador: histórico mês a mês, quanto deve e atalho para cobrar. */
function PlayerSheet({ memberId, onClose }: { memberId: string; onClose: () => void }) {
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
            <p className="text-base">Deve <span className="whitespace-nowrap font-heading text-lg font-extrabold txt-debito">{money(owed)}</span> em {open.length} mês{open.length > 1 ? 'es' : ''}</p>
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
          {history.map(f => (
            <li key={f.id} className="flex items-center justify-between gap-3 px-3 py-2">
              <span className="text-base">{monthName(f.reference_month, { capital: true })}</span>
              <span className="flex items-center gap-2">
                <span className="whitespace-nowrap text-sm tabular-nums">{f.status === 'waived' || f.status === 'dm_leave' ? '—' : money(f.amount)}</span>
                <StatusChip fee={f} today={today} />
              </span>
            </li>
          ))}
          {history.length === 0 && <li className="px-3 py-4 text-center text-base text-muted-foreground">Nenhuma mensalidade ainda.</li>}
        </ul>
      </div>
    </Modal>
  )
}

/** Grade jogador × mês: últimos 6 meses até o mês escolhido, com o total devido. */
function Grade({ month }: { month: Month }) {
  const { data, today } = useFinance()
  const d = data!
  const [player, setPlayer] = useState<string | null>(null)
  const months = Array.from({ length: 6 }, (_, i) => addMonths(month, i - 5))
  const people = d.members
    .filter(m => m.member_type === 'mensalista' && (m.status === 'active' || d.fees.some(f => f.member_id === m.id && months.includes(f.reference_month))))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
  const cell = new Map(d.fees.map(f => [`${f.member_id}|${f.reference_month}`, f]))
  const tone = (f?: FinFee) => {
    if (!f) return { cls: 'bg-muted text-muted-foreground', label: '·', title: 'Sem cobrança' }
    if (f.status === 'paid') return { cls: 'bg-brand-green/25 text-brand-navy dark:text-white', label: '✓', title: 'Pago' }
    if (f.status === 'waived' || f.status === 'dm_leave') return { cls: 'bg-muted text-muted-foreground', label: f.status === 'dm_leave' ? 'DM' : 'D', title: waiverLabel(f) }
    return f.due_date < today ? { cls: 'bg-[#FF0039] text-white', label: '!', title: 'Atrasado' } : { cls: 'bg-[#FF0039]/20 txt-debito', label: '○', title: 'Em aberto' }
  }

  if (!people.length) return <Empty title="Nenhum mensalista" text="Cadastre jogadores na aba Grupo." />
  return (
    <div className="grid grid-cols-1 gap-3">
      <p className="text-sm text-muted-foreground">✓ pago · ○ em aberto · ! atrasado · DM/D dispensado. Toque no nome para ver a ficha.</p>
      <div className="card-modern overflow-x-auto p-0">
        <table className="w-full min-w-[34rem] border-collapse text-sm">
          <thead>
            <tr className="border-b text-muted-foreground">
              <th scope="col" className="sticky left-0 bg-card px-3 py-2 text-left font-semibold">Jogador</th>
              {months.map(m => <th key={m} scope="col" className="px-1 py-2 text-center font-semibold">{monthShort(m)}</th>)}
              <th scope="col" className="px-3 py-2 text-right font-semibold">Deve</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {people.map(p => {
              const owed = A.openFeesOf(d, p.id).reduce((s, f) => s + f.amount, 0)
              return (
                <tr key={p.id}>
                  <th scope="row" className="sticky left-0 max-w-[9rem] bg-card px-3 py-1.5 text-left font-medium">
                    <button type="button" onClick={() => setPlayer(p.id)} className="block w-full truncate text-left text-base hover:underline">{p.name}</button>
                  </th>
                  {months.map(m => {
                    const t = tone(cell.get(`${p.id}|${m}`))
                    return <td key={m} className="px-1 py-1.5 text-center"><span title={t.title} className={`inline-grid size-8 place-items-center rounded-lg text-xs font-bold ${t.cls}`}>{t.label}</span></td>
                  })}
                  <td className={`whitespace-nowrap px-3 py-1.5 text-right font-semibold tabular-nums ${owed > 0 ? 'txt-debito' : 'text-muted-foreground'}`}>{owed > 0 ? money(owed) : '—'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {player && <PlayerSheet memberId={player} onClose={() => setPlayer(null)} />}
    </div>
  )
}

function StatusChip({ fee, today }: { fee: FinFee; today: string }) {
  if (fee.status === 'paid') return <Chip kind="pago">Pago</Chip>
  if (fee.status === 'waived' || fee.status === 'dm_leave') return <Chip kind="disp">{fee.status === 'dm_leave' ? 'DM' : fee.waiver_reason && fee.waiver_reason.length < 12 ? fee.waiver_reason : 'Dispensado'}</Chip>
  return <Chip kind="aberto">{fee.due_date < today ? 'Atrasado' : 'Em aberto'}</Chip>
}

function FeeSheet({ fee, onClose, onOpenPlayer }: { fee: FinFee; onClose: () => void; onOpenPlayer: (memberId: string) => void }) {
  const { data, supabase, reload, today } = useFinance()
  const d = data!
  const member = d.members.find(m => m.id === fee.member_id)
  const [mode, setMode] = useState<'menu' | 'pagar' | 'dispensar'>('menu')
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

function Avulsos({ month }: { month: Month }) {
  const { data, supabase, reload, today } = useFinance()
  const d = data!
  const [adding, setAdding] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const closed = A.isClosed(d, month)
  const list = d.guests.filter(g => g.match_date.slice(0, 7) === month)
  const paid = list.filter(g => g.paid)
  const open = list.filter(g => !g.paid)

  async function toggle(g: FinGuest) {
    setBusyId(g.id)
    try {
      await A.setGuestPaid(supabase, g.id, !g.paid, today)
      await reload()
    } catch (e) {
      toast.error('Não consegui salvar', { description: (e as Error).message })
    } finally {
      setBusyId(null)
    }
  }

  async function remove(g: FinGuest) {
    if (!window.confirm(`Apagar o avulso de ${g.name} em ${formatDateBR(g.match_date)}?`)) return
    setBusyId(g.id)
    try {
      await A.deleteGuest(supabase, g.id)
      await reload()
      toast.success('Avulso apagado')
    } catch (e) {
      toast.error('Não consegui apagar', { description: (e as Error).message })
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      {closed && <ClosedNotice month={month} />}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-base">
          <Amount value={paid.reduce((s, g) => s + g.amount, 0)} tone="in" className="font-semibold" /> recebido
          {open.length > 0 && <> · <Amount value={open.reduce((s, g) => s + g.amount, 0)} className="font-semibold txt-debito" /> em aberto</>}
        </p>
        <Button onClick={() => setAdding(true)} disabled={closed} className="bg-brand-navy text-white hover:bg-brand-navy-light">
          <Plus className="size-5" /> Avulso do dia
        </Button>
      </div>

      {list.length === 0 ? (
        <Empty icon={Ticket} title="Nenhum avulso neste mês" text="Toque em “Avulso do dia” ou diga ao copiloto: “Pedro jogou de avulso hoje e pagou 30”." />
      ) : (
        <ul className="card-modern divide-y overflow-hidden p-0">
          {list.map(g => (
            <li key={g.id} className="flex items-center gap-3 py-2.5 pl-4 pr-2">
              <Medal icon={Ticket} tone={g.paid ? 'gramado' : 'debito'} />
              <span className="min-w-0 flex-1">
                <span className="block text-base font-medium leading-snug">{g.name}</span>
                <span className="block text-sm text-muted-foreground">Jogo em {formatDateBR(g.match_date)}</span>
              </span>
              <span className="flex shrink-0 flex-col items-end gap-1">
                <span className="whitespace-nowrap text-base font-semibold tabular-nums">{money(g.amount)}</span>
                <button type="button" disabled={closed || busyId === g.id} onClick={() => toggle(g)} aria-label={g.paid ? 'Marcar como em aberto' : 'Marcar como pago'}>
                  {g.paid ? <Chip kind="pago">Pago</Chip> : <Chip kind="aberto">Em aberto</Chip>}
                </button>
              </span>
              <button type="button" onClick={() => remove(g)} disabled={closed || busyId === g.id} aria-label={`Apagar avulso de ${g.name}`} className="grid size-11 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:txt-debito">
                <Trash2 className="size-5" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {adding && <GuestForm month={month} onClose={() => setAdding(false)} />}
    </div>
  )
}

function GuestForm({ month, onClose }: { month: Month; onClose: () => void }) {
  const { data, supabase, reload, today } = useFinance()
  const d = data!
  const avulsos = d.members.filter(m => m.member_type === 'avulso' && m.status === 'active')
  const defaultDate = month === today.slice(0, 7) ? today : `${month}-01`
  const [who, setWho] = useState<string>(avulsos[0]?.id || 'novo')
  const [name, setName] = useState('')
  const [date, setDate] = useState(defaultDate)
  const [amount, setAmount] = useState(String(priceAt(d.prices, 'avulso', month) ?? ''))
  const [paid, setPaid] = useState(true)
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const v = parseAmount(amount)
    if (v === null) return toast.error('Valor inválido')
    const member = avulsos.find(a => a.id === who)
    const nm = member ? member.name : name.trim()
    if (!nm) return toast.error('Informe o nome')
    setBusy(true)
    try {
      await A.addGuest(supabase, d, { memberId: member?.id || null, name: nm, date, amount: v, paid })
      await reload()
      toast.success('Avulso lançado')
      onClose()
    } catch (err) {
      toast.error('Não consegui lançar', { description: (err as Error).message })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal open onOpenChange={o => !o && onClose()} title="Avulso do dia">
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Jogador">
          <NativeSelect value={who} onChange={e => setWho(e.target.value)}>
            {avulsos.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
            <option value="novo">+ Novo avulso</option>
          </NativeSelect>
        </Field>
        {who === 'novo' && <Field label="Nome e sobrenome" hint="Fica cadastrado como avulso no grupo."><Input value={name} onChange={e => setName(e.target.value)} required /></Field>}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Jogo em"><Input type="date" value={date} onChange={e => setDate(e.target.value)} required /></Field>
          <Field label="Valor (R$)"><Input inputMode="decimal" value={amount} onChange={e => setAmount(e.target.value)} required /></Field>
        </div>
        <label className="flex min-h-11 items-center gap-3 text-base">
          <input type="checkbox" checked={paid} onChange={e => setPaid(e.target.checked)} className="size-5 accent-[#00C853]" />
          Já pagou
        </label>
        <Button type="submit" disabled={busy} className="btn-modern-green h-12 text-base text-brand-navy">Lançar avulso</Button>
      </form>
    </Modal>
  )
}
