'use client'

import { useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useFinance, type FinFee, type FinGuest } from '@/components/fin/finance-provider'
import { Amount, Chip, Empty, Field, FilterChips, LoadingPage, Modal, MonthNav, NativeSelect, PageTitle, Segmented, parseAmount } from '@/components/fin/ui'
import { type Month, WAIVER_LABELS, WAIVER_REASONS, type WaiverReason, addMonths, formatDateBR, monthName, money, priceAt, waiverLabel } from '@/lib/finance/core'
import * as A from '@/lib/finance/actions'

type Filter = 'todos' | 'aberto' | 'pago' | 'disp'

export default function CobrancasPage() {
  const params = useSearchParams()
  const { data, thisMonth, error } = useFinance()
  const [month, setMonth] = useState<Month>(thisMonth)
  const [tab, setTab] = useState<'mensalistas' | 'avulsos'>(params.get('aba') === 'avulsos' ? 'avulsos' : 'mensalistas')

  if (error) return <p className="txt-debito">Erro ao carregar: {error}</p>
  if (!data) return <LoadingPage />

  return (
    <div>
      <PageTitle title="Cobranças" subtitle="Mensalidades e avulsos do mês" />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <MonthNav month={month} onChange={setMonth} max={addMonths(thisMonth, 2)} />
        <Segmented value={tab} onChange={setTab} options={[{ value: 'mensalistas', label: 'Mensalistas' }, { value: 'avulsos', label: 'Avulsos' }]} />
      </div>
      {tab === 'mensalistas' ? <Mensalistas month={month} /> : <Avulsos month={month} />}
    </div>
  )
}

function Mensalistas({ month }: { month: Month }) {
  const { data, supabase, reload, today } = useFinance()
  const [filter, setFilter] = useState<Filter>('todos')
  const [sel, setSel] = useState<FinFee | null>(null)
  const [busy, setBusy] = useState(false)
  const d = data!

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

  return (
    <div className="grid grid-cols-1 gap-4">
      {missing.length > 0 && (
        <div className="card-modern flex flex-wrap items-center gap-3 border-l-0 p-4">
          <p className="flex-1 text-base">
            {fees.length === 0 ? 'As cobranças deste mês ainda não foram geradas.' : `${missing.length} mensalista${missing.length > 1 ? 's' : ''} sem cobrança neste mês.`}
            <span className="block text-sm text-muted-foreground">
              {missing.length} × {price !== null ? money(price) : 'valor não definido'} (valor vigente em {monthName(month, { year: false })})
            </span>
          </p>
          <Button onClick={generate} disabled={busy || price === null} className="btn-modern-green h-11 text-brand-navy">
            Gerar {missing.length} cobrança{missing.length > 1 ? 's' : ''}
          </Button>
        </div>
      )}

      {fees.length > 0 && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Stat label="Pagas" value={money(groups.pago.reduce((s, f) => s + f.amount, 0))} sub={`${groups.pago.length} jogadores`} tone="in" />
            <Stat label="Em aberto" value={money(groups.aberto.reduce((s, f) => s + f.amount, 0))} sub={`${groups.aberto.length} jogadores`} tone="out" />
            <Stat label="Dispensados" value={String(groups.disp.length)} sub="no mês" className="col-span-2 sm:col-span-1" />
          </div>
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
        </>
      )}

      {fees.length === 0 && missing.length === 0 ? (
        <Empty title="Nenhum mensalista neste mês" text="Cadastre mensalistas na aba Grupo ou diga ao copiloto: “adiciona Lucas Prado como mensalista”." />
      ) : (
        <ul className="card-modern divide-y overflow-hidden p-0">
          {shown.map(f => {
            const m = byId.get(f.member_id)
            return (
              <li key={f.id}>
                <button type="button" onClick={() => setSel(f)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-muted/60">
                  <span className="min-w-0 flex-1">
                    <span className="block text-base font-medium leading-snug">{m?.name || 'Jogador removido'}</span>
                    <span className="block text-sm text-muted-foreground">
                      {f.status === 'paid' && f.paid_at ? `Pago em ${formatDateBR(f.paid_at)}` : f.status === 'waived' || f.status === 'dm_leave' ? waiverLabel(f) : `Vence ${formatDateBR(f.due_date)}`}
                    </span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-1">
                    <span className="whitespace-nowrap text-base font-semibold tabular-nums">{f.status === 'waived' || f.status === 'dm_leave' ? '—' : money(f.amount)}</span>
                    <StatusChip fee={f} today={today} />
                  </span>
                </button>
              </li>
            )
          })}
          {shown.length === 0 && <li className="px-4 py-6 text-center text-base text-muted-foreground">Nada aqui neste filtro.</li>}
        </ul>
      )}

      {sel && <FeeSheet fee={sel} onClose={() => setSel(null)} />}
    </div>
  )
}

function Stat({ label, value, sub, tone, className }: { label: string; value: string; sub: string; tone?: 'in' | 'out'; className?: string }) {
  return (
    <div className={`card-modern min-w-0 p-3 sm:p-4 ${className ?? ''}`}>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className={`mt-0.5 whitespace-nowrap text-xl font-bold tabular-nums ${tone === 'in' ? 'txt-gramado' : tone === 'out' ? 'txt-debito' : ''}`}>{value}</p>
      <p className="text-sm text-muted-foreground">{sub}</p>
    </div>
  )
}

function StatusChip({ fee, today }: { fee: FinFee; today: string }) {
  if (fee.status === 'paid') return <Chip kind="pago">Pago</Chip>
  if (fee.status === 'waived' || fee.status === 'dm_leave') return <Chip kind="disp">{fee.status === 'dm_leave' ? 'DM' : fee.waiver_reason && fee.waiver_reason.length < 12 ? fee.waiver_reason : 'Dispensado'}</Chip>
  return <Chip kind="aberto">{fee.due_date < today ? 'Atrasado' : 'Em aberto'}</Chip>
}

function FeeSheet({ fee, onClose }: { fee: FinFee; onClose: () => void }) {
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
  const isWaived = fee.status === 'waived' || fee.status === 'dm_leave'

  return (
    <Modal open onOpenChange={o => !o && onClose()} title={title} description={isWaived ? `Dispensado: ${waiverLabel(fee)}` : fee.status === 'paid' ? `Pago em ${formatDateBR(fee.paid_at || '')} · ${money(fee.amount)}` : `Em aberto · ${money(fee.amount)}`}>
      {mode === 'menu' && (
        <div className="grid gap-2">
          {isOpen && (
            <>
              <Button onClick={() => setMode('pagar')} className="btn-modern-green h-12 text-base text-brand-navy">Marcar como pago</Button>
              <Button variant="outline" onClick={() => setMode('dispensar')} className="h-12">Dispensar neste mês</Button>
            </>
          )}
          {fee.status === 'paid' && (
            <Button variant="outline" disabled={busy} onClick={() => run(() => A.unpayFee(supabase, d, fee), 'Pagamento desfeito')} className="h-12">
              Desfazer pagamento
            </Button>
          )}
          {isWaived && (
            <Button variant="outline" disabled={busy} onClick={() => run(() => A.unwaiveFee(supabase, d, fee), 'Voltou a cobrar')} className="h-12">
              Voltar a cobrar ({money(priceAt(d.prices, 'mensalidade', fee.reference_month) ?? 0)})
            </Button>
          )}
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-base">
          <Amount value={paid.reduce((s, g) => s + g.amount, 0)} tone="in" className="font-semibold" /> recebido
          {open.length > 0 && <> · <Amount value={open.reduce((s, g) => s + g.amount, 0)} className="font-semibold txt-debito" /> em aberto</>}
        </p>
        <Button onClick={() => setAdding(true)} className="bg-brand-navy text-white hover:bg-brand-navy-light">
          <Plus className="size-5" /> Avulso do dia
        </Button>
      </div>

      {list.length === 0 ? (
        <Empty title="Nenhum avulso neste mês" text="Toque em “Avulso do dia” ou diga ao copiloto: “Pedro jogou de avulso hoje e pagou 30”." />
      ) : (
        <ul className="card-modern divide-y overflow-hidden p-0">
          {list.map(g => (
            <li key={g.id} className="flex items-center gap-2 py-2 pl-4 pr-2 sm:gap-3">
              <span className="min-w-0 flex-1">
                <span className="block text-base font-medium leading-snug">{g.name}</span>
                <span className="block text-sm text-muted-foreground">Jogo em {formatDateBR(g.match_date)}</span>
              </span>
              <span className="flex shrink-0 flex-col items-end gap-1">
                <span className="whitespace-nowrap text-base font-semibold tabular-nums">{money(g.amount)}</span>
                <button type="button" disabled={busyId === g.id} onClick={() => toggle(g)} aria-label={g.paid ? 'Marcar como em aberto' : 'Marcar como pago'}>
                  {g.paid ? <Chip kind="pago">Pago</Chip> : <Chip kind="aberto">Em aberto</Chip>}
                </button>
              </span>
              <button type="button" onClick={() => remove(g)} disabled={busyId === g.id} aria-label={`Apagar avulso de ${g.name}`} className="grid size-11 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:txt-debito">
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
