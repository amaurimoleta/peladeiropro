'use client'

// Card do jogador: nota justa (ver fairRating), anel de nota em volta da foto e
// radar com seis atributos de pagamento. Desenho próprio; nenhuma marca de terceiros.
import { useId, useMemo } from 'react'
import { Crest, type CrestConfig } from './crest'
import { buildRanking, daysLate, feePoints, GOLD_MIN_MONTHS, money, SCORE_ON_TIME, type ScoreFee, type ScoreMember } from '@/lib/finance/core'

export interface CardFee extends ScoreFee { amount: number }

export type Tier = 'ouro' | 'prata' | 'bronze' | 'estreia'

export interface PlayerStats {
  ovr: number | null
  tier: Tier
  /** Nota de ouro, mas ainda sem os 6 meses que o nível pede. */
  goldPending: boolean
  rank: number | null
  total: number
  months: number
  tenure: number
  attrs: { k: string; label: string; v: string; score: number }[]
}

const clamp = (n: number) => Math.max(0, Math.min(99, Math.round(n)))

export function tierOf(rating: number, months: number): { tier: Tier; goldPending: boolean } {
  if (!months) return { tier: 'estreia', goldPending: false }
  if (rating >= 85) return months >= GOLD_MIN_MONTHS ? { tier: 'ouro', goldPending: false } : { tier: 'prata', goldPending: true }
  return { tier: rating >= 65 ? 'prata' : 'bronze', goldPending: false }
}

/** Estatísticas do card. Meses dispensados (DM, viagem, afastado) não entram na nota. */
export function playerStats(memberId: string, fees: CardFee[], members: ScoreMember[], today: string): PlayerStats {
  const mine = fees.filter(f => f.member_id === memberId && f.status !== 'waived' && f.status !== 'dm_leave')
  const counted = mine.filter(f => f.status === 'paid' || f.due_date.slice(0, 10) < today)
  const paid = counted.filter(f => f.status === 'paid' && f.paid_at)
  const onTime = paid.filter(f => feePoints(f) === SCORE_ON_TIME).length
  const open = counted.filter(f => f.status !== 'paid')
  const owed = open.reduce((s, f) => s + f.amount, 0)
  const avgLate = paid.length ? paid.reduce((s, f) => s + daysLate(f), 0) / paid.length : 0
  const ranking = buildRanking(fees, members, null, today)
  const row = ranking.find(r => r.member_id === memberId)
  const n = counted.length
  const tenure = row?.tenure ?? 0
  const pct = n ? Math.round((onTime / n) * 100) : 0
  const streak = row?.streak ?? 0
  const attrs = [
    { k: 'PON', label: 'Pontualidade', v: `${pct}%`, score: n ? clamp(pct) : 0 },
    { k: 'SEQ', label: 'Sequência em dia', v: String(streak), score: n ? clamp((streak / Math.min(n, 12)) * 99) : 0 },
    { k: 'ATR', label: 'Atraso médio', v: `${Math.round(avgLate)}d`, score: paid.length ? clamp(99 - avgLate * 6) : 0 },
    { k: 'DEV', label: 'Em aberto', v: owed ? money(owed).replace(',00', '') : 'R$ 0', score: owed ? clamp(99 - open.length * 20) : 99 },
    { k: 'PAG', label: 'Meses pagos', v: String(paid.length), score: n ? clamp((paid.length / n) * 99) : 0 },
    { k: 'CASA', label: 'Meses de casa', v: String(tenure), score: clamp((tenure / 24) * 99) },
  ]
  const rating = row && n ? row.rating : null
  const { tier, goldPending } = tierOf(rating ?? 0, n)
  const ranked = ranking.filter(r => r.months > 0)
  return { ovr: rating, tier, goldPending, rank: row && n ? row.position : null, total: ranked.length, months: n, tenure, attrs }
}

const TIERS: Record<Tier, { accent: string; soft: string; chip: string; label: string }> = {
  ouro: { accent: '#F5C542', soft: 'rgba(245,197,66,0.30)', chip: 'rgba(245,197,66,0.14)', label: 'Ouro' },
  prata: { accent: '#C9D3E6', soft: 'rgba(201,211,230,0.26)', chip: 'rgba(201,211,230,0.12)', label: 'Prata' },
  bronze: { accent: '#E39A62', soft: 'rgba(227,154,98,0.30)', chip: 'rgba(227,154,98,0.14)', label: 'Bronze' },
  estreia: { accent: '#3DFF8E', soft: 'rgba(61,255,142,0.24)', chip: 'rgba(61,255,142,0.12)', label: 'Estreia' },
}

function tenureText(m: number) {
  if (m < 12) return `${m} ${m === 1 ? 'mês' : 'meses'} de casa`
  const y = Math.floor(m / 12)
  return `${y} ${y === 1 ? 'ano' : 'anos'} de casa`
}

export function PlayerCard({ name, nickname, positionLabel, stats, groupName, crest, photoUrl, width = 280 }: {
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
  const uid = useId().replace(/:/g, '')
  const initials = useMemo(() => name.split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0]).join('').toUpperCase(), [name])
  const display = nickname || name.split(' ').slice(0, 2).join(' ')
  const s = width / 280
  // anel da nota: 40 a 99 vira 0 a 100%
  const ring = stats.ovr === null ? 0 : Math.max(0, Math.min(1, (stats.ovr - 40) / 59))
  const R = 58, C = 2 * Math.PI * R
  // radar
  const cx = 140, cy = 334, rr = 54
  const pt = (i: number, f: number) => {
    const a = (-90 + i * 60) * (Math.PI / 180)
    return [cx + Math.cos(a) * rr * f, cy + Math.sin(a) * rr * f] as const
  }
  const poly = (f: (i: number) => number) => stats.attrs.map((_, i) => pt(i, f(i)).join(',')).join(' ')

  return (
    <figure className="relative mx-auto select-none overflow-hidden text-white" style={{ width, height: 440 * s, borderRadius: 28 * s, background: '#0D0F26', boxShadow: `0 ${24 * s}px ${48 * s}px -${18 * s}px rgba(0,0,0,0.7), inset 0 0 0 1px rgba(255,255,255,0.08)` }}
      aria-label={`Card de ${name}: nota ${stats.ovr ?? 'sem nota'}, nível ${t.label}`}>
      {/* brilho na cor do nível */}
      <div aria-hidden className="absolute inset-0" style={{ background: `radial-gradient(90% 55% at 50% 0%, ${t.soft}, transparent 70%), radial-gradient(70% 40% at 100% 100%, rgba(61,72,190,0.35), transparent 70%)` }} />
      <div aria-hidden className="absolute inset-0 opacity-[0.06]" style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.9) 0.6px, transparent 0.6px)', backgroundSize: `${6 * s}px ${6 * s}px` }} />

      <svg viewBox="0 0 280 440" width={width} height={440 * s} className="absolute inset-0" aria-hidden>
        <defs>
          <linearGradient id={`g${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={t.accent} />
            <stop offset="1" stopColor={t.accent} stopOpacity="0.55" />
          </linearGradient>
        </defs>
        {/* anel da nota */}
        <circle cx="140" cy="112" r={R} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="6" />
        <circle cx="140" cy="112" r={R} fill="none" stroke={`url(#g${uid})`} strokeWidth="6" strokeLinecap="round"
          strokeDasharray={`${C * ring} ${C}`} transform="rotate(-90 140 112)" />
        {/* radar */}
        {[1, 0.66, 0.33].map(f => <polygon key={f} points={poly(() => f)} fill="none" stroke="rgba(255,255,255,0.10)" strokeWidth="1" />)}
        {stats.attrs.map((_, i) => { const [x, y] = pt(i, 1); return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="rgba(255,255,255,0.07)" /> })}
        <polygon points={poly(i => Math.max(0.06, stats.attrs[i].score / 99))} fill={t.soft} stroke={t.accent} strokeWidth="1.6" strokeLinejoin="round" />
        {stats.attrs.map((a, i) => { const [x, y] = pt(i, Math.max(0.06, a.score / 99)); return <circle key={a.k} cx={x} cy={y} r="2.6" fill={t.accent} /> })}
      </svg>

      {/* topo: grupo e nível */}
      <div className="absolute inset-x-0 flex items-center justify-between" style={{ top: 16 * s, paddingInline: 18 * s }}>
        <span className="flex min-w-0 items-center" style={{ gap: 6 * s }}>
          <Crest name={groupName} crest={crest} size={22 * s} />
          <span className="truncate font-semibold text-white/70" style={{ fontSize: 11 * s }}>{groupName}</span>
        </span>
        <span className="shrink-0 rounded-full font-heading font-extrabold uppercase tracking-[0.14em]" style={{ fontSize: 10 * s, padding: `${3 * s}px ${9 * s}px`, color: t.accent, background: t.chip, boxShadow: `inset 0 0 0 1px ${t.soft}` }}>{t.label}</span>
      </div>

      {/* foto */}
      <div className="absolute overflow-hidden rounded-full" style={{ left: (140 - 48) * s, top: (112 - 48) * s, width: 96 * s, height: 96 * s, background: 'linear-gradient(160deg,#2D3278,#161A3D)' }}>
        {photoUrl
          ? <img src={photoUrl} alt="" className="size-full object-cover" />
          : <span className="grid size-full place-items-center font-heading font-extrabold text-white/90" style={{ fontSize: 36 * s }}>{initials}</span>}
      </div>
      {/* nota */}
      <div className="absolute left-1/2 flex -translate-x-1/2 items-baseline rounded-full font-heading font-extrabold tabular-nums" style={{ top: 156 * s, gap: 4 * s, padding: `${2 * s}px ${12 * s}px`, background: t.accent, color: '#0D0F26', boxShadow: `0 ${6 * s}px ${16 * s}px -${4 * s}px ${t.soft}` }}>
        <span style={{ fontSize: 22 * s, lineHeight: 1.1 }}>{stats.ovr ?? '—'}</span>
        <span style={{ fontSize: 11 * s }}>{positionLabel}</span>
      </div>

      {/* nome */}
      <div className="absolute inset-x-0 text-center" style={{ top: 194 * s, paddingInline: 16 * s }}>
        <p className="truncate font-heading font-extrabold leading-tight" style={{ fontSize: 24 * s }}>{display}</p>
        <p className="truncate text-white/60" style={{ fontSize: 11 * s }}>
          {stats.rank ? `${stats.rank}º de ${stats.total}` : 'Sem ranking ainda'} · {tenureText(stats.tenure)}
        </p>
        {stats.goldPending && <p className="truncate" style={{ fontSize: 10 * s, color: '#F5C542' }}>Nota de ouro · vira ouro com {GOLD_MIN_MONTHS} meses</p>}
      </div>

      {/* rótulos do radar */}
      {stats.attrs.map((a, i) => {
        const [x, y] = pt(i, 1.48)
        return (
          <div key={a.k} className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center leading-none" style={{ left: x * s, top: y * s }} title={a.label}>
            <span className="font-heading font-extrabold tabular-nums" style={{ fontSize: 14 * s }}>{a.v}</span>
            <span className="font-bold uppercase tracking-[0.12em] text-white/50" style={{ fontSize: 8.5 * s, marginTop: 2 * s }}>{a.k}</span>
          </div>
        )
      })}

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
