'use client'

import { useState } from 'react'
import { ArrowDownLeft, CalendarRange, ArrowUpRight, CircleDollarSign, Copy, Eye, EyeOff, Receipt, Scale, Ticket } from '@/components/fin/icons'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { type Report, monthName, money, reportToWhatsApp } from '@/lib/finance/core'
import { Amount, Bars, Medal, MonthNav } from './ui'
import { Crest, type CrestConfig } from './crest'
import type { Month } from '@/lib/finance/core'

interface Props {
  groupName: string
  crest?: Partial<CrestConfig> | null
  report: Report
  month: Month
  onMonthChange: (m: Month) => void
  maxMonth: Month
  shareLink?: string
  /** Nomes de quem está em aberto: só no app, ocultos por padrão. */
  openNames?: { name: string; amount: number }[]
  pix?: { key: string | null; name: string | null }
}

// Número sem "R$" (a tabela avisa a unidade no topo), para caber no celular.
const num = (n: number) => (Math.round(n * 100) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export function ReportView({ groupName, crest, report, month, onMonthChange, maxMonth, shareLink, openNames, pix }: Props) {
  const [showNames, setShowNames] = useState(false)
  const c = report.current
  const adimp = c.paidCount + c.openCount ? Math.round((c.paidCount / (c.paidCount + c.openCount)) * 100) : 0

  function copy() {
    navigator.clipboard
      .writeText(reportToWhatsApp(groupName, report, shareLink))
      .then(() => toast.success('Resumo copiado. Cole no grupo do WhatsApp.'))
      .catch(() => toast.error('Não consegui copiar'))
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <MonthNav month={month} onChange={onMonthChange} max={maxMonth} />
        <Button onClick={copy} className="btn-modern-green text-brand-navy">
          <Copy className="size-5" /> Copiar para o WhatsApp
        </Button>
      </div>

      {/* A conta do mês, no placar */}
      <section className="gradient-brand relative overflow-hidden rounded-[1.25rem] p-5 text-white shadow-lg sm:p-6" aria-label="Resultado do mês">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full border-2 border-white/[0.06]" />
        <Crest name={groupName} crest={crest} size={56} className="absolute right-4 top-4 drop-shadow-lg sm:right-6 sm:top-5" />
        <p className="relative flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-white/70">
          <span className="medal medal-sm medal-solid medal-gramado !size-7 !rounded-lg"><Scale /></span>
          {monthName(month, { capital: true })}
        </p>
        <p className="relative mt-1 pr-16 font-heading text-lg font-extrabold leading-tight">{groupName}
        </p>
        <dl className="relative mt-4 grid gap-2 text-base">
          <div className="flex justify-between gap-3"><dt className="text-white/80">Saldo anterior</dt><dd className="whitespace-nowrap tabular-nums">{money(c.openingBalance)}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-white/80">Entradas</dt><dd className="font-semibold whitespace-nowrap tabular-nums text-brand-green-light">+&nbsp;{money(c.income)}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-white/80">Saídas</dt><dd className="font-semibold whitespace-nowrap tabular-nums text-[#FF8FA3]">−&nbsp;{money(c.expenses)}</dd></div>
          <div className="mt-2 flex flex-col gap-1 border-t border-white/15 pt-3 min-[420px]:flex-row min-[420px]:items-end min-[420px]:justify-between min-[420px]:gap-3">
            <dt className="text-base font-semibold">Saldo final</dt>
            <dd className="whitespace-nowrap font-heading text-[2rem] font-extrabold leading-none tabular-nums">{money(c.closingBalance)}</dd>
          </div>
        </dl>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="card-modern p-4 sm:p-5">
          <h2 className="mb-4 flex items-center gap-3 text-lg font-bold text-brand-navy dark:text-white"><Medal icon={ArrowDownLeft} tone="gramado" size="sm" />Entradas</h2>
          <ul className="divide-y text-base">
            <li className="flex items-center justify-between gap-3 py-2.5"><span className="flex items-center gap-2.5"><Receipt className="size-5 text-muted-foreground" aria-hidden />Mensalidades</span><Amount value={c.fees} tone="in" /></li>
            <li className="flex items-center justify-between gap-3 py-2.5"><span className="flex items-center gap-2.5"><Ticket className="size-5 text-muted-foreground" aria-hidden />Avulsos</span><Amount value={c.guests} tone="in" /></li>
            {c.otherIncome > 0 && <li className="flex items-center justify-between gap-3 py-2.5"><span className="flex items-center gap-2.5"><CircleDollarSign className="size-5 text-muted-foreground" aria-hidden />Outras entradas</span><Amount value={c.otherIncome} tone="in" /></li>}
            <li className="flex justify-between py-2.5 font-semibold"><span>Total</span><Amount value={c.income} tone="in" /></li>
          </ul>
        </section>

        <section className="card-modern p-4 sm:p-5">
          <h2 className="mb-4 flex items-center gap-3 text-lg font-bold text-brand-navy dark:text-white"><Medal icon={ArrowUpRight} tone="debito" size="sm" />Saídas por categoria</h2>
          {c.expensesByCategory.length ? <Bars items={c.expensesByCategory} withIcons /> : <p className="text-base text-muted-foreground">Nenhuma saída no mês.</p>}
          <p className="mt-4 flex justify-between border-t pt-3 text-base font-semibold"><span>Total</span><Amount value={c.expenses} tone="out" /></p>
        </section>
      </div>

      <section className="card-modern p-4 sm:p-5">
        <h2 className="mb-4 flex items-center gap-3 text-lg font-bold text-brand-navy dark:text-white"><Medal icon={Receipt} tone="navy" size="sm" />Mensalidades do mês</h2>
        <div className="grid grid-cols-3 gap-3 text-center">
          <div><p className="font-heading text-2xl font-bold txt-gramado tabular-nums">{c.paidCount}</p><p className="text-sm text-muted-foreground">pagas</p></div>
          <div><p className="font-heading text-2xl font-bold txt-debito tabular-nums">{c.openCount}</p><p className="text-sm text-muted-foreground">em aberto</p></div>
          <div><p className="font-heading text-2xl font-bold tabular-nums">{c.waivedCount}</p><p className="text-sm text-muted-foreground">dispensadas</p></div>
        </div>
        <div className="mt-3 h-3 rounded-full bg-[#FFE5EA] dark:bg-debito/20" role="img" aria-label={`${adimp}% das mensalidades pagas`}>
          <div className="h-3 rounded-full bg-brand-green" style={{ width: `${adimp}%` }} />
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          {adimp}% pagas{c.openCount > 0 && <> · {money(c.openAmount)} em aberto</>}
          {c.waivedByReason.length > 0 && <> · Dispensas: {c.waivedByReason.map(w => `${w.count} ${w.label}`).join(', ')}</>}
        </p>

        {openNames && openNames.length > 0 && (
          <div className="mt-3 border-t pt-3">
            <Button variant="ghost" size="sm" onClick={() => setShowNames(s => !s)} className="-ml-2">
              {showNames ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              {showNames ? 'Ocultar nomes' : `Mostrar quem está em aberto (${openNames.length})`}
            </Button>
            {showNames && (
              <ul className="mt-2 divide-y text-base">
                {openNames.map(n => (
                  <li key={n.name} className="flex justify-between py-2"><span>{n.name}</span><span className="txt-debito tabular-nums">{money(n.amount)}</span></li>
                ))}
              </ul>
            )}
            <p className="mt-1 text-sm text-muted-foreground">Os nomes não vão para o link público nem para o texto do WhatsApp.</p>
          </div>
        )}
      </section>

      <section className="card-modern overflow-x-auto p-4 sm:p-5">
        <h2 className="flex items-center gap-3 text-lg font-bold text-brand-navy dark:text-white"><Medal icon={CalendarRange} tone="previsto" size="sm" />Últimos {report.lastMonths.length} meses</h2>
        <p className="mb-3 text-sm text-muted-foreground">Valores em R$</p>
        <table className="w-full text-sm tabular-nums min-[400px]:text-base">
          <thead>
            <tr className="text-left text-sm text-muted-foreground">
              <th className="pb-2 font-medium">Mês</th>
              <th className="pb-2 text-right font-medium">Entradas</th>
              <th className="pb-2 text-right font-medium">Saídas</th>
              <th className="pb-2 text-right font-medium">Saldo</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {report.lastMonths.map(s => (
              <tr key={s.month}>
                <td className="py-2.5 pr-2">{monthName(s.month, { year: false, capital: true })}</td>
                <td className="whitespace-nowrap py-2.5 pl-2 text-right txt-gramado">{num(s.income)}</td>
                <td className="whitespace-nowrap py-2.5 pl-2 text-right txt-debito">{num(s.expenses)}</td>
                <td className="whitespace-nowrap py-2.5 pl-2 text-right">{num(s.closingBalance)}</td>
              </tr>
            ))}
            <tr className="font-semibold">
              <td className="py-2.5 pr-2">Média</td>
              <td className="whitespace-nowrap py-2.5 pl-2 text-right txt-gramado">{num(report.avgIncome)}</td>
              <td className="whitespace-nowrap py-2.5 pl-2 text-right txt-debito">{num(report.avgExpenses)}</td>
              <td className="py-2.5 pl-2 text-right">—</td>
            </tr>
          </tbody>
        </table>
      </section>

      {pix?.key && (
        <section className="card-modern p-4 sm:p-5">
          <h2 className="text-lg font-bold text-brand-navy dark:text-white">PIX do grupo</h2>
          <p className="mt-1 break-all text-base font-semibold">{pix.key}</p>
          {pix.name && <p className="text-sm text-muted-foreground">{pix.name}</p>}
          <Button variant="outline" size="sm" className="mt-2" onClick={() => navigator.clipboard.writeText(pix.key!).then(() => toast.success('Chave PIX copiada'))}>
            <Copy className="size-4" /> Copiar chave
          </Button>
        </section>
      )}
    </div>
  )
}
