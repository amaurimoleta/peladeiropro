'use client'

import { useEffect, useRef, useState } from 'react'
import { BadgeDollarSign, Camera, Copy, IdCard, Trash2, PaintBrush, Plus, Repeat, Settings2, Shapes, Sparkles, Users, X } from '@/components/fin/icons'
import { CREST_EMBLEMS, CREST_PALETTES, CREST_PATTERNS, CREST_PRESETS, CREST_SHAPES, Crest, CrestBackdrop, CrestLockup, LEAGUE_STYLES, crestTheme, type CrestConfig, resolveCrest } from '@/components/fin/crest'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { AVATAR_COUNT, ToonFace } from '@/components/fin/player-toon'
import { usePlayerSheet } from '@/components/fin/player-sheet'
import { useFinance, type FinMember, type FinRecurring } from '@/components/fin/finance-provider'
import { Avatar, Chip, Field, useOrigin, Medal, categoryIcon, FilterChips, LoadingPage, Modal, NativeSelect, PageTitle, Panel, parseAmount } from '@/components/fin/ui'
import { EXPENSE_CATEGORY_LABELS, MEMBER_TYPE_LABELS, type Month, type PriceKind, addMonths, monthName, money, pricePeriods, toMonth } from '@/lib/finance/core'
import * as A from '@/lib/finance/actions'
import { removeStoredPhoto, uploadMemberPhoto } from '@/lib/photo'

export default function GrupoPage() {
  const { data, error } = useFinance()
  if (error) return <p className="txt-debito">Erro ao carregar: {error}</p>
  if (!data) return <LoadingPage />
  return (
    <div className="grid grid-cols-1 gap-4">
      <PageTitle icon={Users} title="Grupo" subtitle={data.group.name.trim()} />
      <Brasao />
      <Valores />
      <Jogadores />
      <div className="grid gap-4 md:grid-cols-2">
        <Fixas />
        <Categorias />
      </div>
      <Dados />
    </div>
  )
}

function useRun() {
  const { reload } = useFinance()
  const [busy, setBusy] = useState(false)
  async function run(fn: () => Promise<unknown>, ok: string, after?: () => void) {
    setBusy(true)
    try {
      await fn()
      await reload()
      toast.success(ok)
      after?.()
    } catch (e) {
      toast.error('Não consegui salvar', { description: (e as Error).message })
    } finally {
      setBusy(false)
    }
  }
  return { busy, run }
}

// ── Brasão ──
function Brasao() {
  const { data, supabase } = useFinance()
  const d = data!
  const [open, setOpen] = useState(false)
  const active = d.members.filter(m => m.status === 'active')
  const count = (t: string) => active.filter(m => m.member_type === t).length
  return (
    <section className="relative flex flex-wrap items-center gap-4 overflow-hidden rounded-[1.25rem] bg-brand-navy p-4 text-white shadow-lg sm:p-5">
      <CrestBackdrop name={d.group.name} crest={d.group.crest} />
      <div className="relative min-w-0 flex-1 basis-60">
        <h2 className="sr-only">{d.group.name.trim()}</h2>
        <CrestLockup name={d.group.name} crest={d.group.crest} size={76} />
        <p className="mt-0.5 text-sm text-white/75">{count('mensalista')} {count('mensalista') === 1 ? 'mensalista' : 'mensalistas'} · {count('avulso')} {count('avulso') === 1 ? 'avulso' : 'avulsos'}</p>
        <Button size="sm" className="mt-3 bg-white/15 text-white hover:bg-white/25" onClick={() => setOpen(true)}><PaintBrush className="size-4" /> Editar brasão</Button>
      </div>
      <Modal open={open} onOpenChange={setOpen} title="Brasão do grupo" description="Aparece no topo do app, na prestação e no link público.">
        {open && <CrestForm initial={resolveCrest(d.group.name, d.group.crest)} name={d.group.name} onClose={() => setOpen(false)} save={c => A.saveCrest(supabase, d, c)} />}
      </Modal>
    </section>
  )
}

type CrestTab = 'estilo' | 'cores' | 'detalhes'

/** Criador de marca: prévia grande no topo e três abas curtas; cada opção já aparece desenhada com a marca do grupo. */
function CrestForm({ initial, name, onClose, save }: { initial: CrestConfig; name: string; onClose: () => void; save: (c: CrestConfig) => Promise<unknown> }) {
  const [c, setC] = useState(initial)
  const [tab, setTab] = useState<CrestTab>('estilo')
  const { busy, run } = useRun()
  const set = (p: Partial<CrestConfig>) => setC(prev => ({ ...prev, ...p }))
  const tile = (on: boolean) => `grid justify-items-center content-start gap-1.5 rounded-2xl border p-2.5 text-[0.75rem] font-semibold leading-tight transition-colors ${on ? 'border-brand-green bg-brand-green/10 txt-gramado ring-1 ring-brand-green' : 'border-border hover:bg-muted'}`
  const label = 'text-sm font-semibold text-muted-foreground'
  const year = c.year && !/^\d{4}$/.test(c.year) ? 'Use 4 números, como 2019.' : undefined
  const escudo = c.style === 'escudo'
  const styleName = escudo ? 'Escudo' : LEAGUE_STYLES.find(s => s.value === c.style)?.label
  const surprise = () => {
    const p = CREST_PRESETS[Math.floor(Math.random() * CREST_PRESETS.length)]
    const keys = Object.keys(CREST_PALETTES)
    set({ ...p.crest, palette: Math.random() < 0.5 ? (p.crest.palette ?? keys[0]) : keys[Math.floor(Math.random() * keys.length)] })
  }

  return (
    <div className="-mx-5 -mb-5 grid">
      {/* Prévia: como o grupo aparece no app (assinatura sobre o fundo nas cores escolhidas) */}
      <div className="sticky top-0 z-10 grid gap-3 bg-popover/95 px-5 pb-3 pt-1 backdrop-blur">
        <div className="relative overflow-hidden rounded-[1.25rem] bg-brand-navy p-4 text-white">
          <CrestBackdrop name={name} crest={c} />
          <div className="relative flex items-center justify-between gap-3">
            <CrestLockup name={name} crest={c} size={64} className="min-w-0" />
            <button type="button" onClick={surprise} aria-label="Surpreenda-me: sortear estilo e cores" title="Surpreenda-me" className="grid size-11 shrink-0 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25 active:scale-95"><Sparkles className="size-5" /></button>
          </div>
          <p className="relative mt-3 text-[0.75rem] font-semibold uppercase tracking-wider text-white/70">{styleName} · {CREST_PALETTES[c.palette].name} · toque em ✦ para sortear</p>
        </div>
        <div role="tablist" aria-label="Partes do brasão" className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1 text-sm font-semibold">
          {([['estilo', 'Estilo'], ['cores', 'Cores'], ['detalhes', 'Detalhes']] as const).map(([v, l]) => (
            <button key={v} type="button" role="tab" aria-selected={tab === v} onClick={e => { setTab(v); e.currentTarget.closest('[data-slot="dialog-content"]')?.scrollTo({ top: 0 }) }} className={`h-10 rounded-lg ${tab === v ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground'}`}>{l}</button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 px-5 pb-4 pt-1">
        {tab === 'estilo' && (
          <>
            <div className="grid grid-cols-3 gap-2">
              {[{ value: 'escudo' as const, label: 'Escudo' }, ...LEAGUE_STYLES].map(o => (
                <button key={o.value} type="button" aria-pressed={c.style === o.value} className={tile(c.style === o.value)} onClick={() => set({ style: o.value })}>
                  <Crest name={name} crest={{ ...c, style: o.value }} size={60} />{o.label}
                </button>
              ))}
            </div>
          </>
        )}

        {tab === 'cores' && (
          <div className="grid grid-cols-3 gap-2">
            {Object.entries(CREST_PALETTES).map(([k, p]) => (
              <button key={k} type="button" aria-pressed={c.palette === k} className={tile(c.palette === k)} onClick={() => set({ palette: k })}>
                <Crest name={name} crest={{ ...c, palette: k }} size={52} />
                <span className="flex items-center gap-1"><i className="size-2.5 rounded-full" style={{ background: p.a }} /><i className="size-2.5 rounded-full" style={{ background: p.b }} /></span>
                {p.name}
              </button>
            ))}
          </div>
        )}

        {tab === 'detalhes' && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Sigla"><Input value={c.mono} maxLength={3} onChange={e => set({ mono: e.target.value.toUpperCase() })} /></Field>
              {escudo
                ? <Field label="Ano de fundação" hint={year ?? 'Opcional'}><Input inputMode="numeric" value={c.year} maxLength={4} placeholder="2019" onChange={e => set({ year: e.target.value.replace(/\D/g, '') })} /></Field>
                : <div />}
            </div>
            {(escudo || c.style === 'diagonal') && (
              <div className="grid gap-2">
                <span className={label}>Estrelas (títulos)</span>
                <div className="grid grid-cols-4 gap-2">
                  {[0, 1, 2, 3].map(n => (
                    <button key={n} type="button" aria-pressed={c.stars === n} className={`${tile(c.stars === n)} h-11 place-content-center text-sm`} onClick={() => set({ stars: n })}>{n === 0 ? 'Nenhuma' : '★'.repeat(n)}</button>
                  ))}
                </div>
              </div>
            )}
            {escudo ? (
              <>
                <Strip title="Formato" items={CREST_SHAPES} on={v => c.shape === v} pick={v => set({ shape: v })} draw={v => ({ ...c, shape: v })} name={name} tile={tile} />
                <Strip title="Desenho" items={CREST_PATTERNS} on={v => c.pattern === v} pick={v => set({ pattern: v })} draw={v => ({ ...c, pattern: v, emblem: 'nenhum', stars: 0, year: '' })} name={name} tile={tile} />
                <Strip title="Símbolo" items={CREST_EMBLEMS} on={v => c.emblem === v} pick={v => set({ emblem: v })} draw={v => ({ ...c, emblem: v, year: '' })} name={name} tile={tile} />
              </>
            ) : (
              <p className="rounded-xl bg-muted p-3 text-sm text-muted-foreground">No estilo {styleName}, a marca já vem pronta: aqui você muda só a sigla{c.style === 'diagonal' ? ' e as estrelas' : ''}. Formato, desenho e símbolo ficam no estilo Escudo.</p>
            )}
          </>
        )}
      </div>

      <div className="sticky bottom-0 grid grid-cols-2 gap-2 border-t bg-popover/95 px-5 py-3 backdrop-blur">
        <Button variant="outline" className="h-11" onClick={onClose}>Cancelar</Button>
        <Button disabled={busy || !c.mono.trim() || !!year} className="btn-modern-green h-11 text-brand-navy" onClick={() => run(() => save({ ...c, mono: c.mono.trim() }), 'Brasão salvo', onClose)}>Salvar brasão</Button>
      </div>
    </div>
  )
}

/** Faixa horizontal de opções desenhadas (formato, desenho, símbolo do Escudo). */
function Strip<T extends string>({ title, items, on, pick, draw, name, tile }: { title: string; items: { value: T; label: string }[]; on: (v: T) => boolean; pick: (v: T) => void; draw: (v: T) => Partial<CrestConfig>; name: string; tile: (on: boolean) => string }) {
  return (
    <div className="grid gap-2">
      <span className="text-sm font-semibold text-muted-foreground">{title}</span>
      <div className="-mx-5 flex snap-x gap-2 overflow-x-auto px-5 pb-1">
        {items.map(o => (
          <button key={o.value} type="button" aria-pressed={on(o.value)} className={`${tile(on(o.value))} w-[5.25rem] shrink-0 snap-start`} onClick={() => pick(o.value)}>
            <Crest name={name} crest={draw(o.value)} size={44} />{o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

// ── Histórico de valores ──
function Valores() {
  const { data, supabase, thisMonth } = useFinance()
  const d = data!
  const [open, setOpen] = useState<PriceKind | null>(null)
  const { busy, run } = useRun()

  return (
    <Panel icon={BadgeDollarSign} tone="gramado" title="Valores" action={<Button variant="outline" size="sm" onClick={() => setOpen('mensalidade')}>Alterar valor</Button>}>
      <div className="grid gap-5 sm:grid-cols-2">
        {(['mensalidade', 'avulso'] as const).map(kind => {
          const periods = pricePeriods(d.prices, kind, thisMonth)
          return (
            <div key={kind}>
              <h3 className="mb-2 text-base font-semibold">{kind === 'mensalidade' ? 'Mensalidade' : 'Avulso (por jogo)'}</h3>
              {periods.length === 0 ? (
                <p className="text-base text-muted-foreground">Sem valor definido.</p>
              ) : (
                <ol className="grid gap-2">
                  {periods.map(p => (
                    <li key={p.valid_from} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 rounded-xl bg-muted/50 px-3 py-2.5">
                      <span className="text-sm">
                        {p.valid_from <= '2000-12' ? 'Desde o início' : `A partir de ${monthName(p.valid_from)}`}
                        {p.until && <span className="text-muted-foreground"> até {monthName(p.until)}</span>}
                      </span>
                      <span className="text-right text-base font-bold tabular-nums">{money(p.amount)}</span>
                      {(p.status === 'vigente' || p.status === 'agendado') && (
                        <span className="col-span-2 flex items-center gap-3">
                          {p.status === 'vigente' ? <Chip kind="pago">Vigente</Chip> : <Chip kind="agendado">Agendado</Chip>}
                          {p.status === 'agendado' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => {
                                const row = d.prices.find(x => x.kind === kind && x.valid_from === p.valid_from)
                                if (row && window.confirm('Cancelar este valor agendado?')) run(() => A.deletePrice(supabase, row.id), 'Valor agendado cancelado')
                              }}
                              className="min-h-9 text-sm font-semibold text-muted-foreground hover:txt-debito"
                            >
                              Cancelar
                            </button>
                          )}
                        </span>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </div>
          )
        })}
      </div>
      {open && <PriceForm initialKind={open} onClose={() => setOpen(null)} />}
    </Panel>
  )
}

function PriceForm({ initialKind, onClose }: { initialKind: PriceKind; onClose: () => void }) {
  const { data, supabase, thisMonth } = useFinance()
  const [kind, setKind] = useState<PriceKind>(initialKind)
  const [amount, setAmount] = useState('')
  const [from, setFrom] = useState<Month>(addMonths(thisMonth, 1))
  const { busy, run } = useRun()

  return (
    <Modal open onOpenChange={o => !o && onClose()} title="Alterar valor" description="O novo valor vale do mês escolhido em diante. Os meses anteriores continuam com o valor antigo.">
      <form
        className="grid gap-4"
        onSubmit={e => {
          e.preventDefault()
          const v = parseAmount(amount)
          if (v === null) return toast.error('Valor inválido')
          run(() => A.setPrice(supabase, data!, { kind, amount: v, from }), `Novo valor a partir de ${monthName(from)}`, onClose)
        }}
      >
        <Field label="Valor de">
          <NativeSelect value={kind} onChange={e => setKind(e.target.value as PriceKind)}>
            <option value="mensalidade">Mensalidade</option>
            <option value="avulso">Avulso (por jogo)</option>
          </NativeSelect>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Novo valor (R$)"><Input inputMode="decimal" value={amount} onChange={e => setAmount(e.target.value)} required /></Field>
          <Field label="A partir de"><Input type="month" value={from} onChange={e => setFrom(e.target.value)} required /></Field>
        </div>
        {kind === 'mensalidade' && <p className="text-sm text-muted-foreground">Mensalidades em aberto a partir desse mês passam a ter o valor novo. As pagas não mudam.</p>}
        <Button type="submit" disabled={busy} className="btn-modern-green h-12 text-base text-brand-navy">Salvar valor</Button>
      </form>
    </Modal>
  )
}

// ── Jogadores ──
type TypeFilter = 'ativos' | 'mensalista' | 'avulso' | 'isento' | 'inativos'

function Jogadores() {
  const { data } = useFinance()
  const d = data!
  const [filter, setFilter] = useState<TypeFilter>('ativos')
  const [edit, setEdit] = useState<FinMember | 'novo' | null>(null)
  const active = d.members.filter(m => m.status === 'active')
  const list =
    filter === 'ativos' ? active : filter === 'inativos' ? d.members.filter(m => m.status !== 'active') : active.filter(m => m.member_type === filter)

  return (
    <Panel icon={Users} title={`Jogadores (${active.length})`} action={<Button size="sm" onClick={() => setEdit('novo')} className="bg-brand-navy text-white hover:bg-brand-navy-light"><Plus className="size-4" /> Adicionar</Button>}>
      <FilterChips
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'ativos', label: 'Ativos', count: active.length },
          { value: 'mensalista', label: 'Mensalistas', count: active.filter(m => m.member_type === 'mensalista').length },
          { value: 'avulso', label: 'Avulsos', count: active.filter(m => m.member_type === 'avulso').length },
          { value: 'isento', label: 'Isentos', count: active.filter(m => m.member_type === 'isento').length },
          { value: 'inativos', label: 'Inativos', count: d.members.length - active.length },
        ]}
      />
      <ul className="mt-3 divide-y">
        {list.map(m => (
          <li key={m.id}>
            <button type="button" onClick={() => setEdit(m)} className="flex w-full items-center gap-3 py-2.5 text-left hover:bg-muted/50">
              <Avatar name={m.name} photo={m.photo_url} status={m.member_type === 'mensalista' ? undefined : 'isento'} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-base font-medium">{m.name}</span>
                <span className="text-sm text-muted-foreground">
                  {m.member_type === 'mensalista' ? `Desde ${monthName(toMonth(new Date(m.joined_at)))}` : m.member_type === 'isento' ? 'Não paga mensalidade' : 'Paga por jogo'}
                  {(m.role === 'admin' || m.role === 'treasurer') && ' · administra o grupo'}
                </span>
              </span>
              <Chip kind={m.member_type === 'mensalista' ? 'pago' : m.member_type === 'isento' ? 'isento' : 'disp'}>{MEMBER_TYPE_LABELS[m.member_type] || m.member_type}</Chip>
            </button>
          </li>
        ))}
        {list.length === 0 && <li className="py-4 text-base text-muted-foreground">Ninguém aqui.</li>}
      </ul>
      {edit && <MemberForm member={edit === 'novo' ? null : edit} onClose={() => setEdit(null)} />}
    </Panel>
  )
}

function MemberForm({ member, onClose }: { member: FinMember | null; onClose: () => void }) {
  const { data, supabase, thisMonth } = useFinance()
  const d = data!
  const [name, setName] = useState(member?.name || '')
  const [phone, setPhone] = useState(member?.phone || '')
  const [type, setType] = useState<FinMember['member_type']>(member?.member_type || 'mensalista')
  const [start, setStart] = useState<Month>(member ? toMonth(new Date(member.joined_at)) : addMonths(thisMonth, 1))
  const [active, setActive] = useState(member ? member.status === 'active' : true)
  // foto: arquivo novo escolhido, ou "remover"; a prévia é local até salvar
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoRemoved, setPhotoRemoved] = useState(false)
  const [preview, setPreview] = useState<string | null>(member?.photo_url || null)
  const fileRef = useRef<HTMLInputElement>(null)
  // avatar 3D usado quando não há foto: null = automático (pelo nome)
  const [avatar, setAvatar] = useState<number | null>(member?.avatar ?? null)
  const kit = crestTheme(d.group.name, d.group.crest)
  const avatarOptions = Array.from({ length: AVATAR_COUNT }, (_, i) => i + 1)
  if (member?.avatar && member.avatar > AVATAR_COUNT) avatarOptions.unshift(member.avatar)
  const openPlayer = usePlayerSheet()
  const { busy, run } = useRun()

  useEffect(() => () => { if (preview?.startsWith('blob:')) URL.revokeObjectURL(preview) }, [preview])

  function pickPhoto(f: File | undefined) {
    if (!f) return
    if (!f.type.startsWith('image/')) return toast.error('Escolha uma imagem (JPG, PNG ou WebP).')
    if (f.size > 15 * 1024 * 1024) return toast.error('Foto muito grande (máximo 15 MB).')
    setPhotoFile(f); setPhotoRemoved(false); setPreview(URL.createObjectURL(f))
  }

  /** Envia a foto nova (se houver) e diz o que gravar em photo_url. undefined = não mexer. */
  async function photoPatch(): Promise<string | null | undefined> {
    if (photoFile) return await uploadMemberPhoto(supabase, photoFile)
    if (photoRemoved) return null
    return undefined
  }

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (name.trim().split(/\s+/).length < 2) return toast.error('Informe nome e sobrenome')
    if (!member) {
      run(async () => {
        const photoUrl = await photoPatch()
        return A.addMember(supabase, d, { name, memberType: type, start, phone: phone.trim() || null, photoUrl: photoUrl ?? null, avatar })
      }, `${name.trim()} entrou no grupo`, onClose)
      return
    }
    run(
      async () => {
        const photo = await photoPatch()
        const undo = await A.updateMember(supabase, d, member.id, {
          name: name.trim(),
          phone: phone.trim() || null,
          ...(photo !== undefined ? { photo_url: photo } : {}),
          ...(avatar !== (member.avatar ?? null) ? { avatar } : {}),
          member_type: type,
          status: active ? 'active' : 'inactive',
          joined_at: new Date(start + '-01T12:00:00').toISOString(),
          ...(type === 'isento' && !member.position ? { position: 'goleiro' } : {}),
        })
        if (photo !== undefined && member.photo_url && member.photo_url !== photo) await removeStoredPhoto(supabase, member.photo_url).catch(() => {})
        return undo
      },
      'Jogador atualizado',
      onClose,
    )
  }

  return (
    <Modal open onOpenChange={o => !o && onClose()} title={member ? 'Editar jogador' : 'Novo jogador'}>
      <form onSubmit={submit} className="grid gap-4">
        <div className="flex items-center gap-4">
          <button type="button" onClick={() => fileRef.current?.click()} aria-label={preview ? 'Trocar foto' : 'Adicionar foto'}
            className="relative grid size-20 shrink-0 place-items-center overflow-hidden rounded-full border-2 border-dashed border-white/20 bg-white/[0.04] transition-colors hover:border-[#00C853]/60">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {preview ? <img src={preview} alt="" className="size-full object-cover" /> : <Camera className="size-7 text-muted-foreground" />}
          </button>
          <div className="grid gap-1.5">
            <p className="text-[0.9375rem] font-semibold">Foto do jogador</p>
            <p className="text-[0.75rem] text-muted-foreground">Aparece no card e nas listas. Opcional.</p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()}><Camera className="size-4" />{preview ? 'Trocar' : 'Adicionar foto'}</Button>
              {preview && <Button type="button" variant="ghost" size="sm" onClick={() => { setPhotoFile(null); setPhotoRemoved(true); setPreview(null) }}><Trash2 className="size-4" />Remover</Button>}
            </div>
          </div>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={e => { pickPhoto(e.target.files?.[0]); e.target.value = '' }} />
        </div>
        <div className="grid gap-2">
          <div>
            <p className="text-[0.9375rem] font-semibold">Avatar</p>
            <p className="text-[0.75rem] text-muted-foreground">{preview ? 'Com foto, a foto aparece no lugar do avatar.' : 'Aparece no card enquanto o jogador não tiver foto.'}</p>
          </div>
          <div role="radiogroup" aria-label="Avatar do jogador" className="grid grid-cols-6 justify-items-center gap-1.5 sm:grid-cols-9">
            <button type="button" role="radio" aria-checked={avatar === null} onClick={() => setAvatar(null)}
              className={`grid size-[3.25rem] shrink-0 place-items-center rounded-full border-2 text-[0.75rem] font-bold uppercase leading-tight transition-colors ${avatar === null ? 'border-[#00C853] bg-[#00C853]/15 text-[#00E676]' : 'border-white/15 text-muted-foreground hover:border-white/40'}`}>
              Auto
            </button>
            {avatarOptions.map(n => (
              <button key={n} type="button" role="radio" aria-checked={avatar === n} aria-label={`Avatar ${n}`} onClick={() => setAvatar(n)}
                className={`shrink-0 rounded-full border-2 p-0.5 transition-colors ${avatar === n ? 'border-[#00C853]' : 'border-transparent hover:border-white/30'}`}>
                <ToonFace name={name || 'Jogador'} avatar={n} shirt={kit.from} trim={kit.accent} size={48} />
              </button>
            ))}
          </div>
          {avatar === null && <p className="flex items-center gap-2 text-[0.75rem] text-muted-foreground"><ToonFace name={name || 'Jogador'} shirt={kit.from} trim={kit.accent} size={24} />Automático: escolhido pelo nome.</p>}
        </div>
        <Field label="Nome e sobrenome"><Input value={name} onChange={e => setName(e.target.value)} required maxLength={60} /></Field>
        <Field label="Telefone (WhatsApp)" hint="Opcional. Só com DDD, ex.: 41999998888"><Input inputMode="tel" value={phone} onChange={e => setPhone(e.target.value)} maxLength={20} /></Field>
        <Field label="Tipo">
          <NativeSelect value={type} onChange={e => setType(e.target.value as FinMember['member_type'])}>
            <option value="mensalista">Mensalista (paga todo mês)</option>
            <option value="avulso">Avulso (paga por jogo)</option>
            <option value="isento">Isento (ex.: goleiro)</option>
          </NativeSelect>
        </Field>
        {type === 'mensalista' && (
          <Field label="Primeira mensalidade" hint="Quem entra no meio do mês costuma começar no mês seguinte.">
            <Input type="month" value={start} onChange={e => setStart(e.target.value)} required />
          </Field>
        )}
        {member && (
          <Button type="button" variant="outline" className="h-11" onClick={() => { onClose(); openPlayer(member.id) }}><IdCard className="size-4" />Ver ficha do jogador</Button>
        )}
        {member && (
          <label className="flex min-h-11 items-center gap-3 text-base">
            <input type="checkbox" checked={active} onChange={e => setActive(e.target.checked)} className="size-5 accent-[#00C853]" />
            Ativo no grupo
          </label>
        )}
        <Button type="submit" disabled={busy} className="btn-modern-green h-12 text-base text-brand-navy">{member ? 'Salvar' : 'Adicionar jogador'}</Button>
      </form>
    </Modal>
  )
}

// ── Despesas fixas ──
function Fixas() {
  const { data, supabase } = useFinance()
  const d = data!
  const [adding, setAdding] = useState(false)
  const { busy, run } = useRun()
  const catName = new Map(d.categories.map(c => [c.id, c.name]))
  const label = (r: FinRecurring) => (r.custom_category_id ? catName.get(r.custom_category_id) : EXPENSE_CATEGORY_LABELS[r.category]) || 'Outros'

  return (
    <Panel icon={Repeat} tone="alerta" title="Despesas fixas" action={<Button variant="outline" size="sm" onClick={() => setAdding(true)}><Plus className="size-4" /> Nova</Button>}>
      <p className="mb-2 text-sm text-muted-foreground">Lançadas todo mês com um toque na tela Caixa.</p>
      <ul className="divide-y">
        {d.recurring.map(r => (
          <li key={r.id} className="flex items-center gap-3 py-2.5">
            <Medal icon={categoryIcon(label(r))} tone={r.active ? 'debito' : 'neutro'} />
            <span className="min-w-0 flex-1">
              <span className={`block truncate text-base ${r.active ? '' : 'text-muted-foreground line-through'}`}>{r.description}</span>
              <span className="text-sm text-muted-foreground">{label(r)} · todo dia {r.day_of_month}</span>
            </span>
            <span className="flex shrink-0 flex-col items-end">
            <span className="whitespace-nowrap text-base font-semibold tabular-nums">{money(r.amount)}</span>
            <button
              type="button"
              disabled={busy}
              onClick={() => run(async () => { const { error } = await supabase.from('recurring_expenses').update({ active: !r.active }).eq('id', r.id); if (error) throw error }, r.active ? 'Despesa fixa pausada' : 'Despesa fixa reativada')}
              className="min-h-9 text-sm font-semibold text-muted-foreground hover:text-foreground"
            >
              {r.active ? 'Pausar' : 'Reativar'}
            </button>
            </span>
          </li>
        ))}
        {d.recurring.length === 0 && <li className="py-3 text-base text-muted-foreground">Nenhuma ainda. Ex.: aluguel do campo, goleiro.</li>}
      </ul>
      {adding && <FixaForm onClose={() => setAdding(false)} />}
    </Panel>
  )
}

function FixaForm({ onClose }: { onClose: () => void }) {
  const { data, supabase } = useFinance()
  const d = data!
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [day, setDay] = useState('5')
  const [cat, setCat] = useState('court_rental')
  const { busy, run } = useRun()

  return (
    <Modal open onOpenChange={o => !o && onClose()} title="Nova despesa fixa">
      <form
        className="grid gap-4"
        onSubmit={e => {
          e.preventDefault()
          const v = parseAmount(amount)
          if (!v) return toast.error('Valor inválido')
          const custom = cat.startsWith('c:') ? cat.slice(2) : null
          run(async () => {
            const { error } = await supabase.from('recurring_expenses').insert({
              group_id: d.group.id, description: description.trim(), amount: v, day_of_month: Math.min(Math.max(Number(day) || 1, 1), 28),
              category: custom ? 'other' : cat, custom_category_id: custom, active: true,
            })
            if (error) throw error
          }, 'Despesa fixa criada', onClose)
        }}
      >
        <Field label="Descrição"><Input value={description} onChange={e => setDescription(e.target.value)} required placeholder="Ex.: Aluguel do campo" maxLength={80} /></Field>
        <Field label="Categoria">
          <NativeSelect value={cat} onChange={e => setCat(e.target.value)}>
            {Object.entries(EXPENSE_CATEGORY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            {d.categories.map(c => <option key={c.id} value={`c:${c.id}`}>{c.name}</option>)}
          </NativeSelect>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Valor (R$)"><Input inputMode="decimal" value={amount} onChange={e => setAmount(e.target.value)} required /></Field>
          <Field label="Dia do mês"><Input type="number" min={1} max={28} value={day} onChange={e => setDay(e.target.value)} required /></Field>
        </div>
        <Button type="submit" disabled={busy} className="h-12 bg-brand-navy text-base text-white hover:bg-brand-navy-light">Criar</Button>
      </form>
    </Modal>
  )
}

// ── Categorias próprias ──
function Categorias() {
  const { data, supabase } = useFinance()
  const d = data!
  const [name, setName] = useState('')
  const { busy, run } = useRun()

  return (
    <Panel icon={Shapes} tone="previsto" title="Categorias de despesa">
      <div className="mb-3 flex flex-wrap gap-2">
        {Object.values(EXPENSE_CATEGORY_LABELS).map(l => <span key={l} className="chip chip-isento">{l}</span>)}
        {d.categories.map(c => (
          <span key={c.id} className="chip chip-disp !pr-0.5">
            {c.name}
            <button
              type="button"
              aria-label={`Apagar categoria ${c.name}`}
              disabled={busy}
              onClick={() => window.confirm(`Apagar a categoria “${c.name}”? Despesas já lançadas passam para Outros.`) && run(async () => { const { error } = await supabase.from('custom_expense_categories').delete().eq('id', c.id); if (error) throw error }, 'Categoria apagada')}
              className="relative ml-0.5 grid size-6 place-items-center rounded-full opacity-70 before:absolute before:-inset-2.5 before:content-[''] hover:bg-black/10 hover:opacity-100"
            >
              <X className="size-3.5" />
            </button>
          </span>
        ))}
      </div>
      <form
        className="flex gap-2"
        onSubmit={e => {
          e.preventDefault()
          if (!name.trim()) return
          run(async () => { const { error } = await supabase.from('custom_expense_categories').insert({ group_id: d.group.id, name: name.trim() }); if (error) throw error }, 'Categoria criada', () => setName(''))
        }}
      >
        <Input value={name} onChange={e => setName(e.target.value)} placeholder="Nova categoria, ex.: Arbitragem" maxLength={30} aria-label="Nova categoria" />
        <Button type="submit" variant="outline" disabled={busy || !name.trim()}>Criar</Button>
      </form>
    </Panel>
  )
}

// ── Dados do grupo e link público ──
function Dados() {
  const { data, supabase } = useFinance()
  const d = data!
  const g = d.group
  const [name, setName] = useState(g.name.trim())
  const [dueDay, setDueDay] = useState(String(g.due_day))
  const [initial, setInitial] = useState(String(g.initial_balance).replace('.', ','))
  const [gkPays, setGkPays] = useState(g.goalkeeper_pays_fee)
  const [pix, setPix] = useState(g.pix_key || '')
  const [pixName, setPixName] = useState(g.pix_beneficiary_name || '')
  const { busy, run } = useRun()
  const origin = useOrigin()
  const link = origin && g.public_slug ? `${origin}/p/${g.public_slug}` : ''
  const admins = d.members.filter(m => m.role === 'admin' || m.role === 'treasurer')

  return (
    <Panel icon={Settings2} tone="neutro" title="Dados do grupo">
      <div className="grid gap-5 md:grid-cols-2">
        <form
          className="grid gap-4"
          onSubmit={e => {
            e.preventDefault()
            const ib = parseAmount(initial)
            if (ib === null) return toast.error('Saldo inicial inválido')
            run(async () => {
              const { error } = await supabase.from('groups').update({
                name: name.trim(), due_day: Math.min(Math.max(Number(dueDay) || 10, 1), 28), initial_balance: ib,
                goalkeeper_pays_fee: gkPays, pix_key: pix.trim() || null, pix_beneficiary_name: pixName.trim() || null,
              }).eq('id', g.id)
              if (error) throw error
            }, 'Dados salvos')
          }}
        >
          <Field label="Nome do grupo"><Input value={name} onChange={e => setName(e.target.value)} required maxLength={60} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Vencimento (dia)"><Input type="number" min={1} max={28} value={dueDay} onChange={e => setDueDay(e.target.value)} /></Field>
            <Field label="Saldo inicial (R$)" hint="Caixa antes do 1º lançamento."><Input inputMode="decimal" value={initial} onChange={e => setInitial(e.target.value)} /></Field>
          </div>
          <Field label="Chave PIX do grupo"><Input value={pix} onChange={e => setPix(e.target.value)} maxLength={80} /></Field>
          <Field label="Nome de quem recebe o PIX"><Input value={pixName} onChange={e => setPixName(e.target.value)} maxLength={60} /></Field>
          <label className="flex min-h-11 items-center gap-3 text-base">
            <input type="checkbox" checked={gkPays} onChange={e => setGkPays(e.target.checked)} className="size-5 accent-[#00C853]" />
            Goleiro mensalista paga mensalidade
          </label>
          <Button type="submit" disabled={busy} className="h-12 bg-brand-navy text-base text-white hover:bg-brand-navy-light">Salvar dados</Button>
        </form>

        <div className="grid content-start gap-5">
          <div>
            <h3 className="text-base font-semibold">Link da prestação de contas</h3>
            <p className="mt-1 text-sm text-muted-foreground">Para mandar no grupo do WhatsApp. Mostra só valores e totais, sem nomes de quem deve.</p>
            {link ? (
              <div className="mt-2 flex gap-2">
                <Input readOnly value={link} aria-label="Link público" onFocus={e => e.target.select()} />
                <Button variant="outline" onClick={() => navigator.clipboard.writeText(link).then(() => toast.success('Link copiado'))} aria-label="Copiar link">
                  <Copy className="size-5" />
                </Button>
              </div>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">Este grupo não tem link público.</p>
            )}
          </div>
          <div>
            <h3 className="text-base font-semibold">Quem administra</h3>
            <ul className="mt-1 text-base">
              {admins.map(a => <li key={a.id} className="py-1">{a.name}</li>)}
              {admins.length === 0 && <li className="text-muted-foreground">Só o criador do grupo.</li>}
            </ul>
          </div>
        </div>
      </div>
    </Panel>
  )
}
