'use client'

// Boas-vindas e criação do grupo, uma etapa por tela:
// boas-vindas → nome → valores → brasão → PIX → jogadores → revisão.
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { ArrowLeft, ArrowRight, Check, FileText, Receipt, Sparkles, Users, Wallet } from '@/components/fin/icons'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Field, parseAmount } from '@/components/fin/ui'
import { CREST_PALETTES, CREST_PRESETS, Crest, CrestBackdrop, CrestLockup, LEAGUE_STYLES, crestInitials, resolveCrest, type CrestConfig } from '@/components/fin/crest'
import { Logo } from '@/components/shared/logo'
import { money } from '@/lib/finance/core'

type Draft = {
  name: string
  fee: string
  guest: string
  dueDay: string
  crest: Partial<CrestConfig>
  pixKey: string
  pixName: string
  players: string
}

const EMPTY: Draft = { name: '', fee: '', guest: '', dueDay: '10', crest: {}, pixKey: '', pixName: '', players: '' }
const STORE = 'peladeiro-novo-grupo'
const STEPS = ['Boas-vindas', 'Nome', 'Valores', 'Brasão', 'PIX', 'Jogadores', 'Revisão'] as const
const NAME_IDEAS = ['Pelada de Quinta', 'Futebol de Domingo', 'Racha da Firma', 'Os Boleiros', 'Amigos da Bola']

export default function NovoGrupoPage() {
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [d, setD] = useState<Draft>({ ...EMPTY, crest: { style: 'escudo', palette: 'celeste' } })
  const [firstName, setFirstName] = useState('')
  const [busy, setBusy] = useState(false)

  // Rascunho guardado no aparelho: quem sai no meio não perde o que preencheu.
  useEffect(() => {
    let saved: { d?: Partial<Draft>; step?: number } | null = null
    try { saved = JSON.parse(localStorage.getItem(STORE) || 'null') } catch { /* rascunho inválido: começa do zero */ }
    // depois da primeira pintura (o servidor não tem acesso ao rascunho do aparelho)
    if (saved?.d) { const s = saved; queueMicrotask(() => { setD({ ...EMPTY, ...s.d }); setStep(s.step ?? 0) }) }
    createClient().auth.getUser().then(({ data: { user } }) => {
      const n = (user?.user_metadata?.full_name as string | undefined) || ''
      setFirstName(n.split(' ')[0] || '')
    })
  }, [])
  useEffect(() => { localStorage.setItem(STORE, JSON.stringify({ d, step })) }, [d, step])

  const set = (p: Partial<Draft>) => setD(prev => ({ ...prev, ...p }))
  const groupName = d.name.trim() || 'Seu grupo'
  const crest = useMemo(() => resolveCrest(groupName, d.crest), [groupName, d.crest])
  const players = d.players.split('\n').map(s => s.trim()).filter(Boolean)
  const feeV = parseAmount(d.fee)
  const guestV = d.guest.trim() ? parseAmount(d.guest) : 0
  const day = Number(d.dueDay)

  const problem = (): string | null => {
    if (step === 1 && d.name.trim().length < 3) return 'Dê um nome com pelo menos 3 letras.'
    if (step === 2) {
      if (feeV === null || feeV <= 0) return 'Informe o valor da mensalidade, como 85.'
      if (guestV === null) return 'O valor do avulso precisa ser um número, como 25.'
      if (!(day >= 1 && day <= 28)) return 'O vencimento precisa ser um dia entre 1 e 28.'
    }
    return null
  }

  function next() {
    const p = problem()
    if (p) return toast.error(p)
    setStep(s => Math.min(s + 1, STEPS.length - 1))
    window.scrollTo({ top: 0 })
  }
  const back = () => { setStep(s => Math.max(s - 1, 0)); window.scrollTo({ top: 0 }) }

  async function create() {
    setBusy(true)
    const sb = createClient()
    try {
      const { data: { user } } = await sb.auth.getUser()
      if (!user) throw new Error('Sua sessão expirou. Entre de novo.')
      const { data: group, error } = await sb.from('groups').insert({
        name: d.name.trim(), monthly_fee_amount: feeV, due_day: day, created_by: user.id,
        crest: { ...crest, mono: crest.mono },
        pix_key: d.pixKey.trim() || null, pix_beneficiary_name: d.pixName.trim() || null,
      }).select('id').single()
      if (error) throw error
      const admin = await sb.from('group_members').insert({
        group_id: group.id, profile_id: user.id, name: (user.user_metadata?.full_name as string) || user.email || 'Administrador', role: 'admin',
      })
      if (admin.error) throw admin.error
      const prices = await sb.from('group_prices').insert([
        { group_id: group.id, kind: 'mensalidade', amount: feeV, valid_from: '2000-01', created_by: user.id },
        { group_id: group.id, kind: 'avulso', amount: guestV ?? 0, valid_from: '2000-01', created_by: user.id },
      ])
      if (prices.error) throw prices.error
      if (players.length) {
        const r = await sb.from('group_members').insert(players.map(name => ({ group_id: group.id, name, role: 'member', member_type: 'mensalista' })))
        if (r.error) throw r.error
      }
      localStorage.removeItem(STORE)
      toast.success('Grupo criado! Bem-vindo ao PeladeiroPro.')
      router.push(`/dashboard/${group.id}`)
      router.refresh()
    } catch (err) {
      toast.error('Não consegui criar o grupo', { description: (err as Error).message })
      setBusy(false)
    }
  }

  const last = step === STEPS.length - 1
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      {/* Topo com progresso */}
      <header className="sticky top-0 z-20 border-b border-border bg-background/90 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex h-14 max-w-xl items-center justify-between gap-3 px-4">
          <span className="dark:hidden"><Logo size="sm" /></span><span className="hidden dark:inline"><Logo size="sm" variant="white" /></span>
          <Link href="/dashboard?voltar=1" className="-mr-2 inline-flex min-h-11 items-center px-2 text-sm font-semibold text-muted-foreground hover:text-foreground">Sair</Link>
        </div>
        {step > 0 && (
          <div className="mx-auto max-w-xl px-4 pb-3">
            <div className="flex items-center justify-between text-[0.75rem] font-semibold text-muted-foreground">
              <span>Passo {step} de {STEPS.length - 1} · {STEPS[step]}</span>
              <span>{Math.round((step / (STEPS.length - 1)) * 100)}%</span>
            </div>
            <div className="mt-1.5 grid grid-cols-6 gap-1" aria-hidden>
              {STEPS.slice(1).map((_, i) => <span key={i} className={`h-1.5 rounded-full ${i < step ? 'bg-brand-green' : 'bg-muted'}`} />)}
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-xl flex-1 px-4 pb-32 pt-6">
        {step === 0 && (
          <section className="grid gap-6">
            <div className="relative overflow-hidden rounded-[1.5rem] bg-brand-navy p-6 text-white">
              <CrestBackdrop name="PeladeiroPro" crest={{ style: 'diagonal', palette: 'noite' }} />
              <div className="relative">
                <p className="text-sm font-semibold uppercase tracking-wider text-[#3DFF8E]">Bem-vindo{firstName ? `, ${firstName}` : ''}!</p>
                <h1 className="mt-2 font-heading text-[2.5rem] font-extrabold leading-[1.02]">A tesouraria da sua pelada, sem planilha.</h1>
                <p className="mt-3 text-base text-white/80">Em 6 passos rápidos você monta o grupo. Leva uns 2 minutos e dá para mudar tudo depois.</p>
              </div>
            </div>
            <ul className="grid gap-3">
              {[
                { icon: Receipt, t: 'Cobranças sem confusão', s: 'Quem pagou, quem deve e o link do PIX para cobrar no WhatsApp.' },
                { icon: Wallet, t: 'Caixa sempre em dia', s: 'Despesas por categoria, fixas lançadas todo mês e média mensal.' },
                { icon: FileText, t: 'Prestação de contas pronta', s: 'Um link para o grupo ver entradas, saídas e o saldo do mês.' },
                { icon: Sparkles, t: 'Copiloto', s: 'Escreva ou fale “Bruno pagou dezembro” e pronto.' },
              ].map(({ icon: I, t, s }) => (
                <li key={t} className="card-modern flex items-start gap-3 p-4">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-green/15 txt-gramado"><I className="size-5" /></span>
                  <span><b className="block font-heading text-[1.0625rem]">{t}</b><span className="text-sm text-muted-foreground">{s}</span></span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {step === 1 && (
          <StepHead title="Como se chama a pelada?" sub="É o nome que aparece no app, na prestação de contas e no link para o grupo.">
            <Field label="Nome do grupo"><Input autoFocus value={d.name} maxLength={40} onChange={e => set({ name: e.target.value })} placeholder="Ex.: Pelada de Quinta" className="h-12 text-lg" /></Field>
            <div className="flex flex-wrap gap-2">
              {NAME_IDEAS.map(n => <button key={n} type="button" onClick={() => set({ name: n })} className="rounded-full border border-border px-3 py-1.5 text-sm font-semibold text-muted-foreground hover:bg-muted hover:text-foreground">{n}</button>)}
            </div>
          </StepHead>
        )}

        {step === 2 && (
          <StepHead title="Quanto custa jogar?" sub="Valores de hoje. Quando mudarem, você registra o novo valor a partir de um mês e o histórico fica guardado.">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Mensalidade (R$)"><Input autoFocus inputMode="decimal" value={d.fee} onChange={e => set({ fee: e.target.value })} placeholder="85" className="h-12 text-lg" /></Field>
              <Field label="Avulso (opcional)"><Input inputMode="decimal" value={d.guest} onChange={e => set({ guest: e.target.value })} placeholder="25" className="h-12 text-lg" /></Field>
            </div>
            <div className="grid gap-2">
              <span className="text-sm font-semibold text-muted-foreground">Vencimento da mensalidade</span>
              <div className="grid grid-cols-5 gap-2">
                {['5', '10', '15', '20', '25'].map(v => (
                  <button key={v} type="button" aria-pressed={d.dueDay === v} onClick={() => set({ dueDay: v })} className={`h-12 rounded-xl border text-base font-bold ${d.dueDay === v ? 'border-brand-green bg-brand-green/10 txt-gramado' : 'border-border hover:bg-muted'}`}>Dia {v}</button>
                ))}
              </div>
              <Field label="Outro dia (1 a 28)"><Input inputMode="numeric" value={d.dueDay} maxLength={2} onChange={e => set({ dueDay: e.target.value.replace(/\D/g, '') })} /></Field>
            </div>
          </StepHead>
        )}

        {step === 3 && (
          <StepHead title="Monte o brasão" sub="Escolha um estilo e as cores. Depois dá para trocar em Grupo → Editar brasão.">
            <div className="relative overflow-hidden rounded-[1.25rem] bg-brand-navy p-4 text-white">
              <CrestBackdrop name={groupName} crest={crest} />
              <div className="relative flex items-center justify-between gap-3">
                <CrestLockup name={groupName} crest={crest} size={64} className="min-w-0" />
                <button type="button" aria-label="Sortear estilo e cores" title="Surpreenda-me" onClick={() => { const p = CREST_PRESETS[Math.floor(Math.random() * CREST_PRESETS.length)]; set({ crest: { ...p.crest } }) }} className="grid size-11 shrink-0 place-items-center rounded-full bg-white/15 hover:bg-white/25"><Sparkles className="size-5" /></button>
              </div>
            </div>
            <div className="grid gap-2">
              <span className="text-sm font-semibold text-muted-foreground">Estilo</span>
              <div className="grid grid-cols-4 gap-2">
                {[{ value: 'escudo' as const, label: 'Escudo' }, ...LEAGUE_STYLES].map(o => (
                  <button key={o.value} type="button" aria-pressed={crest.style === o.value} onClick={() => set({ crest: { ...d.crest, style: o.value } })} className={`grid justify-items-center gap-1 rounded-2xl border p-2 text-[0.75rem] font-semibold ${crest.style === o.value ? 'border-brand-green bg-brand-green/10 txt-gramado' : 'border-border hover:bg-muted'}`}>
                    <Crest name={groupName} crest={{ ...crest, style: o.value }} size={44} />{o.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid gap-2">
              <span className="text-sm font-semibold text-muted-foreground">Cores</span>
              <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
                {Object.entries(CREST_PALETTES).map(([k, p]) => (
                  <button key={k} type="button" aria-label={p.name} title={p.name} aria-pressed={crest.palette === k} onClick={() => set({ crest: { ...d.crest, palette: k } })} className={`grid shrink-0 justify-items-center gap-1 rounded-2xl border p-2 ${crest.palette === k ? 'border-brand-green bg-brand-green/10' : 'border-border hover:bg-muted'}`}>
                    <Crest name={groupName} crest={{ ...crest, palette: k }} size={40} />
                  </button>
                ))}
              </div>
            </div>
            <Field label="Sigla" hint="Até 3 letras. Sugerimos pelo nome."><Input value={d.crest.mono ?? crestInitials(groupName)} maxLength={3} onChange={e => set({ crest: { ...d.crest, mono: e.target.value.toUpperCase() } })} /></Field>
          </StepHead>
        )}

        {step === 4 && (
          <StepHead title="Para onde vai o PIX?" sub="A chave aparece no link de cobrança de cada jogador, pronta para copiar. Opcional: dá para pular e cadastrar depois.">
            <Field label="Chave PIX"><Input value={d.pixKey} onChange={e => set({ pixKey: e.target.value })} placeholder="CPF, celular, e-mail ou chave aleatória" className="h-12" /></Field>
            <Field label="Nome de quem recebe"><Input value={d.pixName} onChange={e => set({ pixName: e.target.value })} placeholder="Como aparece no banco" className="h-12" /></Field>
          </StepHead>
        )}

        {step === 5 && (
          <StepHead title="Quem joga?" sub="Um nome por linha. Entram como mensalistas; telefone, goleiro isento e avulsos você ajusta depois em Grupo. Opcional.">
            <textarea value={d.players} onChange={e => set({ players: e.target.value })} rows={9} placeholder={'Bruno Dias\nDiego Ramos\nMarcos Silva'} className="w-full rounded-xl border border-input bg-transparent px-3 py-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
            <p className="text-sm text-muted-foreground"><Users className="mr-1 inline size-4" />{players.length} {players.length === 1 ? 'jogador' : 'jogadores'} na lista</p>
          </StepHead>
        )}

        {step === 6 && (
          <StepHead title="Tudo certo?" sub="Confira e crie o grupo. Você cai direto no Resumo.">
            <div className="relative overflow-hidden rounded-[1.25rem] bg-brand-navy p-5 text-white">
              <CrestBackdrop name={groupName} crest={crest} />
              <div className="relative"><CrestLockup name={groupName} crest={crest} size={72} /></div>
            </div>
            <dl className="card-modern divide-y divide-border">
              {[
                ['Mensalidade', feeV ? `${money(feeV)} · vence dia ${day}` : '—', 2],
                ['Avulso por jogo', guestV ? money(guestV) : 'Sem avulso', 2],
                ['PIX', d.pixKey.trim() ? `${d.pixKey.trim()}${d.pixName.trim() ? ` · ${d.pixName.trim()}` : ''}` : 'Cadastrar depois', 4],
                ['Jogadores', players.length ? `${players.length} mensalistas` : 'Cadastrar depois', 5],
              ].map(([k, v, s]) => (
                <div key={k as string} className="flex items-center justify-between gap-3 px-4 py-3">
                  <dt className="text-sm text-muted-foreground">{k}</dt>
                  <dd className="flex min-w-0 items-center gap-2 text-right text-base font-semibold"><span className="truncate">{v}</span><button type="button" onClick={() => setStep(s as number)} className="shrink-0 text-sm font-semibold txt-gramado">Editar</button></dd>
                </div>
              ))}
            </dl>
          </StepHead>
        )}
      </main>

      {/* Navegação fixa embaixo */}
      <footer className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <div className="mx-auto flex max-w-xl items-center gap-2 px-4 py-3">
          {step > 0 && <Button variant="outline" className="h-12 px-4" onClick={back} aria-label="Voltar"><ArrowLeft className="size-5" /></Button>}
          {step === 4 || step === 5 ? (
            <Button variant="ghost" className="h-12" onClick={() => { if (step === 4) set({ pixKey: '', pixName: '' }); setStep(step + 1) }}>Pular</Button>
          ) : null}
          {last ? (
            <Button disabled={busy} onClick={create} className="btn-modern-green h-12 flex-1 text-base text-brand-navy"><Check className="size-5" /> {busy ? 'Criando…' : 'Criar grupo'}</Button>
          ) : (
            <Button onClick={next} className="btn-modern-green h-12 flex-1 text-base text-brand-navy">{step === 0 ? 'Começar' : 'Continuar'} <ArrowRight className="size-5" /></Button>
          )}
        </div>
      </footer>
    </div>
  )
}

function StepHead({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-5">
      <div>
        <h1 className="font-heading text-[2rem] font-extrabold leading-tight">{title}</h1>
        <p className="mt-1 text-base text-muted-foreground">{sub}</p>
      </div>
      {children}
    </section>
  )
}
