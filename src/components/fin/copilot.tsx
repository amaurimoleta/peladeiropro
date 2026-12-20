'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Mic, MicOff, Send, Sparkles, Undo2, X } from '@/components/fin/icons'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { parseCommand, type Intent, type Row } from '@/lib/copilot/parse'
import { monthName, money } from '@/lib/finance/core'
import * as A from '@/lib/finance/actions'
import { useFinance } from './finance-provider'

type Msg =
  | { id: number; who: 'user'; text: string }
  | { id: number; who: 'bot'; text: string; rows?: Row[]; intent?: Intent; state?: 'pending' | 'done' | 'cancelled' | 'undone'; undo?: A.Undo }

let seq = 0

function summary(i: Intent): string {
  switch (i.type) {
    case 'fee_payment': return `${i.name} pagou ${monthName(i.month, { year: false })} (${money(i.amount)}).`
    case 'fee_batch': return `${i.items.length} mensalidades pagas (${money(i.items.reduce((s, x) => s + x.amount, 0))}).`
    case 'waive': return `${i.name}: mensalidade dispensada em ${i.months.map(m => monthName(m, { year: false })).join(' e ')}.`
    case 'guest': return `Avulso de ${i.name} lançado${i.paid ? ', pago' : ', em aberto'}.`
    case 'expense': return `${i.description}: ${money(i.amount)} lançado no caixa.`
    case 'price': return `${i.kind === 'mensalidade' ? 'Mensalidade' : 'Avulso'} passa a ${money(i.amount)} a partir de ${monthName(i.from)}.`
    case 'add_member': return `${i.name} entrou no grupo.`
    case 'convert': return `${i.name} agora é mensalista, a partir de ${monthName(i.start)}.`
  }
}

interface SpeechRec {
  lang: string
  interimResults: boolean
  continuous: boolean
  maxAlternatives: number
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null
  onend: (() => void) | null
  onerror: ((e: { error?: string }) => void) | null
  start: () => void
  stop: () => void
  abort?: () => void
}

export function Copilot({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { data, supabase, reload, today } = useFinance()
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [listening, setListening] = useState(false)
  const [heard, setHeard] = useState('')
  const [msgs, setMsgs] = useState<Msg[]>([
    { id: ++seq, who: 'bot', text: 'Oi! Me diga o que aconteceu e eu lanço para você: pagamentos, dispensas, avulsos, despesas, jogadores novos e valores.' },
  ])
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const recRef = useRef<SpeechRec | null>(null)

  const speechSupported = typeof window !== 'undefined' && ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' })
  }, [msgs])

  useEffect(() => {
    if (!open) return
    const t = setTimeout(() => inputRef.current?.focus(), 50)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onOpenChange(false)
    window.addEventListener('keydown', onKey)
    return () => {
      clearTimeout(t)
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onOpenChange])

  // Sugestões montadas com os dados do grupo aberto
  const suggestions = useMemo(() => {
    if (!data) return []
    const out: string[] = []
    const open = data.fees.filter(f => f.status === 'pending' || f.status === 'overdue').sort((a, b) => (a.reference_month < b.reference_month ? -1 : 1))
    const p = open.length ? data.members.find(m => m.id === open[0].member_id) : null
    const first = (n: string) => n.trim().split(/\s+/)[0]
    const d = today.slice(8, 10) + '/' + today.slice(5, 7)
    if (p) out.push(`${first(p.name)} pagou ${monthName(open[0].reference_month, { year: false })} dia ${d}`)
    out.push('Paguei 200 ao goleiro hoje')
    const av = data.members.find(m => m.member_type === 'avulso' && m.status === 'active')
    out.push(`${av ? first(av.name) : 'Pedro'} jogou de avulso hoje e pagou`)
    const m2 = data.members.find(m => m.member_type === 'mensalista' && m.status === 'active' && m.id !== p?.id)
    if (m2) out.push(`${first(m2.name)} está no DM este mês`)
    return out
  }, [data, today])

  function push(m: Msg) {
    setMsgs(xs => [...xs.map(x => (x.who === 'bot' && x.state === 'pending' ? { ...x, state: 'cancelled' as const } : x)), m])
  }

  function send(text?: string) {
    const txt = (text ?? input).trim()
    if (!txt || !data) return
    setInput('')
    const r = parseCommand(txt, {
      today,
      groupName: data.group.name.trim(),
      members: data.members.filter(m => m.status === 'active'),
      fees: data.fees,
      prices: data.prices,
      customCategories: data.categories,
    })
    push({ id: ++seq, who: 'user', text: txt })
    if (!r.ok) push({ id: ++seq, who: 'bot', text: r.error })
    else push({ id: ++seq, who: 'bot', text: 'Entendi assim. Confere?', rows: r.rows, intent: r.intent, state: 'pending' })
  }

  async function execute(i: Intent): Promise<A.Undo> {
    if (!data) throw new Error('Sem dados')
    switch (i.type) {
      case 'fee_payment': return A.payFee(supabase, data, i)
      case 'fee_batch': {
        const undos: (() => Promise<void>)[] = []
        for (const it of i.items) undos.push(await A.payFee(supabase, data, { ...it, date: i.date }))
        return async () => { for (const u of undos.reverse()) await u() }
      }
      case 'waive': return A.waiveFees(supabase, data, i)
      case 'guest': return A.addGuest(supabase, data, i)
      case 'expense': return A.addExpense(supabase, data, i)
      case 'price': return A.setPrice(supabase, data, i)
      case 'add_member': return A.addMember(supabase, data, i)
      case 'convert': return A.updateMember(supabase, data, i.memberId, { member_type: 'mensalista', joined_at: new Date(i.start + '-01T12:00:00').toISOString() })
    }
  }

  async function confirm(msg: Extract<Msg, { who: 'bot' }>) {
    if (!msg.intent || busy) return
    setBusy(true)
    try {
      const undo = await execute(msg.intent)
      setMsgs(xs => xs.map(x => (x.id === msg.id ? { ...msg, state: 'done', undo, text: summary(msg.intent!) } : x)))
      await reload()
    } catch (e) {
      toast.error('Não consegui lançar', { description: e instanceof Error ? e.message : String(e) })
    } finally {
      setBusy(false)
    }
  }

  async function undo(msg: Extract<Msg, { who: 'bot' }>) {
    if (!msg.undo || busy) return
    setBusy(true)
    try {
      await msg.undo()
      setMsgs(xs => xs.map(x => (x.id === msg.id ? { ...msg, state: 'undone', undo: undefined, text: 'Desfeito. Nada foi alterado.' } : x)))
      await reload()
    } catch (e) {
      toast.error('Não consegui desfazer', { description: e instanceof Error ? e.message : String(e) })
    } finally {
      setBusy(false)
    }
  }

  function correct(msg: Extract<Msg, { who: 'bot' }>) {
    const lastUser = [...msgs].reverse().find(m => m.who === 'user' && m.id < msg.id)
    setMsgs(xs => xs.map(x => (x.id === msg.id ? { ...msg, state: 'cancelled' } : x)))
    if (lastUser) setInput(lastUser.text)
    inputRef.current?.focus()
  }

  // Voz: mostra o que está ouvindo e, ao terminar a fala, manda para conferência (nada é gravado sem Confirmar)
  function toggleMic() {
    if (listening) {
      recRef.current?.stop()
      return
    }
    const W = window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec }
    const Ctor = W.SpeechRecognition || W.webkitSpeechRecognition
    if (!Ctor) return
    const rec = new Ctor()
    rec.lang = 'pt-BR'
    rec.interimResults = true
    rec.continuous = false
    rec.maxAlternatives = 1
    let finalText = ''
    rec.onresult = e => {
      let interim = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i]
        if (r.isFinal) finalText += r[0].transcript
        else interim += r[0].transcript
      }
      setHeard((finalText + ' ' + interim).trim())
    }
    rec.onend = () => {
      setListening(false)
      setHeard('')
      const said = finalText.trim()
      if (said) send((input ? input + ' ' : '') + said)
    }
    rec.onerror = e => {
      setListening(false)
      setHeard('')
      if (e?.error === 'no-speech' || e?.error === 'aborted') return
      toast.error(
        e?.error === 'not-allowed' || e?.error === 'service-not-allowed'
          ? 'O microfone está bloqueado. Libere o acesso nos ajustes do navegador ou use o ditado do teclado.'
          : 'Não consegui ouvir. Tente de novo ou use o ditado do teclado.',
      )
    }
    recRef.current = rec
    setHeard('')
    setListening(true)
    try {
      rec.start()
    } catch {
      setListening(false)
    }
  }

  useEffect(() => {
    if (!open) recRef.current?.abort?.()
  }, [open])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50">
      <button type="button" aria-label="Fechar o copiloto" className="absolute inset-0 bg-brand-navy/40 backdrop-blur-[2px]" onClick={() => onOpenChange(false)} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Copiloto"
        className="absolute inset-x-0 bottom-0 flex max-h-[88dvh] flex-col rounded-t-3xl bg-background shadow-2xl sm:inset-y-4 sm:left-auto sm:right-4 sm:max-h-none sm:w-[26rem] sm:rounded-3xl"
      >
        <div className="gradient-brand flex items-center gap-3 rounded-t-3xl px-5 py-4 text-white">
          <span className="grid size-10 place-items-center rounded-full bg-gradient-to-br from-brand-green-light to-brand-green text-brand-navy">
            <Sparkles className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-lg font-bold leading-tight">Copiloto</p>
            <p className="truncate text-sm text-white/75">{data?.group.name.trim()}</p>
          </div>
          <button type="button" onClick={() => onOpenChange(false)} aria-label="Fechar" className="grid size-11 place-items-center rounded-xl hover:bg-white/10">
            <X className="size-5" />
          </button>
        </div>

        <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
          {msgs.map(m =>
            m.who === 'user' ? (
              <div key={m.id} className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-brand-navy px-4 py-2.5 text-base text-white">
                {m.text}
              </div>
            ) : (
              <div key={m.id} className={cn('max-w-[92%] rounded-2xl rounded-bl-md bg-card px-4 py-3 text-base shadow-sm ring-1 ring-foreground/5', m.state === 'cancelled' && 'opacity-60')}>
                <p className="whitespace-pre-line">{m.state === 'done' ? '✓ ' + m.text : m.text}</p>
                {m.rows && m.state !== 'done' && m.state !== 'undone' && (
                  <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-xl bg-muted/60 p-3 text-base">
                    {m.rows.map(r => (
                      <div key={r.k} className="contents">
                        <dt className="text-muted-foreground">{r.k}</dt>
                        <dd className="text-right font-semibold tabular-nums">{r.v}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                {m.state === 'pending' && (
                  <div className="mt-3 flex gap-2">
                    <Button onClick={() => confirm(m)} disabled={busy} className="flex-1 bg-brand-green font-bold text-brand-navy hover:bg-brand-green-dark">
                      Confirmar
                    </Button>
                    <Button variant="outline" onClick={() => correct(m)} disabled={busy} className="flex-1">
                      Corrigir
                    </Button>
                  </div>
                )}
                {m.state === 'done' && m.undo && (
                  <Button variant="ghost" size="sm" onClick={() => undo(m)} disabled={busy} className="mt-2 -ml-2">
                    <Undo2 className="size-4" /> Desfazer
                  </Button>
                )}
              </div>
            ),
          )}
        </div>

        {suggestions.length > 0 && msgs.length < 3 && (
          <div className="flex gap-2 overflow-x-auto px-4 pb-2">
            {suggestions.map(s => (
              <button key={s} type="button" onClick={() => setInput(s)} className="h-9 shrink-0 rounded-full border bg-card px-3.5 text-sm font-medium hover:bg-muted">
                {s}
              </button>
            ))}
          </div>
        )}

        {listening && (
          <div className="mx-4 mb-2 flex items-center gap-3 rounded-2xl bg-brand-navy px-4 py-3 text-white" role="status">
            <span className="relative grid size-9 shrink-0 place-items-center">
              <span className="absolute inset-0 animate-ping rounded-full bg-brand-green/50 motion-reduce:animate-none" />
              <span className="relative grid size-9 place-items-center rounded-full bg-brand-green text-brand-navy">
                <Mic className="size-5" />
              </span>
            </span>
            <p className="min-w-0 flex-1 text-[0.9375rem] leading-snug">{heard || 'Pode falar… ex.: “Marcos pagou novembro dia 25”'}</p>
          </div>
        )}
        {!speechSupported && msgs.length < 3 && (
          <p className="px-4 pb-2 text-[0.8125rem] text-muted-foreground">Para falar, toque no microfone do teclado do celular.</p>
        )}

        <form
          onSubmit={e => {
            e.preventDefault()
            send()
          }}
          className="flex items-center gap-2 border-t px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
        >
          {speechSupported && (
            <button
              type="button"
              onClick={toggleMic}
              aria-label={listening ? 'Parar de ouvir' : 'Falar'}
              aria-pressed={listening}
              className={cn('grid size-11 shrink-0 place-items-center rounded-xl transition-colors', listening ? 'bg-debito text-white' : 'bg-brand-green text-brand-navy hover:bg-brand-green-dark')}
            >
              {listening ? <MicOff className="size-5" /> : <Mic className="size-5" />}
            </button>
          )}
          <input
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder={listening ? 'Ouvindo…' : speechSupported ? 'Fale ou escreva' : 'Ex.: Marcos pagou novembro dia 25/12'}
            aria-label="Mensagem para o copiloto"
            className="h-11 min-w-0 flex-1 rounded-xl border border-input bg-background px-3.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          />
          <button type="submit" aria-label="Enviar" disabled={!input.trim()} className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-navy text-white disabled:opacity-40">
            <Send className="size-5" />
          </button>
        </form>
      </div>
    </div>
  )
}
