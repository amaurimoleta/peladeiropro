'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { AlertTriangle, Check, ChevronDown, ChevronRight, CreditCard, DotsThree, FileText, House, Trophy, LogOut, Receipt, Sparkles, UserRound, Users, Wallet } from '@/components/fin/icons'
import { Modal } from './ui'
import { Logo } from '@/components/shared/logo'
import { ThemeToggle } from '@/components/shared/theme-toggle'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { Copilot } from './copilot'
import { Crest, type CrestConfig } from './crest'
import { useFinance } from './finance-provider'
import type { SubState } from '@/lib/saas/subscription'

const NAV = [
  { href: '', label: 'Resumo', icon: House },
  { href: '/cobrancas', label: 'Cobranças', icon: Receipt },
  { href: '/caixa', label: 'Caixa', icon: Wallet },
  { href: '/grupo', label: 'Grupo', icon: Users },
]

// Itens que, no celular, ficam no botão "Mais" da barra inferior
const MORE = [
  { href: '/grupo', label: 'Grupo', hint: 'Jogadores, valores, brasão e categorias', icon: Users },
  { href: '/placar', label: 'Placar e ranking', hint: 'Adimplentes × inadimplentes e quem paga em dia', icon: Trophy },
  { href: '/prestacao', label: 'Prestação de contas', hint: 'Entradas, saídas e relatório anual', icon: FileText },
  { href: '/assinatura', label: 'Assinatura', hint: 'Plano do PeladeiroPro, vencimento e pagamento', icon: CreditCard },
]

interface Props {
  groupId: string
  groupName: string
  groups: { id: string; name: string; crest?: Partial<CrestConfig> | null }[]
  userName: string
  avatarUrl?: string | null
  isMaster: boolean
  subscription?: SubState
  children: React.ReactNode
}

export function AppShell({ groupId, groupName, groups, userName, avatarUrl, isMaster, subscription, children }: Props) {
  const pathname = usePathname()
  const router = useRouter()
  const [copilotOpen, setCopilotOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const [switcherOpen, setSwitcherOpen] = useState(false)
  const [deskSwitcher, setDeskSwitcher] = useState(false)
  const base = `/dashboard/${groupId}`
  const { data } = useFinance()
  const crest = data?.group.crest ?? groups.find(g => g.id === groupId)?.crest
  const isActive = (href: string) => (href === '' ? pathname === base : pathname.startsWith(base + href))

  async function logout() {
    await createClient().auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <div className="min-h-dvh bg-background lg:pl-64 print:!pl-0">
      {/* Topo: marca + grupo aberto */}
      <header className="print:hidden gradient-brand sticky top-0 z-40 pt-[env(safe-area-inset-top)] text-white shadow-md lg:hidden">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4 pl-[max(1rem,env(safe-area-inset-left))] sm:gap-3 min-[450px]:max-lg:pr-[calc(var(--rail-w)+0.5rem)]">
          <Link href="/dashboard" aria-label="PeladeiroPro, início" className="shrink-0 max-sm:[&_img]:h-[22px] max-sm:[&_img]:w-auto">
            <Logo size="sm" variant="white" />
          </Link>

          <div className="relative flex min-w-0 flex-1 justify-end sm:ml-6 sm:flex-none sm:justify-start">
            <button
              type="button"
              onClick={() => groups.length > 1 && setSwitcherOpen(o => !o)}
              aria-haspopup={groups.length > 1 ? 'listbox' : undefined}
              aria-expanded={switcherOpen}
              className={cn(
                'flex h-10 min-w-0 max-w-full items-center gap-1.5 rounded-full bg-white/10 py-1 pl-1 pr-3 text-left ring-1 ring-white/10 sm:max-w-xs sm:gap-2',
                groups.length > 1 ? 'hover:bg-white/20' : 'cursor-default',
              )}
            >
              <Crest name={groupName} crest={crest} size={30} />
              <span className="line-clamp-2 text-[0.75rem] font-bold leading-tight min-[400px]:max-[449px]:text-sm">{groupName.trim()}</span>
              {groups.length > 1 && <ChevronDown className="size-4 shrink-0 opacity-80" />}
            </button>
            {switcherOpen && (
              <>
                <button type="button" aria-label="Fechar" className="fixed inset-0 z-40 cursor-default" onClick={() => setSwitcherOpen(false)} />
                <ul role="listbox" className="absolute right-0 z-50 mt-2 w-72 overflow-hidden rounded-2xl border bg-popover p-1.5 text-popover-foreground shadow-xl sm:left-0 sm:right-auto">
                  <li className="px-3 pb-1.5 pt-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{isMaster ? 'Todos os grupos' : 'Seus grupos'}</li>
                  {groups.map(g => (
                    <li key={g.id}>
                      <Link
                        href={`/dashboard/${g.id}${pathname.slice(base.length)}`}
                        role="option"
                        aria-selected={g.id === groupId}
                        onClick={() => setSwitcherOpen(false)}
                        className="flex h-12 items-center gap-2.5 rounded-xl px-2 text-sm font-medium hover:bg-muted"
                      >
                        <Crest name={g.name} crest={g.id === groupId ? crest : g.crest} size={32} />
                        <span className="flex-1 truncate">{g.name.trim()}</span>
                        {g.id === groupId && <Check className="size-4 text-brand-green" />}
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>

          <div className="flex shrink-0 items-center sm:ml-auto sm:gap-1">
            <Link href="/dashboard/profile" aria-label="Meu perfil" className="mr-1 flex items-center gap-2 rounded-xl p-1 hover:bg-white/10">
              <UserPhoto url={avatarUrl} name={userName} className="size-8" />
              <span className="hidden max-w-40 truncate text-sm text-white/75 md:block">{userName}</span>
            </Link>
            <span className="hidden sm:inline [&_button]:size-10 [&_button]:text-white/80 [&_button:hover]:bg-white/10 [&_button:hover]:text-white">
              <ThemeToggle />
            </span>
            <button type="button" onClick={logout} aria-label="Sair" className="grid size-10 place-items-center rounded-xl hover:bg-white/10">
              <LogOut className="size-[1.125rem]" />
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-6xl gap-6 px-4 pl-[max(1rem,env(safe-area-inset-left))] min-[450px]:max-lg:pr-[calc(var(--rail-w)+1rem)] lg:px-6 print:!px-0">
        {/* Menu lateral (computador): coluna azul da marca, como no mockup */}
        <aside aria-label="Principal" className="print:!hidden gradient-brand fixed inset-y-0 left-0 z-40 hidden w-64 flex-col gap-4 overflow-y-auto px-4 py-5 text-white lg:flex">
          <Link href="/dashboard" aria-label="PeladeiroPro, início" className="px-2 pb-1">
            <Logo size="sm" variant="white" />
          </Link>
          <div className="relative">
            <button
              type="button"
              onClick={() => groups.length > 1 && setDeskSwitcher(o => !o)}
              aria-haspopup={groups.length > 1 ? 'listbox' : undefined}
              aria-expanded={deskSwitcher}
              className={cn('flex w-full items-center gap-3 rounded-2xl bg-white/[0.07] p-3 text-left ring-1 ring-white/10', groups.length > 1 && 'hover:bg-white/[0.12]')}
            >
              <Crest name={groupName} crest={crest} size={44} />
              <span className="min-w-0 flex-1">
                <b className="block truncate font-heading text-[0.9375rem] leading-tight">{groupName.trim()}</b>
                <span className="text-xs text-white/60">{groups.length > 1 ? 'Trocar de grupo' : 'Seu grupo'}</span>
              </span>
              {groups.length > 1 && <ChevronDown className="size-4 shrink-0 opacity-80" />}
            </button>
            {deskSwitcher && (
              <>
                <button type="button" aria-label="Fechar" className="fixed inset-0 z-40 cursor-default" onClick={() => setDeskSwitcher(false)} />
                <ul role="listbox" className="absolute inset-x-0 z-50 mt-2 overflow-hidden rounded-2xl border bg-popover p-1.5 text-popover-foreground shadow-xl">
                  {groups.map(g => (
                    <li key={g.id}>
                      <Link
                        href={`/dashboard/${g.id}${pathname.slice(base.length)}`}
                        role="option"
                        aria-selected={g.id === groupId}
                        onClick={() => setDeskSwitcher(false)}
                        className="flex h-12 items-center gap-2.5 rounded-xl px-2 text-sm font-medium hover:bg-muted"
                      >
                        <Crest name={g.name} crest={g.id === groupId ? crest : g.crest} size={32} />
                        <span className="flex-1 truncate">{g.name.trim()}</span>
                        {g.id === groupId && <Check className="size-4 text-brand-green" />}
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
          <button type="button" onClick={() => setCopilotOpen(true)} className="flex h-12 items-center gap-3 rounded-2xl bg-gradient-to-br from-brand-green-light to-brand-green px-3 font-heading text-sm font-bold text-brand-navy shadow-[0_10px_28px_-10px_rgba(0,200,83,0.8)] transition-transform hover:-translate-y-0.5">
            <Sparkles className="size-5" />
            Falar com o copiloto
          </button>
          <nav className="grid gap-1">
            {[...NAV, { href: '/placar', label: 'Placar e ranking', icon: Trophy }, { href: '/prestacao', label: 'Prestação de contas', icon: FileText }, { href: '/assinatura', label: 'Assinatura', icon: CreditCard }].map(item => {
              const on = isActive(item.href)
              return (
                <Link
                  key={item.href}
                  href={base + item.href}
                  aria-current={on ? 'page' : undefined}
                  className={cn('flex h-12 items-center gap-3 rounded-xl px-2 text-sm font-semibold transition-colors', on ? 'bg-white/[0.09] text-white' : 'text-white/70 hover:bg-white/[0.05] hover:text-white')}
                >
                  <span className={cn('grid size-9 place-items-center rounded-[0.7rem] transition-colors', on ? 'bg-brand-green text-brand-navy' : 'bg-white/[0.06]')}>
                    <item.icon className="size-5" />
                  </span>
                  {item.label}
                </Link>
              )
            })}
          </nav>
          <div className="mt-auto flex items-center gap-2 border-t border-white/10 pt-4">
            <Link href="/dashboard/profile" aria-label="Meu perfil" className="-m-1 flex min-w-0 flex-1 items-center gap-2 rounded-xl p-1 hover:bg-white/[0.06]">
              <UserPhoto url={avatarUrl} name={userName} className="size-9" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{userName}</span>
                <span className="text-xs text-white/60">{isMaster ? 'Master' : 'Administrador'} · Meu perfil</span>
              </span>
            </Link>
            <span className="[&_button]:size-9 [&_button]:text-white/80 [&_button:hover]:bg-white/10 [&_button:hover]:text-white">
              <ThemeToggle />
            </span>
            <button type="button" onClick={logout} aria-label="Sair" className="grid size-9 place-items-center rounded-xl text-white/80 hover:bg-white/10 hover:text-white">
              <LogOut className="size-[1.125rem]" />
            </button>
          </div>
        </aside>

        <main className="min-w-0 flex-1 pb-[calc(7.5rem+env(safe-area-inset-bottom))] pt-5 min-[450px]:pb-12 lg:pt-8 print:!p-0">
          {subscription && <SubscriptionBanner state={subscription} href={`${base}/assinatura`} hidden={pathname.startsWith(`${base}/assinatura`)} />}
          {children}
        </main>
      </div>

      {/* Trilho lateral direito, em azul da marca: iPhone Duo (fechado e aberto), dobráveis, iPad e celular deitado */}
      <nav
        aria-label="Principal"
        className="print:!hidden nav-rail gradient-brand fixed inset-y-0 right-0 z-40 hidden flex-col items-center gap-1 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-white shadow-[-4px_0_16px_rgba(27,31,75,0.18)] min-[450px]:max-lg:flex"
      >
        {[...NAV, { href: '/placar', label: 'Placar', icon: Trophy }, { href: '/prestacao', label: 'Prestação', icon: FileText }].map(item => (
          <RailItem key={item.href} href={base + item.href} active={isActive(item.href)} label={item.label} icon={item.icon} />
        ))}
        <div className="flex-1" />
        <button
          type="button"
          onClick={() => setCopilotOpen(true)}
          aria-label="Abrir o copiloto"
          className="grid size-14 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-green-light to-brand-green text-brand-navy shadow-[0_4px_15px_rgba(0,200,83,0.3)] active:scale-95 [@media(max-height:499px)]:size-11"
        >
          <Sparkles className="size-6" />
        </button>
        <span className="text-xs font-semibold text-white/75 [@media(max-height:499px)]:hidden">Copiloto</span>
      </nav>

      {/* Barra inferior (celular) */}
      <nav aria-label="Principal" className="print:hidden fixed inset-x-0 bottom-0 z-40 border-t bg-card/95 backdrop-blur-xl pb-[env(safe-area-inset-bottom)] min-[450px]:hidden">
        <div className="mx-auto grid h-16 max-w-md grid-cols-5 items-center">
          {NAV.slice(0, 2).map(item => (
            <BottomItem key={item.href} href={base + item.href} active={isActive(item.href)} label={item.label} icon={item.icon} />
          ))}
          <div className="grid place-items-center">
            <button
              type="button"
              onClick={() => setCopilotOpen(true)}
              aria-label="Abrir o copiloto"
              className="-mt-6 grid size-14 place-items-center rounded-full border-4 border-background bg-gradient-to-br from-brand-green-light to-brand-green text-brand-navy shadow-[0_4px_15px_rgba(0,200,83,0.3)] active:scale-95"
            >
              <Sparkles className="size-6" />
            </button>
          </div>
          <BottomItem href={base + '/caixa'} active={isActive('/caixa')} label="Caixa" icon={Wallet} />
          <button type="button" onClick={() => setMoreOpen(true)} aria-haspopup="dialog"
            className={cn('flex h-full flex-col items-center justify-center gap-0.5 text-xs font-semibold', MORE.some(m => isActive(m.href)) ? 'txt-gramado' : 'text-muted-foreground')}>
            <span className={cn('grid h-7 w-12 place-items-center rounded-full transition-colors', MORE.some(m => isActive(m.href)) && 'bg-brand-green/15 dark:bg-brand-green/20')}>
              <DotsThree className="size-[1.375rem]" />
            </span>
            Mais
          </button>
        </div>
      </nav>

      {moreOpen && (
        <Modal open onOpenChange={o => !o && setMoreOpen(false)} title="Mais">
          <ul className="-mx-1 grid">
            {[...MORE, { href: null, label: 'Meu perfil', hint: 'Nome, foto, e-mail e senha', icon: UserRound }].map(item => {
              const href = item.href === null ? '/dashboard/profile' : base + item.href
              const on = item.href !== null && isActive(item.href)
              return (
                <li key={item.label}>
                  <Link href={href} onClick={() => setMoreOpen(false)} aria-current={on ? 'page' : undefined}
                    className={cn('flex min-h-14 items-center gap-3 rounded-xl px-2 py-2 hover:bg-muted', on && 'bg-brand-green/10')}>
                    <span className={cn('grid size-10 shrink-0 place-items-center rounded-xl bg-muted', on && 'bg-brand-green/20 txt-gramado')}><item.icon className="size-5" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-base font-semibold">{item.label}</span>
                      <span className="block truncate text-sm text-muted-foreground">{item.hint}</span>
                    </span>
                    <ChevronRight className="size-5 text-muted-foreground" />
                  </Link>
                </li>
              )
            })}
          </ul>
        </Modal>
      )}

      <Copilot open={copilotOpen} onOpenChange={setCopilotOpen} />
    </div>
  )
}

function initials(name: string) {
  return name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?'
}

function RailItem({ href, active, label, icon: Icon }: { href: string; active: boolean; label: string; icon: typeof Receipt }) {
  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex min-h-14 w-full flex-col items-center justify-center gap-0.5 text-xs font-semibold [@media(max-height:499px)]:min-h-11',
        active ? 'text-brand-green-light' : 'text-white/70 hover:text-white',
      )}
    >
      <span className={cn('grid h-7 w-12 place-items-center rounded-full transition-colors', active && 'bg-brand-green/20')}>
        <Icon className="size-[1.375rem]" />
      </span>
      <span className="[@media(max-height:499px)]:sr-only">{label}</span>
    </Link>
  )
}

function BottomItem({ href, active, label, icon: Icon }: { href: string; active: boolean; label: string; icon: typeof Receipt }) {
  return (
    <Link href={href} aria-current={active ? 'page' : undefined} className={cn('flex h-full flex-col items-center justify-center gap-0.5 text-xs font-semibold', active ? 'txt-gramado' : 'text-muted-foreground')}>
      <span className={cn('grid h-7 w-12 place-items-center rounded-full transition-colors', active && 'bg-brand-green/15 dark:bg-brand-green/20')}>
        <Icon className="size-[1.375rem]" />
      </span>
      {label}
    </Link>
  )
}

/** Foto do usuário, ou as iniciais quando não há foto. */
export function UserPhoto({ url, name, className }: { url?: string | null; name: string; className?: string }) {
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt="" className={cn('shrink-0 rounded-full object-cover ring-2 ring-white/15', className)} />
  }
  return <span aria-hidden className={cn('grid shrink-0 place-items-center rounded-full bg-white/[0.12] font-heading text-xs font-bold', className)}>{initials(name)}</span>
}

/** Aviso da assinatura do PeladeiroPro: teste acabando, carência ou grupo só para consulta. */
function SubscriptionBanner({ state, href, hidden }: { state: SubState; href: string; hidden: boolean }) {
  if (hidden) return null
  const d = state.daysLeft ?? 0
  const show = (state.kind === 'trial' && !state.auto) || state.kind === 'grace' || state.kind === 'expired' || state.kind === 'canceled' || (state.kind === 'active' && d <= 7 && !state.auto)
  if (!show) return null
  const blocked = !state.canWrite
  const text =
    state.kind === 'trial' ? `Teste grátis: ${d === 1 ? 'falta 1 dia' : `faltam ${d} dias`}. Assine para continuar lançando depois.`
    : state.kind === 'active' ? `Sua assinatura vence em ${d === 1 ? '1 dia' : `${d} dias`}.`
    : state.kind === 'grace' ? `Assinatura vencida. Você ainda pode lançar por ${d === 1 ? '1 dia' : `${d} dias`}.`
    : 'Grupo só para consulta: a assinatura não está em dia. Nada foi apagado.'
  return (
    <div className="print:hidden mb-4">
      <Link href={href} className={cn('flex min-h-11 items-center gap-3 rounded-2xl border px-4 py-2.5 text-sm font-semibold transition-colors',
        blocked ? 'border-[#FF0039]/35 bg-[#FF0039]/[0.08] hover:bg-[#FF0039]/[0.12]'
        : state.kind === 'trial' ? 'border-brand-green/30 bg-brand-green/[0.07] hover:bg-brand-green/[0.11]'
        : 'border-[#FFB020]/35 bg-[#FFB020]/[0.08] hover:bg-[#FFB020]/[0.12]')}>
        {blocked || state.kind === 'grace' ? <AlertTriangle className={cn('size-5 shrink-0', blocked ? 'txt-debito' : 'text-[#FFB020]')} /> : <CreditCard className="size-5 shrink-0 txt-gramado" />}
        <span className="min-w-0 flex-1">{text}</span>
        <span className="shrink-0 txt-gramado">{blocked ? 'Renovar' : state.kind === 'trial' ? 'Ver planos' : 'Pagar'}</span>
        <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
      </Link>
    </div>
  )
}
