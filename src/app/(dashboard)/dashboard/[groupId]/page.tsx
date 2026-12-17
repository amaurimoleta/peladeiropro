'use client'

import Link from 'next/link'
import { ArrowRight, FileText, Repeat } from 'lucide-react'
import { useFinance } from '@/components/fin/finance-provider'
import { Amount, Chip, LoadingPage, Panel } from '@/components/fin/ui'
import { balanceUntil, buildReport, formatDateBR, monthName, money, priceAt, expenseCategoryLabel } from '@/lib/finance/core'
import { missingFees, pendingRecurring } from '@/lib/finance/actions'

export default function ResumoPage() {
  const { data, ledger, thisMonth, groupId, error } = useFinance()
  if (error) return <p className="txt-debito">Erro ao carregar: {error}</p>
  if (!data || !ledger) return <LoadingPage />

  const base = `/dashboard/${groupId}`
  const report = buildReport(ledger, thisMonth)
  const c = report.current
  const saldo = balanceUntil(ledger, thisMonth)
  const byId = new Map(data.members.map(m => [m.id, m]))
  const openFees = data.fees
    .filter(f => (f.status === 'pending' || f.status === 'overdue') && f.reference_month <= thisMonth)
    .sort((a, b) => (a.reference_month < b.reference_month ? -1 : 1))
  const openTotal = openFees.reduce((s, f) => s + f.amount, 0)
  const toGenerate = missingFees(data, thisMonth)
  const fixas = pendingRecurring(data, thisMonth)
  const mens = priceAt(data.prices, 'mensalidade', thisMonth)
  const pct = c.paidCount + c.openCount ? Math.round((c.paidCount / (c.paidCount + c.openCount)) * 100) : 0
  const catName = new Map(data.categories.map(x => [x.id, x.name]))

  // Últimos lançamentos (pagamentos, avulsos, despesas)
  const recent = [
    ...data.fees.filter(f => f.status === 'paid' && f.paid_at).map(f => ({ date: f.paid_at!.slice(0, 10), label: `${byId.get(f.member_id)?.name || 'Jogador'} · ${monthName(f.reference_month, { year: false })}`, value: f.amount, tone: 'in' as const })),
    ...data.guests.filter(g => g.paid).map(g => ({ date: g.match_date, label: `${g.name} · avulso`, value: g.amount, tone: 'in' as const })),
    ...data.expenses.map(e => ({ date: e.expense_date, label: (() => { const cat = expenseCategoryLabel({ category: e.category, custom_category: e.custom_category_id ? catName.get(e.custom_category_id) : null }); return e.description === cat ? cat : `${e.description} · ${cat}` })(), value: e.amount, tone: 'out' as const })),
  ]
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, 6)

  return (
    <div className="grid grid-cols-1 gap-4">
      <h1 className="sr-only">Resumo</h1>

      {/* Cartão-placar */}
      <section className="gradient-brand relative overflow-hidden rounded-2xl p-5 text-white shadow-lg sm:p-6">
        <p className="text-sm font-medium text-white/75">Saldo em caixa</p>
        <p className="mt-1 font-heading text-[2.5rem] font-extrabold leading-none tabular-nums">{money(saldo)}</p>
        <p className="mt-3 text-sm text-white/75">Em {monthName(thisMonth, { year: false })}</p>
        <p className="flex flex-wrap gap-x-4 gap-y-0.5 text-base">
          <span className="whitespace-nowrap font-semibold tabular-nums text-brand-green-light">+&nbsp;{money(c.income)}</span>
          <span className="whitespace-nowrap font-semibold tabular-nums text-[#FF8FA3]">−&nbsp;{money(c.expenses)}</span>
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href={`${base}/prestacao`} className="inline-flex h-11 items-center gap-2 rounded-xl bg-white/15 px-4 text-base font-semibold hover:bg-white/25">
            <FileText className="size-5" /> Prestação de contas
          </Link>
        </div>
      </section>

      {(toGenerate.length > 0 || fixas.length > 0) && (
        <div className="grid gap-3 sm:grid-cols-2">
          {toGenerate.length > 0 && (
            <Link href={`${base}/cobrancas`} className="card-modern lift flex items-center gap-3 p-4">
              <span className="chip chip-agendado">A fazer</span>
              <span className="flex-1 text-base">
                Gerar {toGenerate.length} cobrança{toGenerate.length > 1 ? 's' : ''} de {monthName(thisMonth, { year: false })}
                {mens !== null && <span className="text-muted-foreground"> · {money(mens)}</span>}
              </span>
              <ArrowRight className="size-5 text-muted-foreground" />
            </Link>
          )}
          {fixas.length > 0 && (
            <Link href={`${base}/caixa`} className="card-modern lift flex items-center gap-3 p-4">
              <Repeat className="size-5 text-alerta" />
              <span className="flex-1 text-base">
                {fixas.length} despesa{fixas.length > 1 ? 's' : ''} fixa{fixas.length > 1 ? 's' : ''} a lançar em {monthName(thisMonth, { year: false })}
              </span>
              <ArrowRight className="size-5 text-muted-foreground" />
            </Link>
          )}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Panel title={`Mensalidades de ${monthName(thisMonth, { year: false })}`} action={<Link href={`${base}/cobrancas`} className="text-sm font-semibold txt-gramado hover:underline">Ver todas</Link>}>
          <div className="flex items-end justify-between gap-3">
            <p className="font-heading text-[1.75rem] font-bold tabular-nums">
              {c.paidCount}<span className="text-lg text-muted-foreground"> de {c.paidCount + c.openCount} pagas</span>
            </p>
            <span className="text-base font-semibold tabular-nums">{pct}%</span>
          </div>
          <div className="mt-2 h-3 rounded-full bg-[#FFE5EA] dark:bg-debito/20" role="img" aria-label={`${pct}% pagas`}>
            <div className="h-3 rounded-full bg-brand-green" style={{ width: `${pct}%` }} />
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-base">
            <div>
              <dt className="text-sm text-muted-foreground">Recebido</dt>
              <dd className="font-semibold txt-gramado tabular-nums">{money(c.fees)}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Em aberto no mês</dt>
              <dd className="font-semibold txt-debito tabular-nums">{money(c.openAmount)}</dd>
            </div>
            {c.waivedCount > 0 && (
              <div className="col-span-2">
                <dt className="text-sm text-muted-foreground">Dispensados</dt>
                <dd className="text-base">{c.waivedByReason.map(w => `${w.count} ${w.label}`).join(' · ')}</dd>
              </div>
            )}
          </dl>
        </Panel>

        <Panel title="Quem está devendo" action={openFees.length > 0 && <span className="text-base font-bold txt-debito tabular-nums">{money(openTotal)}</span>}>
          {openFees.length === 0 ? (
            <p className="text-base text-muted-foreground">Ninguém em aberto. Tudo em dia! ⚽</p>
          ) : (
            <ul className="divide-y">
              {Object.entries(
                openFees.reduce<Record<string, typeof openFees>>((acc, f) => {
                  ;(acc[f.member_id] ||= []).push(f)
                  return acc
                }, {}),
              )
                .slice(0, 6)
                .map(([mid, fs]) => (
                  <li key={mid} className="flex items-center justify-between gap-3 py-2.5">
                    <span className="min-w-0">
                      <span className="block truncate text-base font-medium">{byId.get(mid)?.name || 'Jogador'}</span>
                      <span className="text-sm text-muted-foreground">{fs.map(f => monthName(f.reference_month, { year: false }).slice(0, 3)).join(', ')}</span>
                    </span>
                    <Amount value={fs.reduce((s, f) => s + f.amount, 0)} className="text-base font-semibold txt-debito" />
                  </li>
                ))}
            </ul>
          )}
          {new Set(openFees.map(f => f.member_id)).size > 6 && (
            <Link href={`${base}/cobrancas`} className="mt-2 inline-block text-sm font-semibold txt-gramado hover:underline">
              Ver todos os {new Set(openFees.map(f => f.member_id)).size}
            </Link>
          )}
        </Panel>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Panel title="Últimos 3 meses">
          <ul className="divide-y">
            {report.lastMonths.map(s => (
              <li key={s.month} className="grid grid-cols-[1fr_auto_auto] items-center gap-3 py-2.5 text-base">
                <span>{monthName(s.month, { year: false, capital: true })}</span>
                <Amount value={s.income} tone="in" />
                <Amount value={s.expenses} tone="out" />
              </li>
            ))}
            <li className="grid grid-cols-[1fr_auto_auto] items-center gap-3 py-2.5 text-base font-semibold">
              <span>Média</span>
              <Amount value={report.avgIncome} tone="in" />
              <Amount value={report.avgExpenses} tone="out" />
            </li>
          </ul>
        </Panel>

        <Panel title="Últimos lançamentos">
          {recent.length === 0 ? (
            <p className="text-base text-muted-foreground">Nada lançado ainda. Use o copiloto para começar.</p>
          ) : (
            <ul className="divide-y">
              {recent.map((r, i) => (
                <li key={i} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="min-w-0">
                    <span className="block truncate text-base">{r.label}</span>
                    <span className="text-sm text-muted-foreground">{formatDateBR(r.date)}</span>
                  </span>
                  <Amount value={r.value} tone={r.tone} className="text-base font-semibold" />
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      {c.guestOpenCount > 0 && (
        <p className="text-sm text-muted-foreground">
          <Chip kind="aberto">{c.guestOpenCount} avulso{c.guestOpenCount > 1 ? 's' : ''} em aberto</Chip> em {monthName(thisMonth, { year: false })}, somando {money(c.guestOpenAmount)}.
          {' '}<Link href={`${base}/cobrancas?aba=avulsos`} className="font-semibold txt-gramado hover:underline">Ver avulsos</Link>
        </p>
      )}
    </div>
  )
}
