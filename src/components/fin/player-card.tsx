'use client'

// Card do jogador no estilo dos jogos de futebol: nota geral, posição no ranking
// e seis atributos financeiros. Desenho próprio; nenhuma marca de terceiros.
import { useMemo } from 'react'
import { Crest, type CrestConfig } from './crest'
import { buildRanking, daysLate, feePoints, money, SCORE_ON_TIME, type ScoreFee, type ScoreMember } from '@/lib/finance/core'

export interface CardFee extends ScoreFee { amount: number }

export interface PlayerStats {
  ovr: number | null
  tier: 'ouro' | 'prata' | 'bronze' | 'estreia'
  rank: number | null
  total: number
  attrs: { k: string; label: string; v: string; score: number }[]
}

const clamp = (n: number) => Math.max(0, Math.min(99, Math.round(n)))

/** Estatísticas do card. Conta só meses já vencidos ou pagos; dispensas ficam fora. */
export function playerStats(memberId: string, fees: CardFee[], members: ScoreMember[], today: string): PlayerStats {
  const mine = fees.filter(f => f.member_id === memberId && f.status !== 'waived' && f.status !== 'dm_leave')
  const counted = mine.filter(f => f.status === 'paid' || f.due_date.slice(0, 10) < today)
  const paid = counted.filter(f => f.status === 'paid' && f.paid_at)
  const onTime = paid.filter(f => feePoints(f) === SCORE_ON_TIME).length
  const points = counted.reduce((s, f) => s + feePoints(f), 0)
  const open = counted.filter(f => f.status !== 'paid')
  const owed = open.reduce((s, f) => s + f.amount, 0)
  const avgLate = paid.length ? paid.reduce((s, f) => s + daysLate(f), 0) / paid.length : 0
  const ranking = buildRanking(fees, members, null, today)
  const row = ranking.find(r => r.member_id === memberId)
  const n = counted.length
  const ovr = n ? clamp(35 + (points / (n * SCORE_ON_TIME)) * 64) : null
  const pct = n ? Math.round((onTime / n) * 100) : 0
  const attrs = [
    { k: 'PON', label: 'Pontualidade', v: `${pct}%`, score: n ? clamp(pct) : 0 },
    { k: 'PTS', label: 'Pontos', v: String(points), score: n ? clamp((points / (n * SCORE_ON_TIME)) * 99) : 0 },
    { k: 'SEQ', label: 'Sequência em dia', v: String(row?.streak ?? 0), score: n ? clamp(((row?.streak ?? 0) / n) * 99) : 0 },
    { k: 'PAG', label: 'Meses pagos', v: String(paid.length), score: n ? clamp((paid.length / n) * 99) : 0 },
    { k: 'ATR', label: 'Atraso médio', v: `${Math.round(avgLate)}d`, score: paid.length ? clamp(99 - avgLate * 6) : 0 },
    { k: 'DEV', label: 'Em aberto', v: owed ? money(owed).replace(',00', '') : 'R$ 0', score: owed ? clamp(99 - open.length * 20) : 99 },
  ]
  const tier = ovr === null ? 'estreia' : ovr >= 85 ? 'ouro' : ovr >= 65 ? 'prata' : 'bronze'
  return { ovr, tier, rank: row && n ? row.position : null, total: ranking.length, attrs }
}

const TIERS = {
  ouro: { bg: 'linear-gradient(160deg,#FFE58A 0%,#E8B530 38%,#A8761A 100%)', ink: '#2A1B00', line: 'rgba(42,27,0,0.25)', label: 'Ouro' },
  prata: { bg: 'linear-gradient(160deg,#F4F6FB 0%,#BFC6D6 40%,#7D879C 100%)', ink: '#151A2A', line: 'rgba(21,26,42,0.22)', label: 'Prata' },
  bronze: { bg: 'linear-gradient(160deg,#F3C49A 0%,#C97E45 42%,#7A4420 100%)', ink: '#2B1204', line: 'rgba(43,18,4,0.25)', label: 'Bronze' },
  estreia: { bg: 'linear-gradient(160deg,#2D3278 0%,#1B1F4B 55%,#0D0F26 100%)', ink: '#EDEEF7', line: 'rgba(255,255,255,0.18)', label: 'Estreia' },
} as const

const SHAPE = 'polygon(50% 0, 100% 6%, 100% 86%, 50% 100%, 0 86%, 0 6%)'

export function PlayerCard({ name, nickname, positionLabel, stats, groupName, crest, photoUrl, width = 260 }: {
  name: string
  nickname?: string | null
  positionLabel: string
  stats: PlayerStats
  groupName: string
  crest: Partial<CrestConfig> | null
  photoUrl?: string | null
  width?: number
}) {
  const t = TIERS[stats.tier]
  const initials = useMemo(() => name.split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0]).join('').toUpperCase(), [name])
  const display = (nickname || name.split(' ')[0]).toUpperCase()
  const s = width / 260
  return (
    <figure className="relative mx-auto select-none" style={{ width, height: width * 1.42 }} aria-label={`Card de ${name}: nota ${stats.ovr ?? 'sem nota'}`}>
      <div className="absolute inset-0 drop-shadow-[0_18px_30px_rgba(0,0,0,0.45)]">
        <div className="absolute inset-0" style={{ clipPath: SHAPE, background: t.bg }}>
          {/* brilho e textura */}
          <div className="absolute inset-0 bg-[repeating-linear-gradient(115deg,rgba(255,255,255,0.10)_0_2px,transparent_2px_14px)]" />
          <div className="absolute -left-1/3 top-0 h-full w-2/3 rotate-12 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
          <div className="absolute inset-[5px]" style={{ clipPath: SHAPE, boxShadow: `inset 0 0 0 1.5px ${t.line}` }} />
        </div>

        <div className="relative h-full" style={{ color: t.ink }}>
          {/* topo: nota, posição, brasão */}
          <div className="absolute flex flex-col items-center" style={{ left: 26 * s, top: 34 * s }}>
            <span className="font-heading font-extrabold leading-none tabular-nums" style={{ fontSize: 52 * s }}>{stats.ovr ?? '—'}</span>
            <span className="font-heading font-extrabold uppercase tracking-wider" style={{ fontSize: 17 * s }}>{positionLabel}</span>
            <span className="my-1.5 h-px w-8" style={{ background: t.line }} />
            <Crest name={groupName} crest={crest} size={30 * s} />
            {stats.rank && <span className="mt-1.5 font-heading font-extrabold" style={{ fontSize: 13 * s }}>#{stats.rank}</span>}
          </div>

          {/* rosto */}
          <div className="absolute overflow-hidden rounded-full" style={{ right: 26 * s, top: 34 * s, width: 128 * s, height: 128 * s, background: 'rgba(255,255,255,0.18)', boxShadow: `inset 0 0 0 2px ${t.line}` }}>
            {photoUrl
              ? <img src={photoUrl} alt="" className="size-full object-cover" />
              : <span className="grid size-full place-items-center font-heading font-extrabold" style={{ fontSize: 54 * s, opacity: 0.85 }}>{initials}</span>}
          </div>

          {/* nome */}
          <div className="absolute inset-x-0 text-center" style={{ top: 178 * s }}>
            <p className="truncate px-6 font-heading font-extrabold uppercase leading-none" style={{ fontSize: 26 * s }}>{display}</p>
            <div className="mx-auto mt-2 h-px" style={{ width: 190 * s, background: t.line }} />
          </div>

          {/* atributos */}
          <dl className="absolute grid grid-cols-2 gap-x-5" style={{ top: 222 * s, left: 34 * s, right: 34 * s, rowGap: 6 * s }}>
            {stats.attrs.map(a => (
              <div key={a.k} className="flex items-baseline gap-1.5" title={a.label}>
                <dd className="font-heading font-extrabold tabular-nums" style={{ fontSize: 19 * s }}>{a.v}</dd>
                <dt className="font-heading font-bold uppercase opacity-75" style={{ fontSize: 14 * s }}>{a.k}</dt>
              </div>
            ))}
          </dl>

          <p className="absolute inset-x-0 text-center font-heading font-bold uppercase tracking-[0.2em] opacity-70" style={{ bottom: 34 * s, fontSize: 11 * s }}>{t.label}</p>
        </div>
      </div>
    </figure>
  )
}

/** Legenda dos atributos, com barra de 0 a 99. */
export function PlayerAttrs({ stats }: { stats: PlayerStats }) {
  return (
    <ul className="grid gap-2.5">
      {stats.attrs.map(a => (
        <li key={a.k} className="grid gap-1">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-[0.9375rem]"><b className="font-heading font-extrabold">{a.k}</b> <span className="text-muted-foreground">{a.label}</span></span>
            <b className="font-heading text-[1.0625rem] font-extrabold tabular-nums">{a.v}</b>
          </div>
          <span className="h-1.5 overflow-hidden rounded-full bg-muted">
            <span className="block h-full rounded-full" style={{ width: `${Math.max(a.score, 3)}%`, background: a.score >= 80 ? '#00C853' : a.score >= 55 ? '#FFC24D' : '#FF0039' }} />
          </span>
        </li>
      ))}
    </ul>
  )
}
