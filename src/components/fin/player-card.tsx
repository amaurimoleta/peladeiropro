'use client'

// Card do jogador: nota justa (ver fairRating), imagem, nome em destaque e seis notas.
// A cor do card é a do nível: ouro, prata, bronze ou novato (primeiros 6 meses de casa). Desenho próprio; nenhuma marca de terceiros.
import { useId } from 'react'
import { Crest, crestTheme, type CrestConfig } from './crest'
import { buildRanking, daysLate, feePoints, GOLD_MIN_MONTHS as NOVATO_MONTHS, money, SCORE_ON_TIME, type ScoreFee, type ScoreMember } from '@/lib/finance/core'

export interface CardFee extends ScoreFee { amount: number }

export type Tier = 'ouro' | 'prata' | 'bronze' | 'novato'

export interface PlayerStats {
  ovr: number | null
  tier: Tier
  rank: number | null
  total: number
  months: number
  tenure: number
  attrs: { k: string; label: string; v: string; score: number }[]
}

/** Nota de cada atributo no card, de 30 a 99. */
export const attrNote = (score: number) => Math.round(30 + (Math.max(0, Math.min(99, score)) / 99) * 69)

const clamp = (n: number) => Math.max(0, Math.min(99, Math.round(n)))

/** Novato nos primeiros 6 meses de casa; depois, ouro (85+), prata (65 a 84) ou bronze. */
export function tierOf(rating: number, tenure: number): Tier {
  if (tenure < NOVATO_MONTHS) return 'novato'
  return rating >= 85 ? 'ouro' : rating >= 65 ? 'prata' : 'bronze'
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
    { k: 'CAS', label: 'Meses de casa', v: String(tenure), score: clamp((tenure / 24) * 99) },
  ]
  const rating = row && n ? row.rating : null
  const tier = tierOf(rating ?? 0, tenure)
  const ranked = ranking.filter(r => r.months > 0)
  return { ovr: rating, tier, rank: row && n ? row.position : null, total: ranked.length, months: n, tenure, attrs }
}

// Cada nível tem fundo próprio; a tinta (texto) muda para manter contraste.
const TIERS: Record<Tier, { bg: string; ink: string; sub: string; band: string; bandInk: string; chip: string; label: string }> = {
  ouro: { bg: 'linear-gradient(155deg,#FFF0B3 0%,#F2C94C 30%,#D4A23A 64%,#A8781E 100%)', ink: '#2A1A02', sub: 'rgba(42,26,2,0.7)', band: '#2A1A02', bandInk: '#FFE58A', chip: 'rgba(255,255,255,0.28)', label: 'Ouro' },
  prata: { bg: 'linear-gradient(155deg,#FFFFFF 0%,#E1E6EE 30%,#B4BCCB 64%,#8790A3 100%)', ink: '#141824', sub: 'rgba(20,24,36,0.7)', band: '#141824', bandInk: '#F1F4F9', chip: 'rgba(255,255,255,0.35)', label: 'Prata' },
  bronze: { bg: 'linear-gradient(155deg,#FFD7B0 0%,#E9A774 30%,#C27740 64%,#93522A 100%)', ink: '#2B1204', sub: 'rgba(43,18,4,0.72)', band: '#2B1204', bandInk: '#FFD0A8', chip: 'rgba(255,255,255,0.25)', label: 'Bronze' },
  novato: { bg: 'linear-gradient(155deg,#9DFFC6 0%,#3DE07F 34%,#00B04C 68%,#0A8A3E 100%)', ink: '#06210F', sub: 'rgba(6,33,15,0.72)', band: '#0D0F26', bandInk: '#3DFF8E', chip: 'rgba(255,255,255,0.25)', label: 'Novato' },
}

/** Figura do jogador com a camisa nas cores do grupo, para quem ainda não tem foto. */
function PlayerFigure({ shirt, trim }: { shirt: string; trim: string }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 200 220" className="size-full" aria-hidden>
      <defs>
        <linearGradient id={`sk${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#C98E66" /><stop offset="1" stopColor="#A96F4C" /></linearGradient>
        <linearGradient id={`sh${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={shirt} /><stop offset="1" stopColor={shirt} stopOpacity="0.75" /></linearGradient>
      </defs>
      <path d="M86 112 L114 112 L118 138 L82 138 Z" fill="#A96F4C" />
      <path d="M18 220 C22 168 46 146 82 136 L100 152 L118 136 C154 146 178 168 182 220 Z" fill={`url(#sh${id})`} />
      <path d="M82 136 L100 152 L118 136" fill="none" stroke={trim} strokeWidth="6" strokeLinejoin="round" />
      <path d="M40 220 C42 190 50 172 62 160" fill="none" stroke={trim} strokeWidth="4" opacity="0.6" />
      <path d="M160 220 C158 190 150 172 138 160" fill="none" stroke={trim} strokeWidth="4" opacity="0.6" />
      <ellipse cx="100" cy="80" rx="34" ry="40" fill={`url(#sk${id})`} />
      <path d="M64 74 C62 44 82 30 102 31 C124 32 140 46 137 74 C131 60 120 52 100 54 C82 55 70 62 64 74 Z" fill="#2A1C14" />
      <ellipse cx="66" cy="84" rx="5" ry="9" fill="#A96F4C" />
      <ellipse cx="134" cy="84" rx="5" ry="9" fill="#A96F4C" />
    </svg>
  )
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
  const g = crestTheme(groupName, crest)
  const full = (nickname || name).trim().split(/\s+/).slice(0, 3).join(' ').toUpperCase()
  const s = width / 280
  // nome em destaque: o maior tamanho que cabe na faixa
  const nameSize = Math.min(38, Math.max(24, 300 / Math.max(full.length, 6)))
  const fade = 'linear-gradient(180deg,#000 70%,transparent 100%)'
  return (
    <figure className="relative mx-auto select-none overflow-hidden" style={{ width, height: 400 * s, borderRadius: 22 * s, background: t.bg, color: t.ink, boxShadow: `0 ${22 * s}px ${44 * s}px -${16 * s}px rgba(0,0,0,0.75), inset 0 0 0 ${1.5 * s}px rgba(255,255,255,0.55)` }}
      aria-label={`Card de ${name}: nota ${stats.ovr ?? 'sem nota'}, nível ${t.label}`}>
      {/* brilho, raios e faixas */}
      <div aria-hidden className="absolute inset-0" style={{ background: 'radial-gradient(60% 45% at 68% 26%, rgba(255,255,255,0.55), transparent 70%)' }} />
      <div aria-hidden className="absolute inset-0 opacity-[0.16]" style={{ background: 'repeating-conic-gradient(from 0deg at 68% 26%, #fff 0deg 2deg, transparent 2deg 9deg)' }} />
      <div aria-hidden className="absolute inset-0 opacity-[0.14]" style={{ background: `repeating-linear-gradient(125deg, transparent 0 ${40 * s}px, #fff ${40 * s}px ${46 * s}px, transparent ${46 * s}px ${92 * s}px)` }} />

      {/* imagem do jogador */}
      <div className="absolute" style={{ right: -4 * s, top: 16 * s, width: 206 * s, height: 214 * s, WebkitMaskImage: fade, maskImage: fade }}>
        {photoUrl
          ? <img src={photoUrl} alt="" className="size-full object-cover object-top" />
          : <PlayerFigure shirt={g.from} trim={g.accent} />}
      </div>

      {/* nota, posição, brasão, ranking */}
      <div className="absolute flex flex-col items-center" style={{ left: 16 * s, top: 18 * s, width: 72 * s }}>
        <span className="font-heading font-extrabold leading-[0.85] tabular-nums" style={{ fontSize: 66 * s }}>{stats.ovr ?? '—'}</span>
        <span className="font-heading font-extrabold uppercase tracking-[0.1em]" style={{ fontSize: 18 * s, marginTop: 2 * s }}>{positionLabel}</span>
        <span className="h-px w-3/4" style={{ margin: `${8 * s}px 0`, background: t.sub }} />
        <Crest name={groupName} crest={crest} size={34 * s} />
        {stats.rank && <span className="font-heading font-extrabold" style={{ fontSize: 15 * s, marginTop: 6 * s }}>{stats.rank}º</span>}
      </div>

      {/* nome em destaque */}
      <div className="absolute inset-x-0 flex items-center justify-center" style={{ top: 214 * s, height: 58 * s, background: t.band, boxShadow: `0 -${2 * s}px 0 rgba(255,255,255,0.35)` }}>
        <p className="truncate px-3 font-heading font-extrabold uppercase leading-none tracking-[0.02em]" style={{ fontSize: nameSize * s, color: t.bandInk }}>{full}</p>
      </div>

      {/* seis notas */}
      <dl className="absolute grid grid-cols-3" style={{ left: 16 * s, right: 16 * s, top: 286 * s, rowGap: 8 * s, columnGap: 6 * s }}>
        {stats.attrs.map(a => (
          <div key={a.k} className="flex items-baseline justify-center rounded-lg" style={{ gap: 6 * s, padding: `${5 * s}px 0`, background: t.chip }} title={`${a.label}: ${a.v}`}>
            <dd className="font-heading font-extrabold tabular-nums leading-none" style={{ fontSize: 24 * s }}>{attrNote(a.score)}</dd>
            <dt className="font-heading font-bold uppercase tracking-[0.08em]" style={{ fontSize: 13 * s, color: t.sub }}>{a.k}</dt>
          </div>
        ))}
      </dl>

      {/* rodapé: grupo e nível */}
      <div className="absolute inset-x-0 flex items-center justify-between" style={{ bottom: 12 * s, paddingInline: 18 * s }}>
        <span className="truncate font-semibold" style={{ fontSize: 10 * s, color: t.sub }}>{groupName}</span>
        <span className="font-heading font-extrabold uppercase tracking-[0.2em]" style={{ fontSize: 10 * s }}>{t.label}</span>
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
            <span className="flex items-baseline gap-2"><span className="text-[0.9375rem] tabular-nums text-muted-foreground">{a.v}</span><b className="font-heading text-[1.25rem] font-extrabold tabular-nums">{attrNote(a.score)}</b></span>
          </div>
          <span className="h-1.5 overflow-hidden rounded-full bg-muted">
            <span className="block h-full rounded-full" style={{ width: `${Math.max(a.score, 3)}%`, background: a.score >= 80 ? '#00C853' : a.score >= 55 ? '#FFC24D' : '#FF0039' }} />
          </span>
        </li>
      ))}
    </ul>
  )
}
