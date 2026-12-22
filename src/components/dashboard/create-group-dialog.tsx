import Link from 'next/link'
import { Plus } from '@/components/fin/icons'

// Criar grupo agora é um passo a passo em tela cheia (/dashboard/novo-grupo).
// Componente de servidor: classes próprias, sem depender do Button (cliente).
const base = 'inline-flex shrink-0 items-center justify-center gap-2 rounded-xl font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50'

export function CreateGroupDialog({ variant = 'header' }: { variant?: 'header' | 'primary' }) {
  return variant === 'header' ? (
    <Link href="/dashboard/novo-grupo" className={`${base} h-11 bg-white/15 px-3 text-base text-white hover:bg-white/25`}><Plus className="size-5" /><span className="max-[380px]:sr-only"> Novo grupo</span></Link>
  ) : (
    <Link href="/dashboard/novo-grupo" className={`${base} btn-modern-green h-12 px-5 text-base text-brand-navy`}><Plus className="size-5" /> Criar grupo</Link>
  )
}
