'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { BarChart3, Check, ChevronDown, FileText, LogOut, Receipt, Sparkles, Users, Wallet } from 'lucide-react'
import { Logo } from '@/components/shared/logo'
import { ThemeToggle } from '@/components/shared/theme-toggle'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { Copilot } from './copilot'

const NAV = [
  { href: '', label: 'Resumo', icon: BarChart3 },
  { href: '/cobrancas', label: 'Cobranças', icon: Receipt },
  { href: '/caixa', label: 'Caixa', icon: Wallet },
  { href: '/grupo', label: 'Grupo', icon: Users },
]

interface Props {
  groupId: string
  groupName: string
  groups: { id: string; name: string }[]
  userName: string
  isMaster: boolean
  children: React.ReactNode
}

export function AppShell({ groupId, groupName, groups, userName, isMaster, children }: Props) {
  const pathname = usePathname()
  const router = useRouter()
  const [copilotOpen, setCopilotOpen] = useState(false)
  const [switcherOpen, setSwitcherOpen] = useState(false)
  const base = `/dashboard/${groupId}`
  const isActive = (href: string) => (href === '' ? pathname === base : pathname.startsWith(base + href))

  async function logout() {
    await createClient().auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <div className="min-h-dvh bg-background">
      {/* Topo: marca + grupo aberto */}
      <header className="gradient-brand sticky top-0 z-40 pt-[env(safe-area-inset-top)] text-white shadow-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 pl-[max(1rem,env(safe-area-inset-left))] sm:gap-3 min-[450px]:max-lg:pr-[calc(var(--rail-w)+0.5rem)]">
          <Link href="/dashboard" aria-label="PeladeiroPro, início" className="shrink-0 max-[399px]:[&_img]:h-[18px] max-[399px]:[&_img]:w-auto min-[450px]:max-[559px]:[&_img]:h-[18px] min-[450px]:max-[559px]:[&_img]:w-auto">
            <Logo size="sm" variant="white" />
          </Link>

          <div className="relative flex min-w-0 flex-1 justify-end sm:ml-6 sm:flex-none sm:justify-start">
            <button
              type="button"
              onClick={() => groups.length > 1 && setSwitcherOpen(o => !o)}
              aria-haspopup={groups.length > 1 ? 'listbox' : undefined}
              aria-expanded={switcherOpen}
              className={cn(
                'flex h-11 min-w-0 max-w-full items-center gap-1.5 rounded-xl bg-white/10 px-2.5 text-left sm:max-w-xs sm:gap-2 sm:px-3',
                groups.length > 1 ? 'hover:bg-white/20' : 'cursor-default',
              )}
            >
              <span className="truncate text-base font-bold">{groupName.trim()}</span>
              {groups.length > 1 && <ChevronDown className="size-4 shrink-0 opacity-80" />}
            </button>
            {switcherOpen && (
              <>
                <button type="button" aria-label="Fechar" className="fixed inset-0 z-40 cursor-default" onClick={() => setSwitcherOpen(false)} />
                <ul role="listbox" className="absolute right-0 z-50 mt-2 w-72 overflow-hidden rounded-2xl border bg-popover p-1.5 text-popover-foreground shadow-xl sm:left-0 sm:right-auto">
                  <li className="px-3 pb-1.5 pt-2 text-sm font-semibold text-muted-foreground">{isMaster ? 'Todos os grupos' : 'Seus grupos'}</li>
                  {groups.map(g => (
                    <li key={g.id}>
                      <Link
                        href={`/dashboard/${g.id}${pathname.slice(base.length)}`}
                        role="option"
                        aria-selected={g.id === groupId}
                        onClick={() => setSwitcherOpen(false)}
                        className="flex h-11 items-center justify-between gap-2 rounded-xl px-3 text-base hover:bg-muted"
                      >
                        <span className="truncate">{g.name.trim()}</span>
                        {g.id === groupId && <Check className="size-4 text-brand-green" />}
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>

          <div className="flex shrink-0 items-center sm:ml-auto sm:gap-1">
            <span className="mr-2 hidden max-w-40 truncate text-sm text-white/75 md:block">{userName}</span>
            <span className="hidden sm:inline [&_button]:size-11 [&_button]:text-white/80 [&_button:hover]:bg-white/10 [&_button:hover]:text-white">
              <ThemeToggle />
            </span>
            <button type="button" onClick={logout} aria-label="Sair" className="grid size-11 place-items-center rounded-xl hover:bg-white/10">
              <LogOut className="size-5" />
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-6xl gap-6 px-4 pl-[max(1rem,env(safe-area-inset-left))] min-[450px]:max-lg:pr-[calc(var(--rail-w)+1rem)] lg:px-6">
        {/* Menu lateral (computador) */}
        <nav aria-label="Principal" className="sticky top-16 hidden h-[calc(100dvh-4rem)] w-60 shrink-0 flex-col gap-1 py-6 lg:flex">
          <p className="px-3 pb-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground/80">Tesouraria</p>
          {[...NAV, { href: '/prestacao', label: 'Prestação de contas', icon: FileText }].map(item => {
            const on = isActive(item.href)
            return (
              <Link
                key={item.href}
                href={base + item.href}
                aria-current={on ? 'page' : undefined}
                className={cn(
                  'group flex h-14 items-center gap-3 rounded-[1.05rem] px-2 text-base font-semibold transition-colors',
                  on ? 'bg-card text-brand-navy shadow-sm ring-1 ring-black/5 dark:text-white dark:ring-white/10' : 'text-muted-foreground hover:bg-card/70 hover:text-foreground',
                )}
              >
                <span
                  className={cn(
                    'medal medal-sm transition-colors',
                    on ? 'medal-solid medal-gramado' : 'bg-muted text-muted-foreground group-hover:bg-brand-navy/10 group-hover:text-brand-navy dark:group-hover:text-white',
                  )}
                >
                  <item.icon />
                </span>
                {item.label}
              </Link>
            )
          })}
          <button type="button" onClick={() => setCopilotOpen(true)} className="btn-modern-green mt-4 flex h-12 items-center justify-center gap-2 text-base">
            <Sparkles className="size-5" />
            Copiloto
          </button>
          <p className="mt-2 px-3 text-sm text-muted-foreground">Ex.: “Marcos pagou dezembro hoje”</p>
        </nav>

        <main className="min-w-0 flex-1 pb-32 pt-5 min-[450px]:pb-12 lg:pt-6">{children}</main>
      </div>

      {/* Trilho lateral direito, em azul da marca: iPhone Duo (fechado e aberto), dobráveis, iPad e celular deitado */}
      <nav
        aria-label="Principal"
        className="nav-rail gradient-brand fixed inset-y-0 right-0 z-40 hidden flex-col items-center gap-1 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-white shadow-[-4px_0_16px_rgba(27,31,75,0.18)] min-[450px]:max-lg:flex"
      >
        {[...NAV, { href: '/prestacao', label: 'Prestação', icon: FileText }].map(item => (
          <RailItem key={item.href} href={base + item.href} active={isActive(item.href)} label={item.label} icon={item.icon} />
        ))}
        <div className="flex-1" />
        <button
          type="button"
          onClick={() => setCopilotOpen(true)}
          aria-label="Abrir o copiloto"
          className="grid size-[3.875rem] shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-green-light to-brand-green text-brand-navy shadow-[0_4px_15px_rgba(0,200,83,0.3)] active:scale-95 [@media(max-height:499px)]:size-12"
        >
          <Sparkles className="size-7" />
        </button>
        <span className="text-sm font-bold text-white/75 [@media(max-height:499px)]:hidden">Copiloto</span>
      </nav>

      {/* Barra inferior (celular) */}
      <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-40 border-t bg-card/95 backdrop-blur-xl pb-[env(safe-area-inset-bottom)] min-[450px]:hidden">
        <div className="mx-auto grid h-[4.25rem] max-w-md grid-cols-5 items-center">
          {NAV.slice(0, 2).map(item => (
            <BottomItem key={item.href} href={base + item.href} active={isActive(item.href)} label={item.label} icon={item.icon} />
          ))}
          <div className="grid place-items-center">
            <button
              type="button"
              onClick={() => setCopilotOpen(true)}
              aria-label="Abrir o copiloto"
              className="-mt-7 grid size-[3.875rem] place-items-center rounded-full border-4 border-background bg-gradient-to-br from-brand-green-light to-brand-green text-brand-navy shadow-[0_4px_15px_rgba(0,200,83,0.3)] active:scale-95"
            >
              <Sparkles className="size-7" />
            </button>
          </div>
          {NAV.slice(2).map(item => (
            <BottomItem key={item.href} href={base + item.href} active={isActive(item.href)} label={item.label} icon={item.icon} />
          ))}
        </div>
      </nav>

      <Copilot open={copilotOpen} onOpenChange={setCopilotOpen} />
    </div>
  )
}

function RailItem({ href, active, label, icon: Icon }: { href: string; active: boolean; label: string; icon: typeof Receipt }) {
  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex min-h-[3.75rem] w-full flex-col items-center justify-center gap-1 text-sm font-bold [@media(max-height:499px)]:min-h-11',
        active ? 'text-brand-green-light' : 'text-white/70 hover:text-white',
      )}
    >
      <span className={cn('grid h-8 w-14 place-items-center rounded-full transition-colors', active && 'bg-brand-green/20')}>
        <Icon className="size-6" />
      </span>
      <span className="[@media(max-height:499px)]:sr-only">{label}</span>
    </Link>
  )
}

function BottomItem({ href, active, label, icon: Icon }: { href: string; active: boolean; label: string; icon: typeof Receipt }) {
  return (
    <Link href={href} aria-current={active ? 'page' : undefined} className={cn('flex h-full flex-col items-center justify-center gap-1 text-sm font-bold', active ? 'txt-gramado' : 'text-muted-foreground')}>
      <span className={cn('grid h-8 w-14 place-items-center rounded-full transition-colors', active && 'bg-brand-green/15 dark:bg-brand-green/20')}>
        <Icon className="size-6" />
      </span>
      {label}
    </Link>
  )
}
