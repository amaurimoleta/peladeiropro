'use client'

// Brasão do grupo: escudo ou redondo, com sigla, cores e desenho escolhidos em Grupo.
import { useId } from 'react'

export type CrestShape = 'escudo' | 'redondo'
export type CrestPattern = 'liso' | 'faixa' | 'listras' | 'divisa' | 'meio'
export interface CrestConfig {
  shape: CrestShape
  palette: string
  pattern: CrestPattern
  mono: string
}

export const CREST_PALETTES: Record<string, { a: string; b: string; c: string; name: string }> = {
  noite: { a: '#1B1F4B', b: '#00C853', c: '#FFFFFF', name: 'Noite e gramado' },
  gramado: { a: '#00A843', b: '#FFFFFF', c: '#1B1F4B', name: 'Gramado' },
  rubro: { a: '#C8102E', b: '#1B1F4B', c: '#FFFFFF', name: 'Rubro' },
  ouro: { a: '#1B1F4B', b: '#F2B705', c: '#FFFFFF', name: 'Azul e ouro' },
  carvao: { a: '#16181D', b: '#FFFFFF', c: '#FFFFFF', name: 'Preto e branco' },
  celeste: { a: '#1E6FD9', b: '#FFFFFF', c: '#FFFFFF', name: 'Celeste' },
}
export const CREST_PATTERNS: { value: CrestPattern; label: string }[] = [
  { value: 'liso', label: 'Liso' },
  { value: 'faixa', label: 'Faixa' },
  { value: 'listras', label: 'Listras' },
  { value: 'divisa', label: 'Divisa' },
  { value: 'meio', label: 'Meio a meio' },
]

const STOP = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'a', 'o'])

/** Sigla a partir do nome: "Futebol de Domingo" → "FD". */
export function crestInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(w => w && !STOP.has(w.toLowerCase()))
  const s = (words.length > 1 ? words.slice(0, 3).map(w => w[0]) : [...(words[0] || 'PP').slice(0, 2)]).join('')
  return s.toUpperCase()
}

/** Brasão salvo, ou um padrão estável derivado do nome do grupo. */
export function resolveCrest(name: string, saved?: Partial<CrestConfig> | null): CrestConfig {
  const keys = Object.keys(CREST_PALETTES)
  let h = 0
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return {
    shape: saved?.shape === 'redondo' ? 'redondo' : 'escudo',
    palette: saved?.palette && CREST_PALETTES[saved.palette] ? saved.palette : keys[h % keys.length],
    pattern: (CREST_PATTERNS.some(p => p.value === saved?.pattern) ? saved?.pattern : 'faixa') as CrestPattern,
    mono: (saved?.mono || crestInitials(name)).slice(0, 3).toUpperCase(),
  }
}

export function Crest({ name, crest, size = 40, className }: { name: string; crest?: Partial<CrestConfig> | null; size?: number; className?: string }) {
  const id = useId().replace(/:/g, '')
  const c = resolveCrest(name, crest)
  const p = CREST_PALETTES[c.palette]
  const round = c.shape === 'redondo'
  const outline = round ? <circle cx="50" cy="56" r="44" /> : <path d="M50 6 L90 18 V52 C90 78 72 96 50 106 C28 96 10 78 10 52 V18 Z" />
  const inner = round ? <circle cx="50" cy="56" r="37" /> : <path d="M50 13 L83 23 V52 C83 74 68 89 50 98 C32 89 17 74 17 52 V23 Z" />
  const pattern =
    c.pattern === 'faixa' ? <path d="M-10 90 L90 -10 L110 10 L10 110 Z" fill={p.b} />
    : c.pattern === 'listras' ? [22, 40, 58, 76].map(x => <rect key={x} x={x} y="0" width="9" height="112" fill={p.b} opacity=".9" />)
    : c.pattern === 'divisa' ? <path d="M0 40 L50 70 L100 40 V58 L50 88 L0 58 Z" fill={p.b} />
    : c.pattern === 'meio' ? <rect x="50" y="0" width="60" height="112" fill={p.b} />
    : null
  return (
    <svg viewBox="0 0 100 112" width={size} height={size} role="img" aria-label={`Brasão do ${name.trim()}`} className={className} style={{ flex: 'none' }}>
      <defs>
        <clipPath id={`${id}c`}>{inner}</clipPath>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".22" />
          <stop offset=".55" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        {round && <path id={`${id}r`} d="M18 56 a32 32 0 1 1 64 0" fill="none" />}
      </defs>
      <g fill={p.b} stroke="rgb(0 0 0 / .18)" strokeWidth="1">{outline}</g>
      <g fill={p.a}>{inner}</g>
      <g clipPath={`url(#${id}c)`}>
        {pattern}
        <rect width="100" height="112" fill={`url(#${id}g)`} />
      </g>
      {round && size >= 48 && (
        <text style={{ fontFamily: 'var(--font-heading)' }} fontWeight="800" fontSize="7.5" letterSpacing=".6" fill={p.c} opacity=".9">
          <textPath href={`#${id}r`} startOffset="50%" textAnchor="middle">{name.trim().toUpperCase()}</textPath>
        </text>
      )}
      <text
        x="50"
        y={round ? 60 : 62}
        textAnchor="middle"
        dominantBaseline="middle"
        style={{ fontFamily: 'var(--font-heading)' }}
        fontWeight="800"
        fontSize={c.mono.length > 2 ? 22 : 28}
        fill={p.c}
        stroke={p.a}
        strokeWidth="3"
        paintOrder="stroke"
      >
        {c.mono}
      </text>
      <path transform={`translate(50 ${round ? 86 : 31})`} fill={p.c} d="M0 -6 L1.8 -1.9 6 -1.9 2.6 .8 3.9 5 0 2.5 -3.9 5 -2.6 .8 -6 -1.9 -1.8 -1.9Z" />
    </svg>
  )
}
