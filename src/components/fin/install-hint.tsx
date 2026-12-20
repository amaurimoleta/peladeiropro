'use client'

import { useEffect, useState } from 'react'
import { DeviceMobile, Export, Plus, X } from '@/components/fin/icons'
import { Medal } from './ui'

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }

const KEY = 'pp-install-hint-dismissed'

/** Convite para instalar o app na tela de início. Some quando o app já está instalado ou foi dispensado. */
export function InstallHint() {
  const [mode, setMode] = useState<'ios' | 'prompt' | null>(null)
  const [evt, setEvt] = useState<InstallEvent | null>(null)

  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
    if (standalone || localStorage.getItem(KEY)) return
    const ua = navigator.userAgent
    const ios = /iPhone|iPad|iPod/.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1)
    // Fora do Safari no iPhone (ex.: navegador do WhatsApp) não há "Adicionar à Tela de Início"
    const inApp = /FBAN|FBAV|Instagram|WhatsApp|Line\//i.test(ua)
    let t: ReturnType<typeof setTimeout> | undefined
    if (ios && !inApp) t = setTimeout(() => setMode('ios'), 0)
    const onPrompt = (e: Event) => {
      e.preventDefault()
      setEvt(e as InstallEvent)
      setMode('prompt')
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    return () => {
      if (t) clearTimeout(t)
      window.removeEventListener('beforeinstallprompt', onPrompt)
    }
  }, [])

  function dismiss() {
    localStorage.setItem(KEY, '1')
    setMode(null)
  }

  async function install() {
    if (!evt) return
    await evt.prompt()
    const { outcome } = await evt.userChoice
    if (outcome === 'accepted') dismiss()
  }

  if (!mode) return null
  return (
    <section className="card-modern relative flex items-start gap-3 p-4 print:hidden" aria-label="Instalar o app">
      <Medal icon={DeviceMobile} tone="gramado" variant="solid" />
      <div className="min-w-0 flex-1 pr-8">
        <p className="text-[0.9375rem] font-bold text-brand-navy dark:text-white">Instale o PeladeiroPro no celular</p>
        {mode === 'ios' ? (
          <p className="mt-1 text-[0.9375rem] leading-relaxed text-muted-foreground">
            No Safari, toque em <Export className="mx-0.5 inline size-4 align-[-3px] text-brand-navy dark:text-white" aria-label="Compartilhar" /> <b>Compartilhar</b> e depois em <Plus className="mx-0.5 inline size-4 align-[-3px] text-brand-navy dark:text-white" aria-hidden /> <b>Adicionar à Tela de Início</b>. Ele abre em tela cheia, como um app.
          </p>
        ) : (
          <>
            <p className="mt-1 text-[0.9375rem] text-muted-foreground">Abre em tela cheia, direto do ícone, como um app.</p>
            <button type="button" onClick={install} className="btn-modern-green mt-3 flex h-11 items-center gap-2 px-4 text-[0.9375rem] text-brand-navy">
              <DeviceMobile className="size-5" /> Instalar o app
            </button>
          </>
        )}
      </div>
      <button type="button" onClick={dismiss} aria-label="Dispensar" className="absolute right-2 top-2 grid size-10 place-items-center rounded-xl text-muted-foreground hover:bg-muted">
        <X className="size-5" />
      </button>
    </section>
  )
}
