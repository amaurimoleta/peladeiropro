'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowDownLeft, ArrowLeft, ArrowUpRight, BarChart3, Copy, Printer, Receipt, Trophy } from '@/components/fin/icons'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useFinance } from '@/components/fin/finance-provider'
import { Crest } from '@/components/fin/crest'
import { Amount, Bars, LoadingPage, Medal, NativeSelect, PageTitle, Panel } from '@/components/fin/ui'
import { buildYear, monthName, monthShort, money, yearToWhatsApp } from '@/lib/finance/core'

// Número sem "R$" (a tabela avisa a unidade no topo), para caber no celular.
const num = (n: number) => (Math.round(n * 100) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export default function RelatorioAnualPage() {
  const { data, ledger, thisMonth, error, groupId } = useFinance()
  const currentYear = thisMonth.slice(0, 4)
  const [year, setYear] = useState(currentYear)

  const years = useMemo(() => {
    if (!data) return [currentYear]
    const ys = new Set<string>([currentYear])
    for (const f of data.fees) if (f.status === 'paid') ys.add(f.reference_month.slice(0, 4))
    for (const e of data.expenses) ys.add(e.expense_date.slice(0, 4))
    return [...ys].filter(y => y <= currentYear).sort().reverse()
  }, [data, currentYear])

  if (error) return <p className="txt-debito">Erro ao carregar: {error}</p>
  if (!data || !ledger) return <LoadingPage />

  const groupName = data.group.name.trim()
  const y = buildYear(ledger, year, thisMonth)
  const n = y.months.length
  const period = `${monthName(y.months[0].month, { capital: true, year: false })} a ${monthName(y.months[n - 1].month, { year: false })} de ${year}`
  const result = y.income - y.expenses
  const planned = data.recurring.filter(r => r.active).reduce((s, r) => s + r.amount, 0)
  const maxFlow = Math.max(1, ...y.months.map(m => Math.max(m.income, m.expenses)))
  const maxPlan = Math.max(1, planned, ...y.months.map(m => m.expenses))
  const adimp = y.paidCount + y.openCount ? Math.round((y.paidCount / (y.paidCount + y.openCount)) * 100) : 0

  function copy() {
    navigator.clipboard
      .writeText(yearToWhatsApp(groupName, y))
      .then(() => toast.success('Resumo do ano copiado. Cole no grupo do WhatsApp.'))
      .catch(() => toast.error('Não consegui copiar'))
  }

  return (
    <div className="grid grid-cols-1 gap-4 print:gap-3">
      <div className="print:hidden">
        <Link href={`/dashboard/${groupId}/prestacao`} className="mb-2 inline-flex h-9 items-center gap-1.5 rounded-lg text-sm font-semibold text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> Prestação de contas
        </Link>
        <PageTitle icon={Trophy} tone="gramado" title="Relatório anual" subtitle="O fechamento do ano para apresentar ao grupo" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <NativeSelect value={year} onChange={e => setYear(e.target.value)} aria-label="Ano" className="w-32">
          {years.map(v => <option key={v} value={v}>{v}</option>)}
        </NativeSelect>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => window.print()} className="h-11"><Printer className="size-5" /> Salvar em PDF</Button>
          <Button onClick={copy} className="btn-modern-green h-11 text-brand-navy"><Copy className="size-5" /> Copiar para o WhatsApp</Button>
        </div>
      </div>

      {/* Placar do ano */}
      <section className="gradient-brand relative overflow-hidden rounded-[1.25rem] p-5 text-white shadow-lg print:shadow-none sm:p-6" aria-label={`Resultado de ${year}`}>
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full border-2 border-white/[0.06]" />
        <Crest name={groupName} crest={data.group.crest} size={56} className="absolute right-4 top-4 drop-shadow-lg sm:right-6 sm:top-5" />
        <p className="relative text-sm font-semibold uppercase tracking-wider text-white/70">Relatório de {year}</p>
        <p className="relative mt-1 pr-16 font-heading text-lg font-extrabold leading-tight">{groupName}</p>
        <p className="relative text-sm text-white/70">{period}</p>
        <dl className="relative mt-4 grid gap-2 text-base">
          <div className="flex justify-between gap-3"><dt className="text-white/80">Saldo em 1º de {monthName(y.months[0].month, { year: false })}</dt><dd className="whitespace-nowrap tabular-nums">{money(y.openingBalance)}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-white/80">Entradas</dt><dd className="font-semibold whitespace-nowrap tabular-nums text-brand-green-light">+&nbsp;{money(y.income)}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-white/80">Saídas</dt><dd className="font-semibold whitespace-nowrap tabular-nums text-[#FF8FA3]">−&nbsp;{money(y.expenses)}</dd></div>
          <div className="mt-2 flex flex-col gap-1 border-t border-white/15 pt-3 min-[420px]:flex-row min-[420px]:items-end min-[420px]:justify-between min-[420px]:gap-3">
            <dt className="text-base font-semibold">{y.months[n - 1].month === thisMonth ? 'Saldo hoje' : `Saldo em ${monthName(y.months[n - 1].month, { year: false })}`}</dt>
            <dd className="whitespace-nowrap font-heading text-[2rem] font-extrabold leading-none tabular-nums">{money(y.closingBalance)}</dd>
          </div>
        </dl>
      </section>

      {/* Médias e resultado */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="Entradas por mês" value={money(y.avgIncome)} hint="média" tone="in" />
        <Kpi label="Saídas por mês" value={money(y.avgExpenses)} hint="média" tone="out" />
        <Kpi label="Resultado do ano" value={(result < 0 ? '−\u00A0' : '+\u00A0') + money(Math.abs(result))} hint={result < 0 ? 'gastou mais do que entrou' : 'entrou mais do que saiu'} tone={result < 0 ? 'out' : 'in'} />
        <Kpi label="Mensalidades em dia" value={`${adimp}%`} hint={`${y.paidCount} pagas · ${y.openCount} em aberto`} />
      </div>

      {/* Entradas × saídas por mês */}
      <Panel icon={BarChart3} title="Entradas × saídas por mês" className="print:break-inside-avoid">
        <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <span className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-brand-green" /> Entradas</span>
          <span className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-[#FF0039]" /> Saídas</span>
        </div>
        <div className="grid items-end gap-1 sm:gap-2" style={{ height: 150, gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }} role="img" aria-label={`Entradas e saídas de ${period}. Médias de ${money(y.avgIncome)} e ${money(y.avgExpenses)} por mês.`}>
          {y.months.map(m => (
            <div key={m.month} className="flex h-full items-end justify-center gap-0.5" title={`${monthName(m.month)}: entradas ${money(m.income)}, saídas ${money(m.expenses)}`}>
              <div className="w-1/3 max-w-4 rounded-t bg-brand-green" style={{ height: `${Math.max(1, (m.income / maxFlow) * 100)}%` }} />
              <div className="w-1/3 max-w-4 rounded-t bg-[#FF0039]" style={{ height: `${Math.max(1, (m.expenses / maxFlow) * 100)}%` }} />
            </div>
          ))}
        </div>
        <MonthAxis months={y.months.map(m => m.month)} />
      </Panel>

      {/* Despesas: previsto × realizado */}
      <Panel icon={BarChart3} tone="previsto" title="Despesas: previsto × realizado" className="print:break-inside-avoid">
        {planned > 0 ? (
          <>
            <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-[#2D3278] dark:bg-[#6C74E0]" /> Previsto ({money(planned)}/mês)</span>
              <span className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-[#FF0039]" /> Acima do previsto</span>
              <span className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-brand-green" /> Dentro do previsto</span>
            </div>
            <div className="grid items-end gap-1 sm:gap-2" style={{ height: 150, gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }} role="img" aria-label={`Despesas de cada mês comparadas ao previsto de ${money(planned)}.`}>
              {y.months.map(m => (
                <div key={m.month} className="flex h-full items-end justify-center gap-0.5" title={`${monthName(m.month)}: previsto ${money(planned)}, realizado ${money(m.expenses)}`}>
                  <div className="w-1/3 max-w-4 rounded-t bg-[#2D3278] dark:bg-[#6C74E0]" style={{ height: `${(planned / maxPlan) * 100}%` }} />
                  <div className={`w-1/3 max-w-4 rounded-t ${m.expenses > planned ? 'bg-[#FF0039]' : 'bg-brand-green'}`} style={{ height: `${Math.max(1, (m.expenses / maxPlan) * 100)}%` }} />
                </div>
              ))}
            </div>
            <MonthAxis months={y.months.map(m => m.month)} />
            <p className="mt-3 text-[0.75rem] text-muted-foreground">O previsto usa as despesas fixas cadastradas hoje no Caixa.</p>
          </>
        ) : (
          <p className="text-base text-muted-foreground">Cadastre as despesas fixas (quadra, goleiro) no Caixa para comparar o previsto com o realizado.</p>
        )}
      </Panel>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="card-modern p-4 print:break-inside-avoid sm:p-5">
          <h2 className="mb-4 flex items-center gap-3 text-base font-bold text-brand-navy dark:text-white"><Medal icon={ArrowDownLeft} tone="gramado" size="sm" />Entradas do ano</h2>
          <ul className="divide-y text-base">
            <Line label="Mensalidades" value={y.fees} avg={y.fees / n} />
            <Line label="Avulsos" value={y.guests} avg={y.guests / n} />
            {y.otherIncome > 0 && <Line label="Outras entradas" value={y.otherIncome} avg={y.otherIncome / n} />}
            <li className="flex items-center justify-between gap-3 pt-2.5 font-bold"><span>Total</span><Amount value={y.income} tone="in" /></li>
          </ul>
        </section>
        <section className="card-modern p-4 print:break-inside-avoid sm:p-5">
          <h2 className="mb-4 flex items-center gap-3 text-base font-bold text-brand-navy dark:text-white"><Medal icon={ArrowUpRight} tone="debito" size="sm" />Saídas do ano por categoria</h2>
          {y.expensesByCategory.length ? (
            <>
              <Bars items={y.expensesByCategory} withIcons />
              <p className="mt-4 flex justify-between border-t pt-3 text-base font-bold"><span>Total</span><Amount value={y.expenses} tone="out" /></p>
            </>
          ) : <p className="text-base text-muted-foreground">Nenhuma despesa lançada no ano.</p>}
        </section>
      </div>

      {/* Mês a mês */}
      <Panel icon={Receipt} title="Mês a mês" className="print:break-inside-avoid">
        <p className="-mt-2 mb-2 text-[0.75rem] text-muted-foreground">Valores em R$</p>
        <div>
          <table className="w-full text-[0.9375rem] tabular-nums sm:text-[0.9375rem]">
            <thead>
              <tr className="border-b text-left text-[0.75rem] text-muted-foreground">
                <th className="py-2 pr-2 font-medium">Mês</th>
                <th className="py-2 px-2 text-right font-medium">Entradas</th>
                <th className="py-2 px-2 text-right font-medium">Saídas</th>
                <th className="hidden py-2 px-2 text-right font-medium sm:table-cell">Resultado</th>
                <th className="py-2 pl-2 text-right font-medium">Saldo</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {y.months.map(m => {
                const r = m.income - m.expenses
                return (
                  <tr key={m.month}>
                    <td className="py-2 pr-2"><span className="sm:hidden">{monthShort(m.month).split('/')[0]}</span><span className="hidden sm:inline">{monthName(m.month, { capital: true, year: false })}</span></td>
                    <td className="py-2 px-2 text-right txt-gramado">{num(m.income)}</td>
                    <td className="py-2 px-2 text-right txt-debito">{num(m.expenses)}</td>
                    <td className={`hidden py-2 px-2 text-right sm:table-cell ${r < 0 ? 'txt-debito' : ''}`}>{r < 0 ? '−' : ''}{num(Math.abs(r))}</td>
                    <td className="py-2 pl-2 text-right font-semibold">{num(m.closingBalance)}</td>
                  </tr>
                )
              })}
            </tbody>
            <tfoot className="border-t-2 font-bold">
              <tr>
                <td className="py-2 pr-2">Total</td>
                <td className="py-2 px-2 text-right txt-gramado">{num(y.income)}</td>
                <td className="py-2 px-2 text-right txt-debito">{num(y.expenses)}</td>
                <td className={`hidden py-2 px-2 text-right sm:table-cell ${result < 0 ? 'txt-debito' : ''}`}>{result < 0 ? '−' : ''}{num(Math.abs(result))}</td>
                <td className="py-2 pl-2 text-right">{num(y.closingBalance)}</td>
              </tr>
              <tr className="font-semibold text-muted-foreground">
                <td className="py-1 pr-2">Média</td>
                <td className="py-1 px-2 text-right">{num(y.avgIncome)}</td>
                <td className="py-1 px-2 text-right">{num(y.avgExpenses)}</td>
                <td className="hidden py-1 px-2 text-right sm:table-cell">{result < 0 ? '−' : ''}{num(Math.abs(result) / n)}</td>
                <td className="py-1 pl-2 text-right">—</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </Panel>

      <p className="hidden text-center text-[0.75rem] text-muted-foreground print:block">Gerado pelo PeladeiroPro · peladeiropro.com.br</p>
    </div>
  )
}

function Kpi({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: 'in' | 'out' }) {
  return (
    <div className="card-modern p-3.5 print:break-inside-avoid sm:p-4">
      <p className="text-[0.75rem] font-medium text-muted-foreground">{label}</p>
      <p className={`mt-1 whitespace-nowrap font-heading text-lg font-extrabold tabular-nums sm:text-xl ${tone === 'in' ? 'txt-gramado' : tone === 'out' ? 'txt-debito' : 'text-brand-navy dark:text-white'}`}>{value}</p>
      {hint && <p className="mt-0.5 text-[0.75rem] text-muted-foreground">{hint}</p>}
    </div>
  )
}

function Line({ label, value, avg }: { label: string; value: number; avg: number }) {
  return (
    <li className="flex items-center justify-between gap-3 py-2.5">
      <span>{label}<span className="block text-[0.75rem] text-muted-foreground">média de {money(avg)}/mês</span></span>
      <Amount value={value} tone="in" />
    </li>
  )
}

function MonthAxis({ months }: { months: string[] }) {
  return (
    <div className="mt-1 grid gap-1 text-center text-[0.75rem] text-muted-foreground sm:gap-2" style={{ gridTemplateColumns: `repeat(${months.length}, minmax(0, 1fr))` }}>
      {months.map(m => <span key={m}>{monthShort(m).split('/')[0].slice(0, 3)}</span>)}
    </div>
  )
}
