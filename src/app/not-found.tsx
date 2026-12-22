import Link from 'next/link'
import { Logo } from '@/components/shared/logo'

// 404 com a cara do app: endereço que não existe, link antigo ou digitado errado.
export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center bg-[#0A0C1F] px-6 py-10 text-[#EDEEF7]">
      <div className="grid w-full max-w-sm justify-items-center gap-5 text-center">
        <Logo size="sm" variant="white" />
        <p className="font-heading text-[3.5rem] font-extrabold leading-none text-[#3DFF8E]">404</p>
        <h1 className="font-heading text-[1.75rem] font-extrabold leading-tight">Bola fora: essa página não existe</h1>
        <p className="text-base text-[#A3A8CC]">O link pode estar errado ou ter mudado. Se recebeu pelo WhatsApp, peça um link novo ao tesoureiro do grupo.</p>
        <div className="grid w-full gap-2">
          <Link href="/dashboard" className="btn-modern-green flex h-12 items-center justify-center text-base text-brand-navy">Ir para os meus grupos</Link>
          <Link href="/" className="flex h-12 items-center justify-center rounded-xl border border-white/15 text-base font-semibold hover:bg-white/5">Página inicial</Link>
        </div>
      </div>
    </div>
  )
}
