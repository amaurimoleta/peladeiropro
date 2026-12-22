'use client'

// Card do jogador: nota justa (ver fairRating), imagem, nome em destaque e seis notas.
// A cor do card é a do nível: ouro, prata, bronze ou novato (primeiros 6 meses de casa). Desenho próprio; nenhuma marca de terceiros.
import { useId } from 'react'
import { PlayerToon } from './player-toon'
import { Crest, crestTheme, type CrestConfig } from './crest'
import { buildRanking, cardAttributes, GOLD_MIN_MONTHS as NOVATO_MONTHS, type ScoreFee, type ScoreMember } from '@/lib/finance/core'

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
  /** selos: sequência em dia e tempo de casa */
  badges: string[]
}

/** Nota de cada atributo no card, de 30 a 99. */
export const attrNote = (score: number) => Math.round(30 + (Math.max(0, Math.min(99, score)) / 99) * 69)

const clamp = (n: number) => Math.max(0, Math.min(99, Math.round(n)))

/** Novato nos primeiros 6 meses de casa; depois, ouro (85+), prata (65 a 84) ou bronze. */
export function tierOf(rating: number, tenure: number): Tier {
  if (tenure < NOVATO_MONTHS) return 'novato'
  return rating >= 85 ? 'ouro' : rating >= 65 ? 'prata' : 'bronze'
}

/** Estatísticas do card: nota do ranking, nível, seis atributos (ver cardAttributes) e selos. */
export function playerStats(memberId: string, fees: CardFee[], members: ScoreMember[], today: string): PlayerStats {
  const ranking = buildRanking(fees, members, null, today)
  const row = ranking.find(r => r.member_id === memberId)
  const list = fees.filter(f => f.member_id === memberId)
  const attrs = cardAttributes(list, today).map(a => ({ k: a.k, label: a.label, v: a.v, score: Math.round(a.rate * 99) }))
  const n = row?.months ?? 0
  const tenure = row?.tenure ?? 0
  const streak = row?.streak ?? 0
  const badges = [
    ...(streak >= 2 ? [`${streak} meses seguidos em dia`] : []),
    ...(tenure >= 12 ? [`${Math.floor(tenure / 12)} ano${tenure >= 24 ? 's' : ''} de casa`] : tenure > 0 ? [`${tenure} ${tenure === 1 ? 'mês' : 'meses'} de casa`] : []),
  ]
  const rating = row && n ? row.rating : null
  const tier = tierOf(rating ?? 0, tenure)
  const ranked = ranking.filter(r => r.months > 0)
  return { ovr: rating, tier, rank: row && n ? row.position : null, total: ranked.length, months: n, tenure, attrs, badges }
}

// Cada nível tem a sua cor: na borda, no brilho, na nota e na etiqueta. O fundo é vidro escuro.
const TIERS: Record<Tier, { li: string; mid: string; dk: string; label: string }> = {
  ouro: { li: '#FFE9A3', mid: '#F2C94C', dk: '#B8862A', label: 'Ouro' },
  prata: { li: '#FFFFFF', mid: '#C9D1DE', dk: '#7E889C', label: 'Prata' },
  bronze: { li: '#FFD2AE', mid: '#E0975F', dk: '#9C5A2E', label: 'Bronze' },
  novato: { li: '#B6FFD3', mid: '#3DE07F', dk: '#0A8A3E', label: 'Novato' },
}

const TEKO = 'var(--font-teko), var(--font-barlow-condensed), sans-serif'

function initialsOf(name: string) {
  const w = name.trim().split(/\s+/).filter(Boolean)
  return ((w[0]?.[0] ?? '') + (w.length > 1 ? w[w.length - 1][0] : (w[0]?.[1] ?? ''))).toUpperCase()
}

export function PlayerCard({ name, nickname, positionLabel, stats, groupName, crest, photoUrl, avatar, width = 280 }: {
  name: string
  nickname?: string | null
  positionLabel: string
  stats: PlayerStats
  groupName: string
  crest: Partial<CrestConfig> | null
  photoUrl?: string | null
  avatar?: number | null
  width?: number
}) {
  const t = TIERS[stats.tier]
  const g = crestTheme(groupName, crest)
  const full = (nickname || name).trim().split(/\s+/).slice(0, 3).join(' ').toUpperCase()
  const s = width / 280
  // nome em destaque: o maior tamanho que cabe numa linha
  const nameSize = Math.min(40, Math.max(26, 420 / Math.max(full.length, 7)))
  const fade = 'linear-gradient(180deg,#000 55%,transparent 100%)'
  // o avatar desce por trás do nome; o peito some aos poucos para o nome continuar legível
  const chestFade = 'linear-gradient(180deg,#000 72%,transparent 97%)'
  return (
    <figure className="relative mx-auto select-none" style={{ width, height: 400 * s, borderRadius: 24 * s, padding: 1.5 * s, background: `linear-gradient(150deg,${t.li},${t.mid}55 35%,transparent 60%,${t.dk})`, boxShadow: `0 ${22 * s}px ${44 * s}px -${16 * s}px rgba(0,0,0,0.75)` }}
      aria-label={`Card de ${name}: nota ${stats.ovr ?? 'sem nota'}, nível ${t.label}`}>
      <div className="relative size-full overflow-hidden text-white" style={{ borderRadius: 22.5 * s, background: `radial-gradient(120% 80% at 85% 0%,${t.mid}66,transparent 60%),radial-gradient(90% 60% at 0% 100%,${g.from}33,transparent 70%),#0B0D1F` }}>
        {/* iniciais vazadas ao fundo */}
        {!photoUrl && (
          <div aria-hidden className="absolute leading-none" style={{ right: -10 * s, top: -14 * s, fontFamily: TEKO, fontWeight: 700, fontSize: 200 * s, color: 'transparent', WebkitTextStroke: `${1.5 * s}px ${t.mid}40` }}>{initialsOf(name)}</div>
        )}

        {/* imagem do jogador */}
        <div className="absolute" style={photoUrl
          ? { right: 6 * s, top: 20 * s, width: 165 * s, height: 176 * s, WebkitMaskImage: fade, maskImage: fade }
          : { right: 0, top: 8 * s, width: 186 * s, height: 236 * s, overflow: 'hidden', WebkitMaskImage: chestFade, maskImage: chestFade }}>
          {photoUrl
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={photoUrl} alt="" className="size-full rounded-[inherit] object-cover object-top" />
            : <PlayerToon name={name} avatar={avatar} shirt={g.from} trim={g.accent} badge={<Crest name={groupName} crest={crest} size={15 * s} />} />}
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
          <p className="truncate uppercase" style={{ fontFamily: TEKO, fontWeight: 600, fontSize: nameSize * s, lineHeight: 1, marginTop: 10 * s, letterSpacing: '0.01em', textShadow: '0 2px 10px rgba(11,13,31,0.9)' }}>{full}</p>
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
    <div className="grid gap-3">
    {stats.badges.length > 0 && (
      <p className="flex flex-wrap gap-1.5">
        {stats.badges.map(b => <span key={b} className="rounded-full bg-brand-green/[0.12] px-2.5 py-1 text-[0.75rem] font-bold txt-gramado">{b}</span>)}
      </p>
    )}
    <ul className="grid gap-2.5">
      {stats.attrs.map(a => (
        <li key={a.k} className="grid gap-1">
          <div className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 text-[0.9375rem]"><b className="font-heading font-extrabold">{a.k}</b> {a.label.split(' · ')[0]}</span>
            <span className="flex shrink-0 items-baseline gap-2 whitespace-nowrap"><span className="text-[0.9375rem] tabular-nums text-muted-foreground">{a.v}</span><b className="font-heading text-[1.25rem] font-extrabold tabular-nums">{attrNote(a.score)}</b></span>
          </div>
          {a.label.includes(' · ') && <span className="-mt-1 text-[0.75rem] text-muted-foreground">{a.label.split(' · ').slice(1).join(' · ')}</span>}
          <span className="h-1.5 overflow-hidden rounded-full bg-muted">
            <span className="block h-full rounded-full" style={{ width: `${Math.max(a.score, 3)}%`, background: a.score >= 80 ? '#00C853' : a.score >= 55 ? '#FFC24D' : '#FF0039' }} />
          </span>
        </li>
      ))}
    </ul>
    </div>
  )
}
