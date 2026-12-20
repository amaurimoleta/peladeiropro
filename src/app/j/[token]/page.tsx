'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { toast } from 'sonner'
import { Check, Copy, Phone } from '@/components/fin/icons'
import { createClient } from '@/lib/supabase/client'
import { Logo } from '@/components/shared/logo'
import { LoadingPage, Panel } from '@/components/fin/ui'
import { Input } from '@/components/ui/input'
import { type Month, money, monthName } from '@/lib/finance/core'

type Status = {
  name: string
  member_type: string
  has_phone: boolean
  group_name: string
  pix_key: string | null
  pix_beneficiary_name: string | null
  open: { month: Month; amount: number; due_date: string }[]
  paid: { month: Month; paid_at: string | null }[]
}

export default function PlayerPage() {
  const { token } = useParams<{ token: string }>()
  const [supabase] = useState(() => createClient())
  const [state, setState] = useState<{ data: Status | null; error: string | null; loading: boolean }>({ data: null, error: null, loading: true })
  const [phone, setPhone] = useState('')
  const [saving, setSaving] = useState(false)
  const [phoneSaved, setPhoneSaved] = useState(false)

  useEffect(() => {
    supabase.rpc('get_player_status', { p_token: token }).then(({ data, error }) => {
      if (error) setState({ data: null, error: 'Não foi possível carregar agora. Tente de novo em instantes.', loading: false })
      else if (!data) setState({ data: null, error: 'Link inválido. Peça um link novo ao tesoureiro do grupo.', loading: false })
      else setState({ data: data as Status, error: null, loading: false })
    })
  }, [supabase, token])

  async function savePhone(e: React.FormEvent) {
    e.preventDefault()
    const digits = phone.replace(/\D/g, '')
    if (digits.length < 10 || digits.length > 13) {
      toast.error('Confira o número', { description: 'Use DDD + número, por exemplo (41) 99999-0000.' })
      return
    }
    setSaving(true)
    const { error } = await supabase.rpc('set_player_phone', { p_token: token, p_phone: digits })
    setSaving(false)
    if (error) {
      toast.error('Não deu para salvar', { description: 'Tente de novo em instantes.' })
      return
    }
    setPhoneSaved(true)
    toast.success('WhatsApp salvo. Valeu!')
  }

  async function copyPix(key: string) {
    try {
      await navigator.clipboard.writeText(key)
      toast.success('Chave PIX copiada')
    } catch {
      toast.error('Não deu para copiar. Selecione a chave e copie manualmente.')
    }
  }

  const d = state.data
  const first = d?.name.trim().split(/\s+/)[0] ?? ''
  const total = d?.open.reduce((s, f) => s + Number(f.amount), 0) ?? 0

  return (
    <div className="min-h-dvh bg-background">
      <header className="gradient-brand text-white">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-3 px-4 py-4">
          <Logo size="sm" variant="white" />
          <span className="text-sm text-white/75">Minha situação</span>
        </div>
        {d && (
          <div className="mx-auto max-w-lg px-4 pb-6">
            <p className="text-base text-white/80">{d.group_name}</p>
            <h1 className="font-heading text-2xl font-bold leading-tight">Fala, {first}!</h1>
          </div>
        )}
      </header>
      <main className="mx-auto grid max-w-lg gap-4 px-4 py-5">
        {state.loading && <LoadingPage />}
        {state.error && <p className="card-modern p-5 text-base">{state.error}</p>}
        {d && (
          <>
            <Panel>
              {d.member_type === 'isento' ? (
                <p className="text-base font-semibold txt-gramado">Você é isento de mensalidade neste grupo.</p>
              ) : d.open.length === 0 ? (
                <p className="text-base font-semibold txt-gramado">Tudo em dia. Valeu por manter a pelada de pé!</p>
              ) : (
                <div className="grid gap-3">
                  <p className="text-base">Em aberto</p>
                  <p className="font-heading text-[2rem] font-extrabold leading-none tabular-nums txt-debito">{money(total)}</p>
                  <ul className="divide-y rounded-xl border">
                    {d.open.map(f => (
                      <li key={f.month} className="flex items-center justify-between gap-3 px-3 py-2">
                        <span className="text-base">{monthName(f.month, { capital: true, year: true })}</span>
                        <span className="whitespace-nowrap text-base font-semibold tabular-nums">{money(Number(f.amount))}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Panel>

            {d.open.length > 0 && d.pix_key && (
              <Panel title="Pagar com PIX">
                <div className="grid gap-3">
                  <div className="rounded-xl bg-muted p-3">
                    <p className="break-all text-base font-semibold">{d.pix_key}</p>
                    {d.pix_beneficiary_name && <p className="text-sm text-muted-foreground">Favorecido: {d.pix_beneficiary_name}</p>}
                  </div>
                  <button type="button" onClick={() => copyPix(d.pix_key!)} className="btn-modern-green flex h-12 items-center justify-center gap-2 text-base text-brand-navy">
                    <Copy className="size-5" /> Copiar chave PIX
                  </button>
                  <p className="text-sm text-muted-foreground">Depois de pagar, mande o comprovante ao tesoureiro. A baixa aparece aqui quando ele registrar.</p>
                </div>
              </Panel>
            )}

            {d.paid.length > 0 && (
              <Panel title="Últimos pagamentos">
                <ul className="grid gap-1">
                  {d.paid.map(p => (
                    <li key={p.month} className="flex items-center gap-2 text-base">
                      <Check className="size-4 txt-gramado" aria-hidden /> {monthName(p.month, { capital: true, year: true })}
                    </li>
                  ))}
                </ul>
              </Panel>
            )}

            {!d.has_phone && !phoneSaved && (
              <Panel title="Seu WhatsApp">
                <form onSubmit={savePhone} className="grid gap-3">
                  <p className="text-sm text-muted-foreground">O tesoureiro usa o número só para avisos de mensalidade do grupo.</p>
                  <label className="grid gap-1.5">
                    <span className="text-sm font-medium">DDD + número</span>
                    <Input type="tel" inputMode="tel" autoComplete="tel" placeholder="(41) 99999-0000" value={phone} onChange={e => setPhone(e.target.value)} />
                  </label>
                  <button type="submit" disabled={saving} className="btn-modern-green flex h-12 items-center justify-center gap-2 text-base text-brand-navy disabled:opacity-60">
                    <Phone className="size-5" /> {saving ? 'Salvando…' : 'Salvar WhatsApp'}
                  </button>
                </form>
              </Panel>
            )}
            {phoneSaved && <p className="card-modern p-4 text-base txt-gramado">WhatsApp salvo. Valeu!</p>}
          </>
        )}
        <p className="mt-4 text-center text-sm text-muted-foreground">Link pessoal: não repasse para outras pessoas.</p>
      </main>
    </div>
  )
}
