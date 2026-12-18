'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { type Month, addMonths, monthName, money } from '@/lib/finance/core'

export function PageTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-[1.75rem] font-bold leading-tight text-brand-navy dark:text-white">{title}</h1>
        {subtitle && <p className="mt-1 text-base text-muted-foreground">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

export function Panel({ title, action, children, className }: { title?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn('card-modern p-4 sm:p-5', className)}>
      {(title || action) && (
        <div className="mb-3 flex items-center justify-between gap-3">
          {title && <h2 className="min-w-0 text-lg font-bold text-brand-navy dark:text-white">{title}</h2>}
          {action && <div className="shrink-0 whitespace-nowrap">{action}</div>}
        </div>
      )}
      {children}
    </section>
  )
}

export function Amount({ value, tone, className }: { value: number; tone?: 'in' | 'out' | 'auto'; className?: string }) {
  const t = tone === 'auto' ? (value < 0 ? 'out' : 'in') : tone
  return (
    <span className={cn('tabular-nums whitespace-nowrap', t === 'in' && 'txt-gramado', t === 'out' && 'txt-debito', className)}>
      {t === 'in' ? '+\u00A0' : t === 'out' ? '−\u00A0' : ''}
      {money(t ? Math.abs(value) : value)}
    </span>
  )
}

export function Chip({ kind, children }: { kind: 'pago' | 'aberto' | 'disp' | 'isento' | 'agendado'; children: React.ReactNode }) {
  return <span className={cn('chip', `chip-${kind}`)}>{children}</span>
}

export function MonthNav({ month, onChange, max }: { month: Month; onChange: (m: Month) => void; max?: Month }) {
  const next = addMonths(month, 1)
  return (
    <div className="flex items-center gap-1 rounded-xl border bg-card p-1">
      <button type="button" aria-label="Mês anterior" onClick={() => onChange(addMonths(month, -1))} className="grid size-11 place-items-center rounded-lg hover:bg-muted">
        <ChevronLeft className="size-5" />
      </button>
      <span className="min-w-[9.5rem] whitespace-nowrap text-center text-base font-semibold">{monthName(month, { capital: true })}</span>
      <button
        type="button"
        aria-label="Próximo mês"
        disabled={!!max && next > max}
        onClick={() => onChange(next)}
        className="grid size-11 place-items-center rounded-lg hover:bg-muted disabled:opacity-30"
      >
        <ChevronRight className="size-5" />
      </button>
    </div>
  )
}

export function Modal({ open, onOpenChange, title, description, children }: { open: boolean; onOpenChange: (o: boolean) => void; title: string; description?: string; children: React.ReactNode }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto p-5 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-brand-navy dark:text-white">{title}</DialogTitle>
          {description && <DialogDescription className="text-base">{description}</DialogDescription>}
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  )
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="grid gap-1.5">
      <span className="text-sm font-semibold text-foreground">{label}</span>
      {children}
      {hint && <span className="text-sm text-muted-foreground">{hint}</span>}
    </label>
  )
}

export function NativeSelect({ className, ...props }: React.ComponentProps<'select'>) {
  return (
    <select
      className={cn(
        'h-11 w-full rounded-xl border border-input bg-background px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50',
        className,
      )}
      {...props}
    />
  )
}

export function Segmented<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  return (
    <div role="tablist" className="inline-flex rounded-xl bg-muted p-1">
      {options.map(o => (
        <button
          key={o.value}
          role="tab"
          type="button"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'h-10 rounded-lg px-4 text-base font-semibold transition-colors',
            value === o.value ? 'bg-card text-brand-navy shadow-sm dark:text-white' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function FilterChips<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string; count?: number }[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(o => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'h-9 rounded-full border px-3.5 text-sm font-semibold transition-colors',
            value === o.value ? 'border-brand-navy bg-brand-navy text-white' : 'bg-card text-muted-foreground hover:text-foreground',
          )}
        >
          {o.label}
          {o.count !== undefined && <span className="ml-1.5 tabular-nums opacity-75">{o.count}</span>}
        </button>
      ))}
    </div>
  )
}

export function Empty({ title, text, action }: { title: string; text?: string; action?: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed p-6 text-center">
      <p className="text-base font-semibold">{title}</p>
      {text && <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">{text}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-2xl bg-muted', className)} />
}

export function LoadingPage() {
  return (
    <div className="grid gap-4" aria-busy="true" aria-label="Carregando">
      <Skeleton className="h-9 w-48" />
      <Skeleton className="h-40" />
      <Skeleton className="h-28" />
      <Skeleton className="h-64" />
    </div>
  )
}

/** Barras horizontais simples (despesas por categoria etc.). */
export function Bars({ items, color = '#FF0039' }: { items: { label: string; amount: number }[]; color?: string }) {
  const max = Math.max(1, ...items.map(i => i.amount))
  return (
    <ul className="grid gap-3">
      {items.map(i => (
        <li key={i.label} className="grid gap-1">
          <div className="flex items-baseline justify-between gap-3 text-base">
            <span className="truncate">{i.label}</span>
            <span className="tabular-nums font-semibold">{money(i.amount)}</span>
          </div>
          <div className="h-2.5 rounded-full bg-muted">
            <div className="h-2.5 rounded-full" style={{ width: `${(i.amount / max) * 100}%`, background: color }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

export function parseAmount(s: string): number | null {
  const v = parseFloat(String(s).replace(/\s|R\$/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'))
  return Number.isFinite(v) && v >= 0 ? Math.round(v * 100) / 100 : null
}
