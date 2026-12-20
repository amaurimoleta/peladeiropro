'use client'

import { useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, BarChart3, History, Lock, type LucideIcon, Plus, Repeat, Ticket, Trash2, Wallet } from '@/components/fin/icons'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useFinance } from '@/components/fin/finance-provider'
import { Amount, Empty, Field, Medal, type Tone, categoryIcon, LoadingPage, Modal, MonthNav, NativeSelect, PageTitle, Panel, parseAmount } from '@/components/fin/ui'
import { EXPENSE_CATEGORY_LABELS, type Month, addMonths, expenseCategoryLabel, formatDateBR, monthName, money, summarizeMonth } from '@/lib/finance/core'
import * as A from '@/lib/finance/actions'
import { PlannedVsActual } from '@/components/fin/charts'

type Mov = { id: string; kind: 'fee' | 'guest' | 'revenue' | 'expense'; date: string; label: string; sub: string; value: number }

export default function CaixaPage() {
  const { data, ledger, supabase, reload, thisMonth, error } = useFinance()
  const [month, setMonth] = useState<Month>(thisMonth)
  const [form, setForm] = useState<'despesa' | 'entrada' | null>(null)
  const [busy, setBusy] = useState(false)

  if (error) return <p className="txt-debito">Erro ao carregar: {error}</p>
  if (!data || !ledger) return <LoadingPage />

  const s = summarizeMonth(ledger, month)
  const catName = new Map(data.categories.map(c => [c.id, c.name]))
  const closed = A.isClosed(data, month)
  const fixas = month === thisMonth && !closed ? A.pendingRecurring(data, month) : []
  const planned = data.recurring.filter(r => r.active).reduce((t, r) => t + r.amount, 0)

  const movs: Mov[] = [
    ...data.expenses
      .filter(e => e.expense_date.slice(0, 7) === month)
      .map(e => ({ id: e.id, kind: 'expense' as const, date: e.expense_date, label: e.description, sub: expenseCategoryLabel({ category: e.category, custom_category: e.custom_category_id ? catName.get(e.custom_category_id) : null }), value: -e.amount })),
    ...data.revenues.filter(r => r.revenue_date.slice(0, 7) === month).map(r => ({ id: r.id, kind: 'revenue' as const, date: r.revenue_date, label: r.description, sub: 'Outra entrada', value: r.amount })),
    ...data.guests.filter(g => g.paid && g.match_date.slice(0, 7) === month).map(g => ({ id: g.id, kind: 'guest' as const, date: g.match_date, label: g.name, sub: 'Avulso', value: g.amount })),
  ].sort((a, b) => (a.date < b.date ? 1 : -1))

  async function launchFixas() {
    setBusy(true)
    try {
      const n = await A.launchRecurring(supabase, data!, month)
      toast.success(`${n} despesa${n > 1 ? 's' : ''} fixa${n > 1 ? 's' : ''} lançada${n > 1 ? 's' : ''}`)
      await reload()
    } catch (e) {
      toast.error('Não consegui lançar', { description: (e as Error).message })
    } finally {
      setBusy(false)
    }
  }

  async function remove(m: Mov) {
    if (!window.confirm(`Apagar “${m.label}” (${money(Math.abs(m.value))})?`)) return
    try {
      if (m.kind === 'expense') await A.deleteExpense(supabase, data!.group.id, m.id)
      else if (m.kind === 'revenue') await A.deleteRevenue(supabase, m.id)
      await reload()
      toast.success('Lançamento apagado')
    } catch (e) {
      toast.error('Não consegui apagar', { description: (e as Error).message })
    }
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      <PageTitle icon={Wallet} title="Caixa" subtitle="Entradas, saídas e saldo do mês" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <MonthNav month={month} onChange={setMonth} max={addMonths(thisMonth, 1)} />
        <div className="flex gap-2">
          <Button variant="outline" disabled={closed} onClick={() => setForm('entrada')}><Plus className="size-5" /> Entrada</Button>
          <Button disabled={closed} onClick={() => setForm('despesa')} className="bg-brand-navy text-white hover:bg-brand-navy-light"><Plus className="size-5" /> Despesa</Button>
        </div>
      </div>

      <section className="card-modern grid gap-3.5 p-4 sm:grid-cols-4 sm:gap-4 sm:p-5">
        <Line icon={History} tone="neutro" label="Saldo anterior" value={money(s.openingBalance)} />
        <Line icon={ArrowDownLeft} tone="gramado" label="Entradas" value={<Amount value={s.income} tone="in" />} />
        <Line icon={ArrowUpRight} tone="debito" label="Saídas" value={<Amount value={s.expenses} tone="out" />} />
        <Line icon={Wallet} tone="navy" label="Saldo final" value={<span className={s.closingBalance < 0 ? 'txt-debito' : ''}>{money(s.closingBalance)}</span>} strong />
      </section>
      <p className="-mt-2 text-sm text-muted-foreground">
        Mensalidades pagas entram pela aba Cobranças ({money(s.fees)} neste mês). O detalhe por categoria está na Prestação de contas.
      </p>
      {closed && (
        <div className="card-modern flex items-start gap-3 p-4">
          <Medal icon={Lock} tone="navy" />
          <p className="text-base">{monthName(month, { capital: true })} está fechado. Para alterar, reabra o mês na Prestação de contas.</p>
        </div>
      )}

      {fixas.length > 0 && (
        <div className="card-modern flex flex-wrap items-center gap-3 p-4">
          <Medal icon={Repeat} tone="alerta" />
          <p className="min-w-[12rem] flex-1 text-base">
            {fixas.length} despesa{fixas.length > 1 ? 's' : ''} fixa{fixas.length > 1 ? 's' : ''} a lançar: {fixas.map(f => `${f.description} (${money(f.amount)})`).join(', ')}
          </p>
          <Button onClick={launchFixas} disabled={busy} className="w-full bg-brand-navy text-white hover:bg-brand-navy-light sm:w-auto">Lançar agora</Button>
        </div>
      )}

      {planned > 0 && (
        <Panel icon={BarChart3} tone="previsto" title="Despesas: previsto × realizado">
          <PlannedVsActual ledger={ledger} month={month} planned={planned} />
        </Panel>
      )}

      <Panel icon={History} title="Movimentos">
        {movs.length === 0 ? (
          <Empty icon={Wallet} title="Sem movimentos neste mês" text="Mensalidades pagas aparecem em Cobranças. Aqui ficam despesas, avulsos e outras entradas." />
        ) : (
          <ul className="divide-y">
            {movs.map(m => (
              <li key={m.kind + m.id} className="flex items-center gap-3 py-2.5">
                <Medal icon={m.kind === 'expense' ? categoryIcon(m.sub) : m.kind === 'guest' ? Ticket : ArrowDownLeft} tone={m.value < 0 ? 'debito' : 'gramado'} />
                <span className="min-w-0 flex-1">
                  <span className="block text-base leading-snug">{m.label}</span>
                  <span className="block text-sm text-muted-foreground">{formatDateBR(m.date).slice(0, 5)} · {m.sub}</span>
                </span>
                <Amount value={m.value} tone={m.value < 0 ? 'out' : 'in'} className="text-base font-semibold" />
                {!closed && (m.kind === 'expense' || m.kind === 'revenue') && (
                  <button type="button" onClick={() => remove(m)} aria-label={`Apagar ${m.label}`} className="grid size-11 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:txt-debito"><Trash2 className="size-5" /></button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {form === 'despesa' && <ExpenseForm month={month} onClose={() => setForm(null)} />}
      {form === 'entrada' && <RevenueForm month={month} onClose={() => setForm(null)} />}
    </div>
  )
}

function Line({ label, value, strong, icon, tone }: { label: string; value: React.ReactNode; strong?: boolean; icon: LucideIcon; tone: Tone }) {
  return (
    <div className="flex items-center gap-3 sm:flex-col sm:items-start sm:gap-2">
      <Medal icon={icon} tone={tone} variant={strong ? 'solid' : 'soft'} size="sm" />
      <div className="flex flex-1 items-baseline justify-between gap-3 sm:block">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className={strong ? 'font-heading text-xl font-extrabold tabular-nums' : 'text-base font-semibold tabular-nums'}>{value}</p>
      </div>
    </div>
  )
}

function defaultDate(month: Month, today: string) {
  return month === today.slice(0, 7) ? today : `${month}-01`
}

function ExpenseForm({ month, onClose }: { month: Month; onClose: () => void }) {
  const { data, supabase, reload, today } = useFinance()
  const d = data!
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(defaultDate(month, today))
  const [cat, setCat] = useState('court_rental')
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const v = parseAmount(amount)
    if (!v) return toast.error('Valor inválido')
    const custom = cat.startsWith('c:') ? cat.slice(2) : null
    const category = custom ? 'other' : cat
    setBusy(true)
    try {
      await A.addExpense(supabase, d, {
        date, amount: v, category, customCategoryId: custom,
        description: description.trim() || (custom ? d.categories.find(c => c.id === custom)?.name || 'Despesa' : EXPENSE_CATEGORY_LABELS[category]),
      })
      await reload()
      toast.success('Despesa lançada')
      onClose()
    } catch (err) {
      toast.error('Não consegui lançar', { description: (err as Error).message })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal open onOpenChange={o => !o && onClose()} title="Nova despesa">
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Categoria">
          <NativeSelect value={cat} onChange={e => setCat(e.target.value)}>
            {Object.entries(EXPENSE_CATEGORY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            {d.categories.map(c => <option key={c.id} value={`c:${c.id}`}>{c.name}</option>)}
          </NativeSelect>
        </Field>
        <Field label="Descrição" hint="Opcional. Ex.: Aluguel do campo"><Input value={description} onChange={e => setDescription(e.target.value)} maxLength={80} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Valor (R$)"><Input inputMode="decimal" value={amount} onChange={e => setAmount(e.target.value)} required /></Field>
          <Field label="Data"><Input type="date" value={date} onChange={e => setDate(e.target.value)} required /></Field>
        </div>
        <Button type="submit" disabled={busy} className="h-12 bg-brand-navy text-base text-white hover:bg-brand-navy-light">Lançar despesa</Button>
      </form>
    </Modal>
  )
}

function RevenueForm({ month, onClose }: { month: Month; onClose: () => void }) {
  const { data, supabase, reload, today } = useFinance()
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(defaultDate(month, today))
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const v = parseAmount(amount)
    if (!v) return toast.error('Valor inválido')
    setBusy(true)
    try {
      await A.addRevenue(supabase, data!, { date, amount: v, description: description.trim() || 'Outra entrada' })
      await reload()
      toast.success('Entrada lançada')
      onClose()
    } catch (err) {
      toast.error('Não consegui lançar', { description: (err as Error).message })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal open onOpenChange={o => !o && onClose()} title="Outra entrada" description="Patrocínio, doação, rifa… Mensalidades e avulsos se lançam em Cobranças.">
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Descrição"><Input value={description} onChange={e => setDescription(e.target.value)} placeholder="Ex.: Patrocínio do bar" maxLength={80} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Valor (R$)"><Input inputMode="decimal" value={amount} onChange={e => setAmount(e.target.value)} required /></Field>
          <Field label="Data"><Input type="date" value={date} onChange={e => setDate(e.target.value)} required /></Field>
        </div>
        <Button type="submit" disabled={busy} className="btn-modern-green h-12 text-base text-brand-navy">Lançar entrada</Button>
      </form>
    </Modal>
  )
}
