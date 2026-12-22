import Link from 'next/link'
import { Logo } from '@/components/shared/logo'

// Moldura das telas de entrada (login, cadastro, convite): marca à esquerda no
// computador, faixa no topo no celular, formulário em destaque.
export function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh grid-rows-[auto_1fr] bg-background lg:grid-cols-[1fr_1.1fr] lg:grid-rows-1">
      <aside className="gradient-brand flex flex-col justify-between px-6 pb-5 pt-[max(1.25rem,env(safe-area-inset-top))] text-white lg:px-12 lg:py-10">
        <Link href="/" aria-label="PeladeiroPro, página inicial" className="w-fit">
          <Logo size="sm" variant="white" />
        </Link>
        <div className="hidden max-w-md lg:block">
          <p className="text-balance font-heading text-4xl font-extrabold leading-[1.1] tracking-tight">A tesouraria da pelada, sem planilha e sem climão.</p>
          <p className="mt-4 text-lg text-white/75">Mensalidades, avulsos, despesas e prestação de contas do grupo num lugar só.</p>
        </div>
        <p className="hidden text-sm text-white/60 lg:block">Teste grátis, sem cartão. Jogador não precisa de conta.</p>
      </aside>

      <main className="flex items-start justify-center px-4 py-10 sm:items-center sm:px-6">
        <div className="w-full max-w-sm">
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-brand-navy dark:text-white">{title}</h1>
          {subtitle && <p className="mt-1 text-base text-muted-foreground">{subtitle}</p>}
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-8 text-base text-muted-foreground">{footer}</div>}
        </div>
      </main>
    </div>
  )
}
