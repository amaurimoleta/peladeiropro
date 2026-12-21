'use client'

// Brasão do grupo: formato, cores, desenho, símbolo, estrelas, sigla e ano, escolhidos em Grupo.
// Os formatos seguem silhuetas comuns de escudos de clube (inglês, americano, ibérico…), sem copiar nenhum.
import { useId } from 'react'
import { LEAGUE_STYLES, LeagueMark, mix, type LeagueStyle } from './league-marks'

export { LEAGUE_STYLES, type LeagueStyle }

export type CrestShape = 'escudo' | 'ingles' | 'moderno' | 'iberico' | 'coroa' | 'redondo' | 'oval' | 'hexagono' | 'losango'
export type CrestPattern = 'liso' | 'faixa' | 'listras' | 'barras' | 'divisa' | 'meio' | 'quartos' | 'cruz' | 'xadrez' | 'centro'
export type CrestEmblem = 'nenhum' | 'bola' | 'estrela' | 'coroa' | 'raio' | 'chama' | 'lua' | 'trofeu'
export type CrestStyle = 'escudo' | LeagueStyle
export interface CrestConfig {
  style: CrestStyle
  shape: CrestShape
  palette: string
  pattern: CrestPattern
  mono: string
  emblem: CrestEmblem
  stars: number
  year: string
}

export const CREST_PALETTES: Record<string, { a: string; b: string; c: string; name: string }> = {
  noite: { a: '#1B1F4B', b: '#00C853', c: '#FFFFFF', name: 'Noite e gramado' },
  gramado: { a: '#00A843', b: '#FFFFFF', c: '#1B1F4B', name: 'Gramado' },
  rubro: { a: '#C8102E', b: '#1B1F4B', c: '#FFFFFF', name: 'Rubro' },
  ouro: { a: '#1B1F4B', b: '#F2B705', c: '#FFFFFF', name: 'Azul e ouro' },
  carvao: { a: '#16181D', b: '#FFFFFF', c: '#FFFFFF', name: 'Preto e branco' },
  celeste: { a: '#1E6FD9', b: '#FFFFFF', c: '#FFFFFF', name: 'Celeste' },
  vinho: { a: '#6D1A36', b: '#7EC8E3', c: '#FFFFFF', name: 'Vinho e celeste' },
  laranja: { a: '#E8590C', b: '#16181D', c: '#FFFFFF', name: 'Laranja e preto' },
  roxo: { a: '#4B1F7A', b: '#F2B705', c: '#FFFFFF', name: 'Roxo e ouro' },
  floresta: { a: '#0F4D2E', b: '#E9C46A', c: '#FFFFFF', name: 'Verde e ouro' },
  royal: { a: '#0B3D91', b: '#C8102E', c: '#FFFFFF', name: 'Azul e vermelho' },
  areia: { a: '#F4EBD0', b: '#8B1E2D', c: '#8B1E2D', name: 'Creme e grená' },
  ametista: { a: '#3D195B', b: '#00FF85', c: '#FFFFFF', name: 'Roxo e verde neon' },
  bandeira: { a: '#D52B1E', b: '#13294B', c: '#FFFFFF', name: 'Vermelho e marinho' },
  limao: { a: '#0E1E45', b: '#D7E124', c: '#FFFFFF', name: 'Marinho e limão' },
  neon: { a: '#111111', b: '#C6FF00', c: '#FFFFFF', name: 'Preto e neon' },
  bosque: { a: '#E4002B', b: '#3AA935', c: '#FFFFFF', name: 'Vermelho e verde' },
}

export const CREST_SHAPES: { value: CrestShape; label: string }[] = [
  { value: 'escudo', label: 'Clássico' },
  { value: 'ingles', label: 'Inglês' },
  { value: 'moderno', label: 'Americano' },
  { value: 'iberico', label: 'Ibérico' },
  { value: 'coroa', label: 'Coroa' },
  { value: 'redondo', label: 'Redondo' },
  { value: 'oval', label: 'Oval' },
  { value: 'hexagono', label: 'Hexágono' },
  { value: 'losango', label: 'Losango' },
]
export const CREST_PATTERNS: { value: CrestPattern; label: string }[] = [
  { value: 'liso', label: 'Liso' },
  { value: 'faixa', label: 'Faixa' },
  { value: 'listras', label: 'Listras' },
  { value: 'barras', label: 'Barras' },
  { value: 'divisa', label: 'Divisa' },
  { value: 'meio', label: 'Meio a meio' },
  { value: 'quartos', label: 'Quartos' },
  { value: 'cruz', label: 'Cruz' },
  { value: 'xadrez', label: 'Xadrez' },
  { value: 'centro', label: 'Faixa central' },
]
export const CREST_EMBLEMS: { value: CrestEmblem; label: string }[] = [
  { value: 'nenhum', label: 'Só a sigla' },
  { value: 'bola', label: 'Bola' },
  { value: 'estrela', label: 'Estrela' },
  { value: 'coroa', label: 'Coroa' },
  { value: 'raio', label: 'Raio' },
  { value: 'chama', label: 'Chama' },
  { value: 'lua', label: 'Lua' },
  { value: 'trofeu', label: 'Taça' },
]

/** Modelos prontos: ponto de partida rápido no editor. */
export const CREST_PRESETS: { name: string; crest: Partial<Omit<CrestConfig, 'mono' | 'year'>> }[] = [
  { name: 'Diagonal', crest: { style: 'diagonal', palette: 'bandeira', stars: 3 } },
  { name: 'Coroa', crest: { style: 'coroa', palette: 'ametista' } },
  { name: 'Monograma', crest: { style: 'monograma', palette: 'carvao' } },
  { name: 'Taça', crest: { style: 'arco', palette: 'limao' } },
  { name: 'Hexágono', crest: { style: 'hexa', palette: 'limao' } },
  { name: 'Mosaico', crest: { style: 'mosaico', palette: 'royal' } },
  { name: 'Xis', crest: { style: 'xis', palette: 'bosque' } },
  { name: 'Letra e bola', crest: { style: 'letra', palette: 'carvao' } },
  { name: 'Arranque', crest: { style: 'raio', palette: 'neon' } },
  { name: 'Atleta', crest: { style: 'atleta', palette: 'rubro' } },
  { name: 'Escudo inglês', crest: { style: 'escudo', shape: 'ingles', palette: 'roxo', pattern: 'liso', emblem: 'coroa', stars: 0 } },
  { name: 'Escudo americano', crest: { style: 'escudo', shape: 'moderno', palette: 'royal', pattern: 'faixa', emblem: 'estrela', stars: 0 } },
  { name: 'Ibérico', crest: { style: 'escudo', shape: 'iberico', palette: 'rubro', pattern: 'listras', emblem: 'nenhum', stars: 1 } },
  { name: 'Noite de jogo', crest: { style: 'escudo', shape: 'redondo', palette: 'noite', pattern: 'liso', emblem: 'lua', stars: 0 } },
  { name: 'Realeza', crest: { style: 'escudo', shape: 'coroa', palette: 'floresta', pattern: 'divisa', emblem: 'trofeu', stars: 3 } },
  { name: 'Elétrico', crest: { style: 'escudo', shape: 'hexagono', palette: 'laranja', pattern: 'centro', emblem: 'raio', stars: 0 } },
  { name: 'Retrô', crest: { style: 'escudo', shape: 'escudo', palette: 'areia', pattern: 'barras', emblem: 'bola', stars: 2 } },
  { name: 'Arena', crest: { style: 'escudo', shape: 'losango', palette: 'vinho', pattern: 'quartos', emblem: 'chama', stars: 0 } },
]

const STOP = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'a', 'o'])

/** Sigla a partir do nome: "Futebol de Domingo" → "FD". */
export function crestInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(w => w && !STOP.has(w.toLowerCase()))
  const s = (words.length > 1 ? words.slice(0, 3).map(w => w[0]) : [...(words[0] || 'PP').slice(0, 2)]).join('')
  return s.toUpperCase()
}

const has = <T extends string>(list: { value: T }[], v: unknown): v is T => list.some(o => o.value === v)

/** Brasão salvo, ou um padrão estável derivado do nome do grupo. Aceita brasões salvos no formato antigo. */
export function resolveCrest(name: string, saved?: Partial<CrestConfig> | null): CrestConfig {
  const keys = Object.keys(CREST_PALETTES).slice(0, 6)
  let h = 0
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  const stars = Number(saved?.stars)
  return {
    style: saved?.style === 'escudo' || LEAGUE_STYLES.some(o => o.value === saved?.style) ? saved!.style! : 'escudo',
    shape: has(CREST_SHAPES, saved?.shape) ? saved!.shape! : 'escudo',
    palette: saved?.palette && CREST_PALETTES[saved.palette] ? saved.palette : keys[h % keys.length],
    pattern: has(CREST_PATTERNS, saved?.pattern) ? saved!.pattern! : 'faixa',
    mono: (saved?.mono || crestInitials(name)).slice(0, 3).toUpperCase(),
    emblem: has(CREST_EMBLEMS, saved?.emblem) ? saved!.emblem! : 'nenhum',
    stars: Number.isInteger(stars) && stars >= 0 && stars <= 3 ? stars : 1,
    year: /^\d{4}$/.test(String(saved?.year ?? '')) ? String(saved!.year) : '',
  }
}

const SHAPE_PATH: Record<CrestShape, string> = {
  escudo: 'M50 6 L90 18 V52 C90 78 72 96 50 106 C28 96 10 78 10 52 V18 Z',
  ingles: 'M10 12 Q30 22 50 10 Q70 22 90 12 V56 C90 82 72 98 50 106 C28 98 10 82 10 56 Z',
  moderno: 'M20 8 H80 L88 16 V68 L50 106 L12 68 V16 Z',
  iberico: 'M12 8 H88 V62 C88 88 70 104 50 104 C30 104 12 88 12 62 Z',
  coroa: 'M10 24 L22 10 L36 22 L50 6 L64 22 L78 10 L90 24 V56 C90 80 72 96 50 106 C28 96 10 80 10 56 Z',
  redondo: 'M50 12 A44 44 0 1 1 49.99 12 Z',
  oval: 'M50 6 C72 6 88 28 88 56 C88 84 72 106 50 106 C28 106 12 84 12 56 C12 28 28 6 50 6 Z',
  hexagono: 'M50 6 L92 30 V82 L50 106 L8 82 V30 Z',
  losango: 'M50 4 L94 56 L50 108 L6 56 Z',
}
const ROUND = new Set<CrestShape>(['redondo', 'oval'])

const STAR = 'M0 -6 L1.8 -1.9 6 -1.9 2.6 .8 3.9 5 0 2.5 -3.9 5 -2.6 .8 -6 -1.9 -1.8 -1.9Z'

function Pattern({ kind, color }: { kind: CrestPattern; color: string }) {
  switch (kind) {
    case 'faixa': return <path d="M-10 90 L90 -10 L110 10 L10 110 Z" fill={color} />
    case 'listras': return <>{[22, 40, 58, 76].map(x => <rect key={x} x={x} y="0" width="9" height="112" fill={color} opacity=".9" />)}</>
    case 'barras': return <>{[20, 42, 64, 86].map(y => <rect key={y} x="0" y={y} width="100" height="10" fill={color} opacity=".9" />)}</>
    case 'divisa': return <path d="M0 40 L50 70 L100 40 V58 L50 88 L0 58 Z" fill={color} />
    case 'meio': return <rect x="50" y="0" width="60" height="112" fill={color} />
    case 'quartos': return <path d="M0 0 H50 V56 H100 V112 H50 V56 H0 Z" fill={color} />
    case 'cruz': return <path d="M43 0 H57 V49 H100 V63 H57 V112 H43 V63 H0 V49 H43 Z" fill={color} />
    case 'xadrez': {
      const cells = []
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if ((x + y) % 2) cells.push(<rect key={`${x}-${y}`} x={x * 14} y={y * 14} width="14" height="14" fill={color} opacity=".85" />)
      return <>{cells}</>
    }
    case 'centro': return <rect x="38" y="0" width="24" height="112" fill={color} />
    default: return null
  }
}

/** Símbolo central, desenhado numa caixa de ±18 em torno da origem. */
function Emblem({ kind, fill, line }: { kind: CrestEmblem; fill: string; line: string }) {
  const s = { fill, stroke: line, strokeWidth: 2.5, paintOrder: 'stroke' as const, strokeLinejoin: 'round' as const }
  switch (kind) {
    case 'bola': {
      const pent = [0, 1, 2, 3, 4].map(i => { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; return [Math.cos(a), Math.sin(a)] })
      return (
        <g>
          <circle r="17" fill={fill} stroke={line} strokeWidth="2.5" />
          <path d={pent.map(([x, y], i) => `${i ? 'L' : 'M'}${(x * 6.5).toFixed(2)} ${(y * 6.5).toFixed(2)}`).join(' ') + 'Z'} fill={line} />
          {pent.map(([x, y], i) => <line key={i} x1={x * 6.5} y1={y * 6.5} x2={x * 16} y2={y * 16} stroke={line} strokeWidth="1.8" />)}
        </g>
      )
    }
    case 'estrela': return <path transform="scale(3)" d={STAR} {...s} strokeWidth={0.8} />
    case 'coroa': return <g {...s}><path d="M-17 6 L-19 -12 L-9 -3 L0 -16 L9 -3 L19 -12 L17 6 Z" /><rect x="-17" y="9" width="34" height="6" rx="1.5" /></g>
    case 'raio': return <path d="M5 -19 L-11 3 H-1 L-6 19 L11 -5 H1 Z" {...s} />
    case 'chama': return <path d="M0 -19 C9 -9 15 -2 13 7 C11 15 5 19 0 19 C-5 19 -11 15 -13 7 C-14 0 -9 -6 -4 -11 C-4 -5 -1 -2 2 -5 C4 -9 2 -14 0 -19 Z" {...s} />
    case 'lua': return <path d="M5 -17 A17.5 17.5 0 1 0 5 17 A13.5 13.5 0 1 1 5 -17 Z" {...s} />
    case 'trofeu': return (
      <g {...s}>
        <path d="M-12 -16 H12 V-6 C12 4 6 8 2.5 9 V13 H8 V18 H-8 V13 H-2.5 V9 C-6 8 -12 4 -12 -6 Z" />
        <path d="M-12 -12 H-17 C-17 -4 -14 -1 -10 0 M12 -12 H17 C17 -4 14 -1 10 0" fill="none" stroke={fill} strokeWidth="2.5" />
      </g>
    )
    default: return null
  }
}

export function Crest({ name, crest, size = 40, className }: { name: string; crest?: Partial<CrestConfig> | null; size?: number; className?: string }) {
  const id = useId().replace(/:/g, '')
  const c = resolveCrest(name, crest)
  const p = CREST_PALETTES[c.palette]
  const round = ROUND.has(c.shape)
  const d = SHAPE_PATH[c.shape]
  const inset = 'translate(50 56) scale(.86) translate(-50 -56)'
  const emblem = c.emblem !== 'nenhum'
  const detail = size >= 48
  const heading = { fontFamily: 'var(--font-heading)' }

  if (c.style !== 'escudo') {
    return (
      <svg viewBox="0 0 100 112" width={size} height={size} role="img" aria-label={`Brasão do ${name.trim()}`} className={className} style={{ flex: 'none', overflow: 'visible' }}>
        <LeagueMark style={c.style} colors={p} mono={c.mono} stars={c.stars} uid={id} />
      </svg>
    )
  }

  // Estrelas: no alto dos escudos; embaixo nos redondos (o nome ocupa o arco de cima).
  const starXs = c.stars === 1 ? [50] : c.stars === 2 ? [44, 56] : c.stars === 3 ? [38, 50, 62] : []
  const starY = round ? (emblem ? 93 : 86) : c.shape === 'coroa' ? 32 : c.shape === 'losango' ? 30 : 26

  return (
    <svg viewBox="0 0 100 112" width={size} height={size} role="img" aria-label={`Brasão do ${name.trim()}`} className={className} style={{ flex: 'none' }}>
      <defs>
        <clipPath id={`${id}c`}><path d={d} transform={inset} /></clipPath>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".22" />
          <stop offset=".55" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        {c.shape === 'redondo' && <path id={`${id}r`} d="M18 56 a32 32 0 1 1 64 0" fill="none" />}
      </defs>
      <path d={d} fill={p.b} stroke="rgb(0 0 0 / .18)" strokeWidth="1" />
      <path d={d} transform={inset} fill={p.a} />
      <g clipPath={`url(#${id}c)`}>
        <Pattern kind={c.pattern} color={p.b} />
        <rect width="100" height="112" fill={`url(#${id}g)`} />
      </g>
      {c.shape === 'redondo' && detail && (
        <text style={heading} fontWeight="800" fontSize="7.5" letterSpacing=".6" fill={p.c} opacity=".9">
          <textPath href={`#${id}r`} startOffset="50%" textAnchor="middle">{name.trim().toUpperCase()}</textPath>
        </text>
      )}

      {emblem ? (
        <>
          <g transform={`translate(50 ${round ? 54 : 52})`}><Emblem kind={c.emblem} fill={p.c} line={p.a} /></g>
          {c.year && detail && (
            <g style={heading} fontWeight="800" fontSize="9" fill={p.c} stroke={p.a} strokeWidth="2.5" paintOrder="stroke" textAnchor="middle">
              <text x="25" y="56">{c.year.slice(0, 2)}</text>
              <text x="75" y="56">{c.year.slice(2)}</text>
            </g>
          )}
          {/* Faixa com a sigla, por cima do escudo */}
          <g transform={`translate(0 ${round ? 72 : 76})`}>
            <path d="M6 0 H94 L90 7 L94 14 H6 L10 7 Z" fill={p.b} stroke="rgb(0 0 0 / .2)" strokeWidth=".8" />
            <text x="50" y="7.6" textAnchor="middle" dominantBaseline="middle" style={heading} fontWeight="800" fontSize="11" letterSpacing="1" fill={p.a}>{c.mono}</text>
          </g>
        </>
      ) : (
        <>
          <text
            x="50"
            y={round ? 60 : c.shape === 'coroa' || c.shape === 'losango' ? 62 : 62}
            textAnchor="middle"
            dominantBaseline="middle"
            style={heading}
            fontWeight="800"
            fontSize={c.mono.length > 2 ? 24 : 30}
            fill={p.c}
            stroke={p.a}
            strokeWidth="3"
            paintOrder="stroke"
          >
            {c.mono}
          </text>
          {c.year && detail && (
            <text x="50" y={round ? 76 : 80} textAnchor="middle" style={heading} fontWeight="800" fontSize="7" letterSpacing=".8" fill={p.c} stroke={p.a} strokeWidth="2" paintOrder="stroke">DESDE {c.year}</text>
          )}
        </>
      )}
      {starXs.map(x => <path key={x} transform={`translate(${x} ${starY}) scale(${c.stars > 1 ? .8 : 1})`} fill={p.c} stroke={p.a} strokeWidth=".8" d={STAR} />)}
    </svg>
  )
}

/** Cores-base do fundo do grupo: a cor principal do brasão, escurecida para o texto branco ficar legível. */
export function crestTheme(name: string, crest?: Partial<CrestConfig> | null) {
  const c = resolveCrest(name, crest)
  const p = CREST_PALETTES[c.palette]
  const lum = (h: string) => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
  const base = lum(p.a) > 0.5 ? p.b : p.a
  return { from: mix(base, '#0D0F26', 0.25), to: mix(base, '#0D0F26', 0.7), accent: p.b === base ? p.a : p.b }
}

/** Fundo com as cores do brasão, faixas diagonais e a marca grande e apagada no canto. */
export function CrestBackdrop({ name, crest, className }: { name: string; crest?: Partial<CrestConfig> | null; className?: string }) {
  const t = crestTheme(name, crest)
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 overflow-hidden ${className ?? ''}`} style={{ background: `linear-gradient(135deg, ${t.from} 0%, ${t.to} 100%)` }}>
      <div className="absolute inset-0 opacity-[0.16]" style={{ background: `repeating-linear-gradient(115deg, transparent 0 46px, ${t.accent} 46px 54px, transparent 54px 110px)` }} />
      <div className="absolute -bottom-10 -right-8 rotate-[-10deg] opacity-[0.13]"><Crest name={name} crest={crest} size={200} /></div>
      <div className="absolute inset-0" style={{ background: 'radial-gradient(120% 90% at 0% 0%, rgb(0 0 0 / .0), rgb(0 0 0 / .28))' }} />
    </div>
  )
}

/** Divide o nome em até duas linhas equilibradas, como nas assinaturas de liga ("Futebol de" / "Domingo"). */
export function lockupLines(name: string): string[] {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length < 2) return words
  const total = words.join(' ').length
  let best = 1, diff = Infinity
  for (let i = 1; i < words.length; i++) {
    const d = Math.abs(words.slice(0, i).join(' ').length - total / 2)
    if (d < diff) { diff = d; best = i }
  }
  return [words.slice(0, best).join(' '), words.slice(best).join(' ')]
}

/** Assinatura: marca + nome do grupo, com a tipografia de cada estilo. */
export function CrestLockup({ name, crest, size = 72, layout = 'horizontal', className }: { name: string; crest?: Partial<CrestConfig> | null; size?: number; layout?: 'horizontal' | 'vertical'; className?: string }) {
  const c = resolveCrest(name, crest)
  const p = CREST_PALETTES[c.palette]
  const lines = lockupLines(name)
  // Título como escrito (estilo Coroa), ou caixa-alta espaçada nos estilos geométricos.
  const titleCase = c.style === 'coroa'
  const wide = ['monograma', 'hexa', 'raio', 'letra', 'mosaico', 'arco'].includes(c.style)
  const lum = (h: string) => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
  // Segunda linha na cor de destaque só quando ela tem contraste sobre fundo escuro.
  const accent2 = ['raio', 'hexa', 'arco', 'mosaico'].includes(c.style) && lum(p.b) > 0.35 && p.b !== '#FFFFFF'
  const fs = Math.round(size * (layout === 'vertical' ? 0.3 : 0.34))
  const vertical = layout === 'vertical'
  return (
    <div className={`flex ${vertical ? 'flex-col items-center text-center' : 'items-center'} gap-3 ${className ?? ''}`}>
      <Crest name={name} crest={crest} size={size} className="shrink-0 drop-shadow-lg" />
      <div className="min-w-0 font-heading font-extrabold" style={{ fontSize: fs, lineHeight: titleCase ? 0.95 : 1, letterSpacing: wide ? '0.06em' : titleCase ? '-0.01em' : '0.01em', textTransform: titleCase ? 'none' : 'uppercase' }}>
        {lines.map((l, i) => (
          <span key={i} className="block truncate" style={i === 1 && accent2 ? { color: p.b } : undefined}>{l}</span>
        ))}
      </div>
    </div>
  )
}
