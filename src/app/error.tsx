'use client'

import { useEffect } from 'react'
import Link from 'next/link'

// Erro inesperado numa tela: mensagem em português e um jeito de tentar de novo.
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error) }, [error])
  return (
    <div className="grid min-h-[70dvh] place-items-center px-6 py-10">
      <div className="grid w-full max-w-sm justify-items-center gap-4 text-center">
        <h1 className="font-heading text-[1.75rem] font-extrabold leading-tight">Deu ruim por aqui</h1>
        <p className="text-base text-muted-foreground">Algo falhou ao abrir esta tela. Nada foi perdido: tente de novo em instantes.</p>
        <div className="grid w-full gap-2">
          <button type="button" onClick={reset} className="btn-modern-green flex h-12 items-center justify-center text-base text-brand-navy">Tentar de novo</button>
          <Link href="/dashboard" className="flex h-12 items-center justify-center rounded-xl border text-base font-semibold hover:bg-muted">Voltar aos meus grupos</Link>
        </div>
      </div>
    </div>
  )
}
