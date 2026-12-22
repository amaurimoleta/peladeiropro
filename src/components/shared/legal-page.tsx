import Link from 'next/link'
import { ArrowLeft } from '@/components/fin/icons'
import { Logo } from '@/components/shared/logo'

// Moldura das páginas de texto legal (termos e privacidade), no tema Noite de jogo.
export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-[#0D0F26] text-[#EDEEF7]">
      <header className="border-b border-white/10">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/" aria-label="PeladeiroPro, página inicial"><Logo size="sm" variant="white" /></Link>
          <Link href="/" className="inline-flex min-h-11 items-center gap-1.5 px-2 text-sm font-semibold text-white/80 hover:text-white"><ArrowLeft className="size-4" />Início</Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <h1 className="font-heading text-[2.5rem] font-extrabold uppercase leading-none">{title}</h1>
        <p className="mt-3 text-sm text-[#A3A8CC]">Atualizado em {updated}</p>
        <div className="legal mt-8 grid gap-6 text-[1rem] leading-relaxed text-[#C9CCE6] [&_h2]:mt-4 [&_h2]:font-heading [&_h2]:text-[1.375rem] [&_h2]:font-extrabold [&_h2]:text-white [&_li]:ml-5 [&_li]:list-disc [&_ul]:grid [&_ul]:gap-1.5 [&_b]:text-white">
          {children}
        </div>
        <p className="mt-12 border-t border-white/10 pt-6 text-sm text-[#A3A8CC]">
          <Link href="/termos" className="inline-flex min-h-11 items-center pr-3 hover:text-white">Termos de uso</Link>
          <Link href="/privacidade" className="inline-flex min-h-11 items-center px-3 hover:text-white">Política de privacidade</Link>
        </p>
      </main>
    </div>
  )
}
