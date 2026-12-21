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

// Cada nível tem moldura metálica, fundo escuro e brilho na própria cor.
const TIERS = {
  ouro: { frame: 'linear-gradient(145deg,#FFF1B8 0%,#E8B530 30%,#8A5A12 55%,#F5D06A 80%,#A8761A 100%)', deep: '#2A1A05', mid: '#5A3A0C', glow: 'rgba(255,200,70,0.55)', metal: 'linear-gradient(180deg,#FFF6CF 0%,#F2C94C 45%,#B8861E 100%)', label: 'Ouro' },
  prata: { frame: 'linear-gradient(145deg,#FFFFFF 0%,#C9D0DE 30%,#6B7489 55%,#E9EDF5 80%,#8A93A8 100%)', deep: '#141824', mid: '#333A4E', glow: 'rgba(210,220,240,0.45)', metal: 'linear-gradient(180deg,#FFFFFF 0%,#D7DDEA 45%,#8E97AC 100%)', label: 'Prata' },
  bronze: { frame: 'linear-gradient(145deg,#FFD9B5 0%,#C97E45 30%,#6A3516 55%,#E9A774 80%,#8A4A22 100%)', deep: '#22110A', mid: '#4D2614', glow: 'rgba(233,140,80,0.5)', metal: 'linear-gradient(180deg,#FFE3CA 0%,#E39A62 45%,#9A5527 100%)', label: 'Bronze' },
  estreia: { frame: 'linear-gradient(145deg,#7C84FF 0%,#2D3278 35%,#12153A 60%,#4C56D6 85%,#1B1F4B 100%)', deep: '#0A0C20', mid: '#1B1F4B', glow: 'rgba(0,200,83,0.45)', metal: 'linear-gradient(180deg,#E9FFF1 0%,#3DFF8E 50%,#00A847 100%)', label: 'Estreia' },
} as const

// Silhueta própria: topo com recorte central e base em ponta.
const SHAPE = 'polygon(0 7%, 18% 7%, 26% 0, 74% 0, 82% 7%, 100% 7%, 100% 84%, 50% 100%, 0 84%)'
const INNER = 'polygon(0 7.4%, 18.2% 7.4%, 26.3% 0.6%, 73.7% 0.6%, 81.8% 7.4%, 100% 7.4%, 100% 83.7%, 50% 99.3%, 0 83.7%)'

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
  const H = width * 1.45
  const metalText = { backgroundImage: t.metal, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' } as const
  return (
    <figure className="relative mx-auto select-none" style={{ width, height: H, filter: `drop-shadow(0 ${20 * s}px ${34 * s}px rgba(0,0,0,0.55)) drop-shadow(0 0 ${18 * s}px ${t.glow})` }} aria-label={`Card de ${name}: nota ${stats.ovr ?? 'sem nota'}, nível ${t.label}`}>
      {/* moldura metálica */}
      <div className="absolute inset-0" style={{ clipPath: SHAPE, background: t.frame }} />
      {/* painel interno */}
      <div className="absolute overflow-hidden" style={{ inset: 5 * s, clipPath: INNER, background: `radial-gradient(120% 70% at 50% 0%, ${t.mid} 0%, ${t.deep} 62%)` }}>
        <div className="absolute inset-0 opacity-[0.10]" style={{ backgroundImage: 'repeating-linear-gradient(60deg,#fff 0 1px,transparent 1px 12px),repeating-linear-gradient(-60deg,#fff 0 1px,transparent 1px 12px)' }} />
        <div className="absolute inset-x-0 top-0" style={{ height: '60%', WebkitMaskImage: 'linear-gradient(180deg,#000 40%,transparent)', maskImage: 'linear-gradient(180deg,#000 40%,transparent)', background: `conic-gradient(from 180deg at 50% -10%, transparent 0deg, ${t.glow} 18deg, transparent 36deg, transparent 324deg, ${t.glow} 342deg, transparent 360deg)`, opacity: 0.7 }} />
        <div className="absolute -right-[18%] bottom-[16%] opacity-[0.10]"><Crest name={groupName} crest={crest} size={170 * s} /></div>
        <div className="absolute -left-1/4 top-0 h-full w-1/2 rotate-[20deg] bg-gradient-to-r from-transparent via-white/12 to-transparent" />
      </div>

      <div className="relative h-full text-white">
        {/* nota e posição */}
        <div className="absolute flex flex-col items-center" style={{ left: 22 * s, top: 40 * s, width: 64 * s }}>
          <span className="font-heading font-extrabold leading-[0.85] tabular-nums" style={{ fontSize: 56 * s, ...metalText }}>{stats.ovr ?? '—'}</span>
          <span className="font-heading font-extrabold uppercase tracking-[0.08em]" style={{ fontSize: 18 * s, ...metalText }}>{positionLabel}</span>
          <span className="my-2 h-px w-full" style={{ background: t.metal, opacity: 0.6 }} />
          <Crest name={groupName} crest={crest} size={34 * s} />
          {stats.rank && (
            <span className="mt-2 rounded-full px-2 font-heading font-extrabold" style={{ fontSize: 13 * s, background: 'rgba(255,255,255,0.12)', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.2)' }}>#{stats.rank}</span>
          )}
        </div>

        {/* rosto */}
        <div className="absolute rounded-full p-[2px]" style={{ right: 20 * s, top: 36 * s, width: 140 * s, height: 140 * s, background: t.metal }}>
          <div className="size-full overflow-hidden rounded-full" style={{ background: `radial-gradient(circle at 50% 35%, ${t.mid}, ${t.deep})` }}>
            {photoUrl
              ? <img src={photoUrl} alt="" className="size-full object-cover" />
              : <span className="grid size-full place-items-center font-heading font-extrabold" style={{ fontSize: 58 * s, ...metalText }}>{initials}</span>}
          </div>
        </div>

        {/* nome em faixa */}
        <div className="absolute inset-x-0 flex flex-col items-center" style={{ top: 182 * s }}>
          <p className="max-w-[86%] truncate font-heading font-extrabold uppercase leading-none tracking-[0.04em]" style={{ fontSize: 28 * s }}>{display}</p>
          <div className="mt-2 flex items-center gap-2" style={{ width: 200 * s }}>
            <span className="h-px flex-1" style={{ background: t.metal, opacity: 0.7 }} />
            <span className="font-heading font-bold uppercase tracking-[0.24em] opacity-80" style={{ fontSize: 10 * s }}>{groupName}</span>
            <span className="h-px flex-1" style={{ background: t.metal, opacity: 0.7 }} />
          </div>
        </div>

        {/* atributos em 3 × 2 */}
        <dl className="absolute grid grid-cols-3" style={{ top: 240 * s, left: 26 * s, right: 26 * s, rowGap: 6 * s }}>
          {stats.attrs.map((a, i) => (
            <div key={a.k} className="flex flex-col items-center" style={{ borderLeft: i % 3 ? '1px solid rgba(255,255,255,0.14)' : undefined }} title={a.label}>
              <dd className="font-heading font-extrabold leading-none tabular-nums" style={{ fontSize: 22 * s }}>{a.v}</dd>
              <dt className="mt-0.5 font-heading font-bold uppercase tracking-[0.12em]" style={{ fontSize: 11 * s, ...metalText }}>{a.k}</dt>
            </div>
          ))}
        </dl>

        {/* nível */}
        <div className="absolute inset-x-0 flex justify-center" style={{ bottom: 22 * s }}>
          <span className="font-heading font-extrabold uppercase tracking-[0.3em]" style={{ fontSize: 11 * s, ...metalText }}>★ {t.label} ★</span>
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
