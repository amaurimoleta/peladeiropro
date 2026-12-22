'use client'

import { useRef, useSyncExternalStore } from 'react'
import { ChevronLeft, ChevronRight, CircleDollarSign, Goal, Hand, PartyPopper, Shirt, Tag, type LucideIcon } from '@/components/fin/icons'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { type Month, addMonths, monthName, money } from '@/lib/finance/core'

const noop = () => () => {}
/** Endereço do site sem quebrar a hidratação (no servidor é vazio). */
export function useOrigin() {
  return useSyncExternalStore(noop, () => window.location.origin, () => '')
}

export type Tone = 'navy' | 'gramado' | 'debito' | 'alerta' | 'previsto' | 'neutro'

/** Medalhão de ícone: dá peso e significado de cor ao ícone (cheio nos títulos, suave nas listas). */
export function Medal({ icon: Icon, tone = 'navy', variant = 'soft', size = 'md', className }: { icon: LucideIcon; tone?: Tone; variant?: 'solid' | 'soft'; size?: 'sm' | 'md' | 'lg'; className?: string }) {
  return (
    <span aria-hidden className={cn('medal', `medal-${size}`, `medal-${variant}`, `medal-${tone}`, className)}>
      <Icon />
    </span>
  )
}

/** Iniciais do jogador, tingidas pela situação. */
export function Avatar({ name, status, photo, className }: { name: string; status?: 'pago' | 'aberto' | 'disp' | 'isento'; photo?: string | null; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  if (photo) return <span aria-hidden className={cn('avatar overflow-hidden p-0', status && `avatar-${status}`, className)}><img src={photo} alt="" className="size-full rounded-full object-cover" loading="lazy" /></span>
  const parts = name.trim().split(/\s+/)
  const ini = ((parts[0]?.[0] || '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
  return <span aria-hidden className={cn('avatar', status && `avatar-${status}`, className)}>{ini}</span>
}

/** Ícone de cada categoria de despesa (as personalizadas usam a etiqueta). */
export function categoryIcon(category: string): LucideIcon {
  const c = category.toLowerCase()
  if (/quadra|campo|aluguel/.test(c)) return Goal
  if (/goleiro/.test(c)) return Hand
  if (/material|equipamento|bola|colete|uniforme/.test(c)) return Shirt
  if (/bebida|churrasco|confra/.test(c)) return PartyPopper
  if (/mensalidade|avulso|entrada|receita/.test(c)) return CircleDollarSign
  return Tag
}

export function PageTitle({ title, subtitle, action, icon, tone = 'navy' }: { title: string; subtitle?: string; action?: React.ReactNode; icon?: LucideIcon; tone?: Tone }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 [.grid>&]:mb-1">
      <div className="flex min-w-0 items-center gap-3">
        {icon && <Medal icon={icon} tone={tone} variant="solid" size="lg" />}
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight text-brand-navy dark:text-white">{title}</h1>
          {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  )
}

export function Panel({ title, action, children, className, icon, tone = 'navy' }: { title?: string; action?: React.ReactNode; children: React.ReactNode; className?: string; icon?: LucideIcon; tone?: Tone }) {
  return (
    <section className={cn('card-modern p-4 sm:p-5', className)}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            {icon && <Medal icon={icon} tone={tone} size="sm" />}
            {title && <h2 className="min-w-0 text-[1.25rem] font-extrabold leading-6 text-brand-navy dark:text-white">{title}</h2>}
          </div>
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
    <div className="flex items-center gap-0.5 rounded-xl border bg-card p-1">
      <button type="button" aria-label="Mês anterior" onClick={() => onChange(addMonths(month, -1))} className="grid size-10 place-items-center rounded-lg hover:bg-muted">
        <ChevronLeft className="size-[1.125rem]" />
      </button>
      <span className="min-w-[8.5rem] whitespace-nowrap text-center text-base font-semibold">{monthName(month, { capital: true })}</span>
      <button
        type="button"
        aria-label="Próximo mês"
        disabled={!!max && next > max}
        onClick={() => onChange(next)}
        className="grid size-10 place-items-center rounded-lg hover:bg-muted disabled:opacity-30"
      >
        <ChevronRight className="size-[1.125rem]" />
      </button>
    </div>
  )
}

export function Modal({ open, onOpenChange, title, description, children }: { open: boolean; onOpenChange: (o: boolean) => void; title: string; description?: string; children: React.ReactNode }) {
  // O foco inicial vai para o título: a janela abre no topo (sem rolar até o primeiro botão) e sem abrir o teclado.
  const titleRef = useRef<HTMLHeadingElement>(null)
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="overflow-y-auto p-5" initialFocus={titleRef}>
        <DialogHeader className="pr-10">
          <DialogTitle ref={titleRef} tabIndex={-1} className="outline-none text-[1.25rem] font-extrabold text-brand-navy dark:text-white">{title}</DialogTitle>
          {description && <DialogDescription className="text-sm">{description}</DialogDescription>}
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
            'h-9 rounded-lg px-3.5 text-sm font-semibold transition-colors',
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
    <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
      {options.map(o => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'h-8 shrink-0 rounded-full border px-2.5 text-sm font-semibold transition-colors',
            value === o.value ? 'border-brand-navy bg-brand-navy text-white' : 'bg-card text-muted-foreground hover:text-foreground',
          )}
        >
          {o.label}
          {o.count !== undefined && <span className="ml-1 tabular-nums opacity-75">{o.count}</span>}
        </button>
      ))}
    </div>
  )
}

/** Ilustração das telas vazias: meio-campo com a bola parada e a marca do pênalti. */
function EmptyField() {
  return (
    <svg viewBox="0 0 160 84" className="mx-auto mb-3 h-20 w-auto" aria-hidden>
      <rect x="4" y="4" width="152" height="76" rx="10" className="fill-[#00C853]/[0.08] stroke-[#00C853]/40" strokeWidth="1.5" />
      <line x1="80" y1="4" x2="80" y2="80" className="stroke-[#00C853]/40" strokeWidth="1.5" />
      <circle cx="80" cy="42" r="16" fill="none" className="stroke-[#00C853]/40" strokeWidth="1.5" />
      <rect x="4" y="24" width="20" height="36" fill="none" className="stroke-[#00C853]/40" strokeWidth="1.5" />
      <rect x="136" y="24" width="20" height="36" fill="none" className="stroke-[#00C853]/40" strokeWidth="1.5" />
      <circle cx="80" cy="42" r="7.5" className="fill-white stroke-[#0D0F26] dark:stroke-[#0D0F26]" strokeWidth="1.2" />
      <path d="M80 37.5l3 2.2-1.1 3.5h-3.8L77 39.7z" className="fill-[#0D0F26]" />
    </svg>
  )
}

/** icon é aceito por compatibilidade; a ilustração do campo substitui o ícone. */
export function Empty({ title, text, action }: { title: string; text?: string; action?: React.ReactNode; icon?: LucideIcon }) {
  return (
    <div className="rounded-2xl border border-dashed p-5 text-center">
      <EmptyField />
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
      <div className="flex items-center gap-3.5">
        <Skeleton className="size-12 rounded-[1.05rem]" />
        <div className="grid gap-2"><Skeleton className="h-7 w-40 rounded-lg" /><Skeleton className="h-4 w-56 rounded-md" /></div>
      </div>
      <Skeleton className="h-44" />
      <div className="grid gap-4 sm:grid-cols-2"><Skeleton className="h-28" /><Skeleton className="h-28" /></div>
      <Skeleton className="h-64" />
    </div>
  )
}

/** Barras horizontais simples (despesas por categoria etc.). */
export function Bars({ items, color = '#FF0039', withIcons }: { items: { label: string; amount: number }[]; color?: string; withIcons?: boolean }) {
  const max = Math.max(1, ...items.map(i => i.amount))
  return (
    <ul className="grid gap-3">
      {items.map(i => (
        <li key={i.label} className="grid gap-1.5">
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="flex min-w-0 items-center gap-2.5">
              {withIcons && <Medal icon={categoryIcon(i.label)} tone="debito" size="sm" />}
              <span className="truncate">{i.label}</span>
            </span>
            <span className="tabular-nums font-semibold">{money(i.amount)}</span>
          </div>
          <div className="h-2 rounded-full bg-muted">
            <div className="h-2 rounded-full" style={{ width: `${(i.amount / max) * 100}%`, background: color }} />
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
