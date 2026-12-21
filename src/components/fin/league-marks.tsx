// Marcas no "estilo de liga": desenhos próprios que seguem os conceitos visuais comuns das ligas
// (escudo dividido na diagonal, coroa sobre um selo, monograma, hexágono aberto, mosaico…).
// Nenhuma reproduz o logotipo de uma liga real: só o tipo de composição.

export type LeagueStyle = 'diagonal' | 'coroa' | 'monograma' | 'arco' | 'hexa' | 'mosaico' | 'xis' | 'letra' | 'raio' | 'atleta'

export const LEAGUE_STYLES: { value: LeagueStyle; label: string; hint: string }[] = [
  { value: 'diagonal', label: 'Diagonal', hint: 'Escudo cortado na diagonal, sigla e três estrelas' },
  { value: 'coroa', label: 'Coroa', hint: 'Selo redondo com coroa e contorno branco' },
  { value: 'monograma', label: 'Monograma', hint: 'Inicial inclinada em bloco, com corte' },
  { value: 'arco', label: 'Taça', hint: 'Moldura em V com a bola no centro' },
  { value: 'hexa', label: 'Hexágono', hint: 'Hexágono aberto em três partes' },
  { value: 'mosaico', label: 'Mosaico', hint: 'Anel de fragmentos coloridos' },
  { value: 'xis', label: 'Xis', hint: 'Duas setas que se cruzam' },
  { value: 'letra', label: 'Letra e bola', hint: 'Inicial grande com duas bolas' },
  { value: 'raio', label: 'Arranque', hint: 'Traço curvo de velocidade' },
  { value: 'atleta', label: 'Atleta', hint: 'Jogador chutando, num bloco de cor' },
]

export interface MarkColors { a: string; b: string; c: string }

/** Mistura duas cores hex (t = 0 → x, t = 1 → y). */
export function mix(x: string, y: string, t: number): string {
  const p = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
  const [r1, g1, b1] = p(x), [r2, g2, b2] = p(y)
  const f = (u: number, v: number) => Math.round(u + (v - u) * t).toString(16).padStart(2, '0')
  return `#${f(r1, r2)}${f(g1, g2)}${f(b1, b2)}`
}

const STAR = 'M0 -6 L1.8 -1.9 6 -1.9 2.6 .8 3.9 5 0 2.5 -3.9 5 -2.6 .8 -6 -1.9 -1.8 -1.9Z'
const heading = { fontFamily: 'var(--font-heading)' }

function Ball({ r, fill, line }: { r: number; fill: string; line: string }) {
  const pent = [0, 1, 2, 3, 4].map(i => { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; return [Math.cos(a), Math.sin(a)] })
  const k = r / 17
  return (
    <g>
      <circle r={r} fill={fill} stroke={line} strokeWidth={2.2 * k} />
      <path d={pent.map(([x, y], i) => `${i ? 'L' : 'M'}${(x * 6.5 * k).toFixed(2)} ${(y * 6.5 * k).toFixed(2)}`).join(' ') + 'Z'} fill={line} />
      {pent.map(([x, y], i) => <line key={i} x1={x * 6.5 * k} y1={y * 6.5 * k} x2={x * r} y2={y * r} stroke={line} strokeWidth={1.6 * k} />)}
    </g>
  )
}

/** Desenha a marca no quadro 0 0 100 112. */
export function LeagueMark({ style, colors, mono, stars, uid }: { style: LeagueStyle; colors: MarkColors; mono: string; stars: number; uid: string }) {
  const { a, b, c } = colors
  const first = mono.slice(0, 1)
  switch (style) {
    case 'diagonal': {
      // Escudo de topo reto cortado na diagonal: sigla e estrelas na metade colorida.
      const shield = 'M12 10 Q50 4 88 10 V58 C88 84 70 100 50 106 C30 100 12 84 12 58 Z'
      const n = stars || 3
      const pos = n === 1 ? [[66, 70]] : n === 2 ? [[60, 70], [74, 70]] : [[58, 66], [72, 66], [65, 78]]
      return (
        <g>
          <defs><clipPath id={`${uid}d`}><path d={shield} /></clipPath></defs>
          <path d={shield} fill="#FFFFFF" />
          <g clipPath={`url(#${uid}d)`}><path d="M12 0 H100 V112 Z" fill={a} /></g>
          <path d="M14 12 L84 98" stroke={b} strokeWidth="4.5" strokeLinecap="round" clipPath={`url(#${uid}d)`} />
          <path d={shield} fill="none" stroke={b} strokeWidth="5" strokeLinejoin="round" />
          <text x="82" y="46" textAnchor="end" style={heading} fontWeight="800" fontSize={mono.length > 2 ? 19 : 24} letterSpacing="-.5" fill="#FFFFFF">{mono}</text>
          {pos.map(([x, y]) => <path key={`${x}-${y}`} transform={`translate(${x} ${y})`} d={STAR} fill="#FFFFFF" />)}
        </g>
      )
    }
    case 'coroa':
      return (
        <g stroke="#FFFFFF" strokeWidth="4" strokeLinejoin="round" paintOrder="stroke">
          <path d="M26 30 L22 10 L34 20 L44 6 L52 20 L64 12 L62 32 Z" fill={a} transform="rotate(-8 44 20)" />
          <circle cx="52" cy="66" r="38" fill={a} />
          <path d="M28 52 Q52 40 78 52" fill="none" stroke={b} strokeWidth="4" strokeLinecap="round" />
          <text x="52" y="78" textAnchor="middle" style={heading} fontWeight="800" fontSize={mono.length > 2 ? 26 : 34} fill="#FFFFFF" stroke="none">{mono}</text>
        </g>
      )
    case 'monograma':
      return (
        <g>
          <rect x="8" y="12" width="84" height="88" rx="18" fill={a} />
          <text x="52" y="84" textAnchor="middle" transform="skewX(-12)" style={heading} fontWeight="800" fontSize="84" fill={c === a ? '#FFFFFF' : c}>{first}</text>
          <path d="M20 70 L84 46 L84 52 L20 76 Z" fill={a} />
          <path d="M20 76 L84 52 L84 55 L20 79 Z" fill={b} />
        </g>
      )
    case 'arco':
      return (
        <g>
          <path d="M8 12 Q30 16 50 36 Q70 16 92 12 C94 60 80 96 50 106 C20 96 6 60 8 12 Z" fill={b} stroke={a} strokeWidth="6" strokeLinejoin="round" />
          <g transform="translate(50 70)"><Ball r={20} fill="#FFFFFF" line={a} /></g>
        </g>
      )
    case 'hexa': {
      const hex = [0, 1, 2, 3, 4, 5].map(i => { const t = Math.PI / 6 + i * Math.PI / 3; return `${(50 + 38 * Math.cos(t)).toFixed(2)} ${(56 + 38 * Math.sin(t)).toFixed(2)}` })
      return (
        <g>
          <path d={`M${hex.join(' L')} Z`} fill="none" stroke={b} strokeWidth="13" strokeLinejoin="round" strokeDasharray="62 14" strokeDashoffset="20" />
          <circle cx="50" cy="56" r="17" fill="#FFFFFF" />
          <text x="50" y="57" textAnchor="middle" dominantBaseline="middle" style={heading} fontWeight="800" fontSize={mono.length > 2 ? 12 : 15} fill={a}>{mono}</text>
        </g>
      )
    }
    case 'mosaico': {
      const palette = [a, b, mix(a, b, 0.5), mix(b, '#FFFFFF', 0.35)]
      const frag = (r1: number, r2: number, t1: number, t2: number) => {
        const pt = (r: number, t: number) => `${(50 + r * Math.cos(t)).toFixed(2)} ${(56 + r * Math.sin(t)).toFixed(2)}`
        return `M${pt(r1, t1)} L${pt(r2, t1 + 0.06)} L${pt(r2, t2)} L${pt(r1, t2 - 0.06)} Z`
      }
      const N = 10, step = (2 * Math.PI) / N
      return (
        <g>
          {Array.from({ length: N }, (_, i) => <path key={`i${i}`} d={frag(22, 36, i * step + 0.08, (i + 1) * step - 0.08)} fill={palette[i % 4]} />)}
          {Array.from({ length: N }, (_, i) => <path key={`o${i}`} d={frag(40, 46, i * step + step / 2, i * step + step / 2 + 0.32)} fill={palette[(i + 2) % 4]} opacity=".85" />)}
          <circle cx="50" cy="56" r="18" fill="#FFFFFF" />
          <text x="50" y="57" textAnchor="middle" dominantBaseline="middle" style={heading} fontWeight="800" fontSize={mono.length > 2 ? 12 : 15} fill={a}>{mono}</text>
        </g>
      )
    }
    case 'xis':
      return (
        <g>
          <path d="M6 30 C-2 50 -2 62 6 82" fill="none" stroke="#9AA0AA" strokeWidth="7" strokeLinecap="round" />
          <path d="M94 30 C102 50 102 62 94 82" fill="none" stroke="#9AA0AA" strokeWidth="7" strokeLinecap="round" />
          <path d="M60 16 H82 L60 56 L82 96 H60 L38 56 Z" fill={b} />
          <path d="M18 16 H40 L62 56 L40 96 H18 L40 56 Z" fill={a} />
        </g>
      )
    case 'letra':
      return (
        <g>
          <text x="44" y="100" textAnchor="middle" style={heading} fontWeight="800" fontSize="108" fill={a} stroke="#FFFFFF" strokeWidth="3" paintOrder="stroke">{first}</text>
          <circle cx="62" cy="70" r="13" fill="#FFFFFF" stroke={a} strokeWidth="2" />
          <circle cx="78" cy="88" r="11" fill={b} />
        </g>
      )
    case 'raio':
      return (
        <g fill={b}>
          <path d="M34 6 C76 18 92 56 66 108 L58 104 C78 60 66 30 30 14 Z" />
          <path d="M40 34 L54 42 L44 62 Z" />
          <text x="10" y="96" style={heading} fontWeight="800" fontSize={mono.length > 2 ? 22 : 28} fill={c === a ? '#FFFFFF' : b}>{mono}</text>
        </g>
      )
    case 'atleta':
      return (
        <g>
          <rect x="8" y="10" width="84" height="84" rx="6" fill={a} />
          <g stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" fill="none">
            <path d="M40 38 L48 58" />
            <path d="M42 44 L28 46 M44 44 L58 36" />
            <path d="M48 58 L40 76 L46 84" />
            <path d="M48 58 L64 64 L76 58" />
          </g>
          <circle cx="38" cy="28" r="7" fill="#FFFFFF" />
          <circle cx="82" cy="50" r="5" fill="#FFFFFF" />
          <text x="50" y="108" textAnchor="middle" style={heading} fontWeight="800" fontSize="13" letterSpacing="1.5" fill={a}>{mono}</text>
        </g>
      )
  }
}
