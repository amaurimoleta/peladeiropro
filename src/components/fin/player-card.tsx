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

// Cada nível tem a sua cor: na borda, no brilho, na nota e na etiqueta. O fundo é vidro escuro.
const TIERS: Record<Tier, { li: string; mid: string; dk: string; label: string }> = {
  ouro: { li: '#FFE9A3', mid: '#F2C94C', dk: '#B8862A', label: 'Ouro' },
  prata: { li: '#FFFFFF', mid: '#C9D1DE', dk: '#7E889C', label: 'Prata' },
  bronze: { li: '#FFD2AE', mid: '#E0975F', dk: '#9C5A2E', label: 'Bronze' },
  novato: { li: '#B6FFD3', mid: '#3DE07F', dk: '#0A8A3E', label: 'Novato' },
}

const TEKO = 'var(--font-teko), var(--font-barlow-condensed), sans-serif'

/** Silhueta lisa do jogador, para quem ainda não tem foto. */
function PlayerSilhouette({ color }: { color: string }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 200 200" className="size-full" aria-hidden>
      <defs>
        <linearGradient id={`sil${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient>
      </defs>
      <g fill={`url(#sil${id})`}>
        <circle cx="100" cy="70" r="36" />
        <path d="M30 200C30 148 62 120 100 120S170 148 170 200Z" />
      </g>
    </svg>
  )
}

function initialsOf(name: string) {
  const w = name.trim().split(/\s+/).filter(Boolean)
  return ((w[0]?.[0] ?? '') + (w.length > 1 ? w[w.length - 1][0] : (w[0]?.[1] ?? ''))).toUpperCase()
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
  // nome em destaque: o maior tamanho que cabe numa linha
  const nameSize = Math.min(40, Math.max(26, 420 / Math.max(full.length, 7)))
  const fade = 'linear-gradient(180deg,#000 55%,transparent 100%)'
  return (
    <figure className="relative mx-auto select-none" style={{ width, height: 400 * s, borderRadius: 24 * s, padding: 1.5 * s, background: `linear-gradient(150deg,${t.li},${t.mid}55 35%,transparent 60%,${t.dk})`, boxShadow: `0 ${22 * s}px ${44 * s}px -${16 * s}px rgba(0,0,0,0.75)` }}
      aria-label={`Card de ${name}: nota ${stats.ovr ?? 'sem nota'}, nível ${t.label}`}>
      <div className="relative size-full overflow-hidden text-white" style={{ borderRadius: 22.5 * s, background: `radial-gradient(120% 80% at 85% 0%,${t.mid}66,transparent 60%),radial-gradient(90% 60% at 0% 100%,${g.from}33,transparent 70%),#0B0D1F` }}>
        {/* iniciais vazadas ao fundo */}
        {!photoUrl && (
          <div aria-hidden className="absolute leading-none" style={{ right: -10 * s, top: -14 * s, fontFamily: TEKO, fontWeight: 700, fontSize: 200 * s, color: 'transparent', WebkitTextStroke: `${1.5 * s}px ${t.mid}40` }}>{initialsOf(name)}</div>
        )}

        {/* imagem do jogador */}
        <div className="absolute" style={{ right: 6 * s, top: 20 * s, width: 165 * s, height: 176 * s, WebkitMaskImage: photoUrl ? fade : undefined, maskImage: photoUrl ? fade : undefined }}>
          {photoUrl
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={photoUrl} alt="" className="size-full rounded-[inherit] object-cover object-top" />
            : <PlayerSilhouette color={t.li} />}
        </div>

        {/* nota, posição, brasão, ranking */}
        <div className="absolute" style={{ left: 20 * s, top: 16 * s }}>
          <div className="tabular-nums" style={{ fontFamily: TEKO, fontWeight: 700, fontSize: 72 * s, lineHeight: 0.85, background: `linear-gradient(180deg,${t.li},${t.mid})`, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>{stats.ovr ?? '—'}</div>
          <div className="uppercase" style={{ fontFamily: TEKO, fontWeight: 600, fontSize: 17 * s, letterSpacing: '0.14em', opacity: 0.85, marginTop: 2 * s }}>{positionLabel}</div>
          <div style={{ marginTop: 8 * s }}><Crest name={groupName} crest={crest} size={30 * s} /></div>
          {stats.rank && <div style={{ fontFamily: TEKO, fontWeight: 600, fontSize: 17 * s, opacity: 0.7, marginTop: 4 * s }}>{stats.rank}º</div>}
        </div>

        {/* nome em destaque */}
        <div className="absolute" style={{ left: 20 * s, right: 20 * s, top: 194 * s }}>
          <div className="h-px" style={{ background: `linear-gradient(90deg,${t.mid},transparent)` }} />
          <p className="truncate uppercase" style={{ fontFamily: TEKO, fontWeight: 600, fontSize: nameSize * s, lineHeight: 1, marginTop: 10 * s, letterSpacing: '0.01em' }}>{full}</p>
        </div>

        {/* seis notas */}
        <dl className="absolute grid grid-cols-3" style={{ left: 16 * s, right: 16 * s, top: 250 * s, gap: 6 * s }}>
          {stats.attrs.map(a => (
            <div key={a.k} className="flex flex-col-reverse items-center text-center" style={{ padding: `${5 * s}px 0`, borderRadius: 12 * s, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }} title={`${a.label}: ${a.v}`}>
              <dt className="uppercase" style={{ fontFamily: TEKO, fontWeight: 600, fontSize: 13 * s, letterSpacing: '0.12em', color: t.mid, lineHeight: 1 }}>{a.k}</dt>
              <dd className="tabular-nums" style={{ fontFamily: TEKO, fontWeight: 700, fontSize: 26 * s, lineHeight: 1 }}>{attrNote(a.score)}</dd>
            </div>
          ))}
        </dl>

        {/* nível */}
        <div className="absolute inset-x-0 flex justify-center" style={{ bottom: 12 * s }}>
          <span className="uppercase" style={{ fontFamily: TEKO, fontWeight: 600, fontSize: 13 * s, letterSpacing: '0.16em', lineHeight: 1, padding: `${4 * s}px ${10 * s}px ${2 * s}px`, borderRadius: 99, background: t.mid, color: '#0B0D1F' }}>{t.label}</span>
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
