'use client'

// Gráficos pequenos do app: saldo mês a mês (Resumo) e despesas previsto × realizado (Caixa).
// Cores fixas do PeladeiroPro: previsto em azul; realizado em vermelho quando passa do previsto e em verde quando fica abaixo.
import { type LedgerData, type Month, addMonths, balanceUntil, monthShort, monthTotals, money } from '@/lib/finance/core'
import { cn } from '@/lib/utils'

const short = (m: Month) => monthShort(m).split('/')[0].slice(0, 3)

export function MonthAxis({ months, highlight }: { months: Month[]; highlight?: Month }) {
  return (
    <div className="mt-1.5 grid gap-1 text-center text-[0.75rem] text-muted-foreground sm:gap-2" style={{ gridTemplateColumns: `repeat(${months.length}, minmax(0, 1fr))` }}>
      {months.map(m => <span key={m} className={cn(m === highlight && 'font-bold text-foreground')}>{short(m)}</span>)}
    </div>
  )
}

/** Saldo ao fim de cada mês, com a média do período tracejada. */
export function BalanceChart({ ledger, month, count = 6 }: { ledger: LedgerData; month: Month; count?: number }) {
  const months = Array.from({ length: count }, (_, i) => addMonths(month, i - count + 1))
  const values = months.map(m => balanceUntil(ledger, m))
  const avg = values.reduce((s, v) => s + v, 0) / values.length
  const lo = Math.min(...values, avg), hi = Math.max(...values, avg)
  const pad = Math.max(1, (hi - lo) * 0.15)
  const W = 320, H = 96
  const x = (i: number) => (values.length === 1 ? W / 2 : (i / (values.length - 1)) * (W - 16) + 8)
  const y = (v: number) => H - 8 - ((v - (lo - pad)) / (hi - lo + 2 * pad)) * (H - 16)
  const pts = values.map((v, i) => `${x(i)},${y(v)}`).join(' ')
  const last = values[values.length - 1]
  const up = last >= values[values.length - 2]
  return (
    <figure className="m-0">
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-24 w-full" role="img" aria-label={`Saldo ao fim de cada mês, de ${money(values[0])} a ${money(last)}. Média de ${money(avg)}.`}>
        <defs>
          <linearGradient id="saldo-area" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#00C853" stopOpacity="0.28" />
            <stop offset="1" stopColor="#00C853" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points={`${x(0)},${H} ${pts} ${x(values.length - 1)},${H}`} fill="url(#saldo-area)" />
        <line x1="0" x2={W} y1={y(avg)} y2={y(avg)} className="stroke-[#2D3278] dark:stroke-[#6C74E0]" strokeWidth="1.5" strokeDasharray="5 5" />
        <polyline points={pts} fill="none" stroke={up ? '#00C853' : '#FF0039'} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        {values.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r={i === values.length - 1 ? 4.5 : 2.5} fill={up ? '#00C853' : '#FF0039'} />)}
      </svg>
      <MonthAxis months={months} highlight={month} />
      <figcaption className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[0.75rem] text-muted-foreground">
        <span className="flex items-center gap-1.5"><span className="inline-block h-0 w-4 border-t-2 border-dashed border-[#2D3278] dark:border-[#6C74E0]" /> Média de {count} meses: <b className="tabular-nums text-foreground">{money(avg)}</b></span>
      </figcaption>
    </figure>
  )
}

/** Despesas de cada mês comparadas ao previsto (despesas fixas ativas). */
export function PlannedVsActual({ ledger, month, planned, count = 6 }: { ledger: LedgerData; month: Month; planned: number; count?: number }) {
  const months = Array.from({ length: count }, (_, i) => addMonths(month, i - count + 1))
  const actual = months.map(m => monthTotals(ledger, m).expenses)
  const max = Math.max(1, planned, ...actual)
  const avg = actual.reduce((s, v) => s + v, 0) / actual.length
  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-[0.75rem] text-muted-foreground">
        <span className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-[#2D3278] dark:bg-[#6C74E0]" /> Previsto ({money(planned)}/mês)</span>
        <span className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-[#FF0039]" /> Acima do previsto</span>
        <span className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-brand-green" /> Dentro do previsto</span>
      </div>
      <div className="grid h-32 items-end gap-1 sm:gap-2" style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }} role="img" aria-label={`Despesas dos últimos ${count} meses comparadas ao previsto de ${money(planned)} por mês. Média de ${money(avg)}.`}>
        {months.map((m, i) => (
          <div key={m} className="flex h-full items-end justify-center gap-1" title={`${m}: previsto ${money(planned)}, realizado ${money(actual[i])}`}>
            <div className="w-1/3 max-w-5 rounded-t bg-[#2D3278] dark:bg-[#6C74E0]" style={{ height: `${(planned / max) * 100}%` }} />
            <div className={cn('w-1/3 max-w-5 rounded-t', actual[i] > planned ? 'bg-[#FF0039]' : 'bg-brand-green')} style={{ height: `${Math.max(1.5, (actual[i] / max) * 100)}%` }} />
          </div>
        ))}
      </div>
      <MonthAxis months={months} highlight={month} />
      <p className="mt-2 text-[0.75rem] text-muted-foreground">Média de saídas em {count} meses: <b className="tabular-nums text-foreground">{money(avg)}</b> · previsto {money(planned)}</p>
    </div>
  )
}
