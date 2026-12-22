'use client'

// Placar do mês (Adimplentes × Inadimplentes) e ranking dos pagadores, no visual "Noite de jogo".
// Usado no app (administradores) e na página pública do grupo, que mostra os nomes por decisão do grupo.
import { DebtorButton, PlayerName } from './player-sheet'
import { ToonFace } from './player-toon'
import { crestTheme, type CrestConfig } from './crest'
import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Shield, Trophy, Zap } from '@/components/fin/icons'
import {
  type Month, type RankingRow, type ScoreFee, type ScoreMember, SCORE_LATE_DAYS,
  addMonths, buildMatch, buildRanking, monthName, money, paidDate,
} from '@/lib/finance/core'
import { cn } from '@/lib/utils'

export type PlacarFee = ScoreFee & { amount: number }

/** Selos só positivos: o ranking é resenha, não vitrine de devedor. */
export function rankingBadges(rows: RankingRow[], fees: PlacarFee[], today: string): Map<string, string[]> {
  const out = new Map<string, string[]>()
  const add = (id: string, b: string) => out.set(id, [...(out.get(id) || []), b])
  const month = today.slice(0, 7)
  const first = fees
    .filter(f => f.reference_month === month && f.status === 'paid' && f.paid_at)
    .map(f => ({ id: f.member_id, d: paidDate(f.paid_at!) }))
    .sort((a, b) => a.d.localeCompare(b.d))[0]
  if (first) add(first.id, 'Pagou primeiro')
  for (const r of rows) {
    const games = r.onTime + r.late + r.veryLate
    if (games >= 3 && r.onTime === games && r.open === 0) add(r.member_id, '100% em dia')
    else if (r.streak >= 3 && r.late + r.veryLate > 0 && r.open === 0) add(r.member_id, 'Virou o jogo')
    if (r.streak >= 6) add(r.member_id, `${r.streak} seguidos`)
  }
  return out
}

function Badges({ list, center }: { list?: string[]; center?: boolean }) {
  if (!list?.length) return null
  return (
    <span className={cn('mt-0.5 flex flex-wrap gap-1', center && 'justify-center')}>
      {list.map(b => <span key={b} className="rounded-full bg-[#FFC400]/15 px-1.5 py-px text-[0.75rem] font-bold leading-tight text-[#FFD34D]">{b}</span>)}
    </span>
  )
}

const PHASE = { '1t': '1º tempo', '2t': '2º tempo', fim: 'Encerrado' } as const
const fmtDay = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`

export function MatchBoard({ fees, members, month, onMonth, today, maxMonth, actions }: {
  fees: PlacarFee[]; members: ScoreMember[]; month: Month; onMonth: (m: Month) => void; today: string; maxMonth: Month; actions?: React.ReactNode
}) {
  const r = useMemo(() => buildMatch(fees, members, month, today), [fees, members, month, today])
  const [all, setAll] = useState(false)
  const total = r.paid + r.open + r.waived + r.notDue
  const plays = all ? r.plays : r.plays.slice(0, 6)
  return (
    <section className="placar relative overflow-hidden rounded-3xl bg-[#0D0F26] p-4 text-[#EDEEF7] shadow-lg sm:p-6" aria-label={`Placar de ${monthName(month)}`}>
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-[radial-gradient(60%_70%_at_20%_30%,rgba(0,200,83,0.22),transparent),radial-gradient(60%_70%_at_80%_30%,rgba(255,0,57,0.16),transparent)]" />
      <div className="relative flex items-center justify-between gap-2">
        <button type="button" aria-label="Mês anterior" onClick={() => onMonth(addMonths(month, -1))} className="grid size-10 place-items-center rounded-xl bg-[#161A3D] hover:bg-[#262B5C]"><ChevronLeft className="size-4" /></button>
        <p className="text-center text-[0.75rem] font-bold uppercase tracking-[0.14em] text-[#A3A8CC]">
          {monthName(month, { capital: true, year: month.slice(0, 4) !== today.slice(0, 4) })} · <span className={r.phase === 'fim' ? 'text-[#A3A8CC]' : 'text-[#FFB020]'}>{PHASE[r.phase]}</span>
        </p>
        <button type="button" aria-label="Próximo mês" disabled={addMonths(month, 1) > maxMonth} onClick={() => onMonth(addMonths(month, 1))} className="grid size-10 place-items-center rounded-xl bg-[#161A3D] hover:bg-[#262B5C] disabled:opacity-30"><ChevronRight className="size-4" /></button>
      </div>

      <div className="relative mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-2" aria-label={`${r.paid} adimplentes, ${r.open} inadimplentes`}>
        <div className="grid justify-items-center gap-1.5">
          <span className="grid size-12 place-items-center rounded-2xl bg-[#00C853]/15 text-[#3DFF8E]"><Shield className="size-7" /></span>
          <span className="font-heading text-[0.75rem] font-bold">Adimplentes</span>
        </div>
        <div className="flex items-center gap-2.5 font-heading text-[3.5rem] font-extrabold leading-none tabular-nums tracking-tight">
          <span key={`p${r.paid}`} className="goal-pop text-[#3DFF8E]">{r.paid}</span><span className="text-[2rem] text-[#4A4F7A]">×</span><span key={`o${r.open}`} className="goal-pop text-[#FF5C7A]">{r.open}</span>
        </div>
        <div className="grid justify-items-center gap-1.5">
          <span className="grid size-12 place-items-center rounded-2xl bg-[#FF0039]/15 text-[#FF5C7A]"><Shield className="size-7" /></span>
          <span className="font-heading text-[0.75rem] font-bold">Inadimplentes</span>
        </div>
      </div>

      {total > 0 && (
        <>
          <div className="relative mt-4 flex h-2 gap-[3px] overflow-hidden rounded-full" aria-hidden>
            {r.paid > 0 && <i className="rounded-full bg-[#00C853]" style={{ flex: r.paid }} />}
            {r.open > 0 && <i className="rounded-full bg-[#FF0039]" style={{ flex: r.open }} />}
            {r.notDue > 0 && <i className="rounded-full bg-[#FFB020]/60" style={{ flex: r.notDue }} />}
            {r.waived > 0 && <i className="rounded-full bg-[#2A2F60]" style={{ flex: r.waived }} />}
          </div>
          <div className="relative mt-1.5 flex flex-wrap justify-between gap-x-3 text-[0.75rem] tabular-nums text-[#A3A8CC]">
            <span>{money(r.paidAmount)} pagos</span>
            {r.notDue > 0 && <span>{r.notDue} a vencer</span>}
            {r.waived > 0 && <span>{r.waived} dispensado{r.waived > 1 ? 's' : ''}</span>}
            <span className="text-[#FF5C7A]">{money(r.openAmount)} em aberto</span>
          </div>
        </>
      )}

      {r.debtors.length > 0 && (
        <div className="relative mt-4 rounded-2xl border border-[#FF0039]/25 bg-[#FF0039]/[0.07] p-3">
          <p className="text-[0.75rem] font-bold uppercase tracking-[0.1em] text-[#FF8FA3]">Na marcação: devendo {monthName(month, { year: false })}</p>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {r.debtors.map(d => (
              <li key={d.member_id} className="flex">
                <DebtorButton id={d.member_id} name={d.name} month={month} className="inline-flex items-center gap-1 rounded-full bg-[#FF0039]/15 px-3 py-1 text-[0.75rem] font-semibold text-[#FFD1DA] hover:brightness-125">
                  {d.name} <span className="font-normal text-[#FF8FA3]">· {d.days_late}d</span>
                </DebtorButton>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="relative mt-4 rounded-2xl border border-white/[0.06] bg-[#161A3D] px-3.5 pb-1">
        <h3 className="flex h-11 items-center justify-between font-heading text-[1.25rem] font-extrabold">Lances da rodada <span className="font-sans text-[0.75rem] font-semibold text-[#A3A8CC]">data do pagamento</span></h3>
        {r.plays.length === 0 ? (
          <p className="border-t border-white/[0.06] py-4 text-center text-[0.9375rem] text-[#A3A8CC]">Ninguém pagou ainda. Bola rolando.</p>
        ) : (
          <ul>
            {plays.map(p => (
              <li key={p.member_id} className="grid h-11 grid-cols-[1fr_3.25rem_auto] items-center gap-2 border-t border-white/[0.06]">
                <PlayerName id={p.member_id} name={p.name} className="text-[0.9375rem] font-semibold" />
                <span className="text-center text-[0.75rem] font-bold tabular-nums text-[#A3A8CC]">{fmtDay(p.date)}</span>
                <span className={cn('rounded-full px-2 py-0.5 text-[0.75rem] font-bold',
                  p.kind === 'em_dia' ? 'bg-[#00C853]/15 text-[#3DFF8E]' : p.kind === 'atrasado' ? 'bg-[#FFB020]/15 text-[#FFC85C]' : 'bg-[#FF0039]/15 text-[#FF8FA3]')}>
                  {p.kind === 'em_dia' ? 'em dia · 3' : `${p.days_late}d · ${p.kind === 'atrasado' ? 1 : 0}`}
                </span>
              </li>
            ))}
          </ul>
        )}
        {r.plays.length > 6 && (
          <button type="button" onClick={() => setAll(!all)} className="flex h-10 w-full items-center justify-center border-t border-white/[0.06] text-[0.75rem] font-semibold text-[#A3A8CC] hover:text-white">
            {all ? 'Ver menos' : `Ver os ${r.plays.length} lances`}
          </button>
        )}
      </div>
      {actions && <div className="relative mt-4 grid grid-cols-2 gap-2.5">{actions}</div>}
    </section>
  )
}

const POD = [
  { color: '#C0C6D8', h: 'min-h-[5.25rem]' },
  { color: '#FFC400', h: 'min-h-[6.5rem]' },
  { color: '#D08A4E', h: 'min-h-[4.5rem]' },
]

/** Aparência do jogador no placar: foto (só no app do admin) ou avatar 3D com o uniforme do grupo. */
export type PlacarLook = { photo?: string | null; avatar?: number | null }

function Face({ id, name, looks, kit, size, ring }: { id: string; name: string; looks?: Map<string, PlacarLook>; kit: { from: string; accent: string }; size: number; ring: string }) {
  const l = looks?.get(id)
  return (
    <span className="block shrink-0 rounded-full p-[2px]" style={{ background: ring }}>
      {l?.photo
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={l.photo} alt="" className="block rounded-full object-cover" style={{ width: size, height: size }} />
        : <ToonFace name={name} avatar={l?.avatar} shirt={kit.from} trim={kit.accent} size={size} />}
    </span>
  )
}

export function RankingBoard({ fees, members, today, group, looks }: { fees: PlacarFee[]; members: ScoreMember[]; today: string; group: { name: string; crest?: Partial<CrestConfig> | null }; looks?: Map<string, PlacarLook> }) {
  const kit = useMemo(() => crestTheme(group.name, group.crest), [group.name, group.crest])
  const years = useMemo(() => Array.from(new Set(fees.map(f => f.reference_month.slice(0, 4)))).sort().reverse(), [fees])
  const [scope, setScope] = useState<string>(today.slice(0, 4))
  const [all, setAll] = useState(false)
  const rows = useMemo(() => buildRanking(fees, members, scope === 'geral' ? null : scope, today), [fees, members, scope, today])
  const badges = useMemo(() => rankingBadges(rows, fees, today), [rows, fees, today])
  const ranked = rows.filter(r => r.months > 0)
  // posições divididas (mesma nota e mesmos critérios de desempate)
  const tied = new Set(ranked.map(r => r.position).filter((p, i, all) => all.indexOf(p) !== i))
  const top = ranked.slice(0, 3)
  const rest = ranked.slice(3)
  const shown = all ? rest : rest.slice(0, 7)
  const streak = [...rows].sort((a, b) => b.streak - a.streak)[0]
  const zero = rows.filter(r => r.points === 0 && r.open > 0)
  const opts = [...years.filter(y => y >= String(Number(today.slice(0, 4)) - 1)), 'geral']

  return (
    <section className="placar relative overflow-hidden rounded-3xl bg-[#0D0F26] p-4 text-[#EDEEF7] shadow-lg sm:p-6" aria-label="Ranking dos pagadores">
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-10 h-64 w-80 -translate-x-1/2 bg-[radial-gradient(closest-side,rgba(255,196,0,0.16),transparent)]" />
      <div className="relative flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-heading text-[1.375rem] font-extrabold"><Trophy className="size-6 text-[#FFC400]" />Ranking</h2>
        <div role="tablist" className="flex rounded-xl bg-[#161A3D] p-[3px]">
          {opts.map(o => (
            <button key={o} role="tab" aria-selected={scope === o} onClick={() => setScope(o)}
              className={cn('h-8 rounded-lg px-3 text-[0.75rem] font-bold', scope === o ? 'bg-[#262B5C] text-white' : 'text-[#A3A8CC]')}>
              {o === 'geral' ? 'Geral' : o}
            </button>
          ))}
        </div>
      </div>
      <p className="relative mt-1.5 text-[0.75rem] text-[#A3A8CC]">Só mensalistas. Ordem pela nota (40 a 99): 60% pontualidade (em dia 3 pts · até {SCORE_LATE_DAYS} dias 1 pt · depois 0), 30% presença (meses pagos sobre os meses no grupo; DM e viagem não geram dívida, mas contam como ausência) e 10% antecedência (pagar antes do vencimento). Erros com mais de 12 meses pesam metade; +1 a cada 6 meses de casa. Quem empata em tudo divide a posição.</p>

      {ranked.length === 0 ? (
        <p className="relative mt-6 text-center text-[0.9375rem] text-[#A3A8CC]">Sem pagamentos neste período.</p>
      ) : (
        <>
          <div className="relative mt-5 grid grid-cols-[1fr_1.1fr_1fr] items-end gap-2" aria-label="Pódio">
            {[top[1], top[0], top[2]].map((r, i) => {
              const s = POD[i]
              if (!r) return <div key={i} />
              return (
                <div key={r.member_id} className="grid justify-items-center gap-1.5">
                  <Face id={r.member_id} name={r.name} looks={looks} kit={kit} size={i === 1 ? 60 : 52} ring={s.color} />
                  <PlayerName id={r.member_id} name={r.name} className="!whitespace-normal line-clamp-2 !text-center text-[0.75rem] font-bold leading-tight" />
                  <Badges list={badges.get(r.member_id)} center />
                  <div className={cn('grid w-full content-start justify-items-center rounded-t-xl border-t-[3px] pb-2 pt-2', s.h)} style={{ borderColor: s.color, background: `linear-gradient(180deg, ${s.color}33, ${s.color}0D)` }}>
                    <span className="font-heading text-[1.375rem] font-extrabold" style={{ color: s.color }}>{r.position}º</span>
                    {tied.has(r.position) && <span className="text-[0.75rem] font-bold uppercase tracking-wider" style={{ color: s.color }}>empate</span>}
                    <span className="text-[0.75rem] text-[#A3A8CC]">nota {r.rating} · {r.points} pts</span>
                  </div>
                </div>
              )
            })}
          </div>

          {rest.length > 0 && (
            <ul className="relative mt-3 rounded-2xl border border-white/[0.06] bg-[#161A3D] px-3.5">
              {shown.map((r, i) => (
                <li key={r.member_id} className={cn('grid min-h-[3.25rem] grid-cols-[1.75rem_2.375rem_1fr_auto] items-center gap-2.5 py-2', i > 0 && 'border-t border-white/[0.06]')}>
                  <span className="text-center font-heading text-[0.9375rem] font-extrabold text-[#A3A8CC]" title={tied.has(r.position) ? 'Empate' : undefined}>{r.position}{tied.has(r.position) && <span className="block font-sans text-[0.75rem] font-bold leading-none">emp.</span>}</span>
                  <Face id={r.member_id} name={r.name} looks={looks} kit={kit} size={34} ring={r.open > 0 ? '#FF0039' : '#00C853'} />
                  <span className="min-w-0">
                    <PlayerName id={r.member_id} name={r.name} className="block max-w-full text-[0.9375rem] font-semibold" />
                    <Badges list={badges.get(r.member_id)} />
                    <span className="block truncate text-[0.75rem] text-[#A3A8CC]">
                      {r.onTime} em dia{r.late ? ` · ${r.late} até ${SCORE_LATE_DAYS}d` : ''}{r.veryLate ? ` · ${r.veryLate} muito atrasado${r.veryLate > 1 ? 's' : ''}` : ''}{r.open ? ` · ${r.open} devendo` : ''}
                    </span>
                  </span>
                  <span className="grid justify-items-end leading-none"><span className="font-heading text-base font-extrabold tabular-nums">{r.rating}</span><span className="mt-0.5 text-[0.75rem] text-[#A3A8CC] tabular-nums">{r.points} pts</span></span>
                </li>
              ))}
              {rest.length > 7 && (
                <li className="border-t border-white/[0.06]">
                  <button type="button" onClick={() => setAll(!all)} className="flex h-10 w-full items-center justify-center text-[0.75rem] font-semibold text-[#A3A8CC] hover:text-white">{all ? 'Ver menos' : `Ver todos os ${ranked.length}`}</button>
                </li>
              )}
            </ul>
          )}

          {streak && streak.streak >= 3 && (
            <div className="relative mt-3 flex items-center gap-3 rounded-2xl border border-[#FFC400]/25 bg-[#FFC400]/[0.08] px-3.5 py-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-[0.6rem] bg-[#FFC400]/15 text-[#FFC400]"><Zap className="size-5" /></span>
              <span className="text-[0.75rem] leading-snug"><b className="font-bold">{streak.name}</b> está {streak.streak} meses seguidos em dia. Maior sequência do grupo.</span>
            </div>
          )}
          {zero.length > 0 && (
            <p className="relative mt-3 text-[0.75rem] text-[#A3A8CC]">Zerados e devendo: {zero.map(z => z.name).join(', ')}.</p>
          )}
        </>
      )}
    </section>
  )
}
