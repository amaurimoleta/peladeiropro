'use client'

// Avatar de jogador em estilo de animação (desenho próprio), para quem ainda não tem foto.
// A aparência (pele, cabelo, penteado, barba) sai do nome, então cada jogador fica sempre igual;
// a camisa usa as cores do grupo.
import { useId } from 'react'

const SKINS = [
  { base: '#F6D2B4', shade: '#E2AE8C' },
  { base: '#E9B48E', shade: '#CF936C' },
  { base: '#C98B62', shade: '#A96D47' },
  { base: '#9A6240', shade: '#7A4A2E' },
  { base: '#6E4329', shade: '#56331F' },
]
const HAIRS = ['#2B1D16', '#4A2F1E', '#7A4A26', '#C9953F', '#1B1B1F', '#9A3E22']

function hash(s: string) {
  let h = 2166136261
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return h >>> 0
}

export function PlayerToon({ name, shirt, trim }: { name: string; shirt: string; trim: string }) {
  const id = useId().replace(/:/g, '')
  const h = hash(name.trim().toLowerCase())
  const skin = SKINS[h % SKINS.length]
  const hair = HAIRS[(h >>> 3) % HAIRS.length]
  const style = (h >>> 6) % 4
  const beard = (h >>> 9) % 5 === 0
  return (
    <svg viewBox="0 0 200 210" className="size-full" aria-hidden>
      <defs>
        <radialGradient id={`f${id}`} cx="45%" cy="38%" r="70%"><stop offset="0" stopColor={skin.base} /><stop offset="1" stopColor={skin.shade} /></radialGradient>
        <linearGradient id={`s${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={shirt} /><stop offset="1" stopColor={shirt} stopOpacity="0.55" /></linearGradient>
        <radialGradient id={`h${id}`} cx="40%" cy="30%" r="80%"><stop offset="0" stopColor={hair} stopOpacity="0.85" /><stop offset="1" stopColor={hair} /></radialGradient>
      </defs>

      {/* corpo e camisa */}
      <path d="M100 150 C70 150 40 160 28 210 L172 210 C160 160 130 150 100 150Z" fill={`url(#s${id})`} />
      <path d="M78 152 L100 176 L122 152" fill="none" stroke={trim} strokeWidth="7" strokeLinejoin="round" />
      <path d="M52 170 C58 180 60 195 58 210" fill="none" stroke={trim} strokeWidth="4" opacity="0.5" />
      <path d="M148 170 C142 180 140 195 142 210" fill="none" stroke={trim} strokeWidth="4" opacity="0.5" />
      <path d="M88 132 L112 132 L114 156 L100 168 L86 156Z" fill={skin.shade} />

      {/* cabelo de trás (cacheado) */}
      {style === 1 && <circle cx="100" cy="78" r="58" fill={`url(#h${id})`} />}

      {/* orelhas e rosto */}
      <ellipse cx="53" cy="92" rx="9" ry="12" fill={skin.shade} />
      <ellipse cx="147" cy="92" rx="9" ry="12" fill={skin.shade} />
      <ellipse cx="100" cy="88" rx="47" ry="50" fill={`url(#f${id})`} />

      {/* cabelo */}
      {style === 0 && <path d="M54 82 C50 44 74 28 102 29 C132 30 152 48 146 82 C140 64 124 56 100 57 C78 58 62 66 54 82Z" fill={`url(#h${id})`} />}
      {style === 1 && <path d="M56 76 C60 50 80 40 100 41 C122 42 140 52 144 76 C132 62 116 58 100 59 C84 60 68 64 56 76Z" fill={hair} />}
      {style === 2 && <path d="M54 80 L58 50 L70 58 L76 36 L88 50 L98 30 L108 48 L120 34 L126 54 L140 46 L146 80 C138 64 122 58 100 59 C80 60 64 66 54 80Z" fill={`url(#h${id})`} />}
      {style === 3 && <path d="M56 78 C56 50 76 38 100 38 C124 38 144 50 144 78 C134 66 118 62 100 62 C82 62 66 66 56 78Z" fill={hair} opacity="0.75" />}

      {/* sobrancelhas, olhos, nariz, boca, bochechas */}
      <path d="M70 76 Q80 70 90 75" fill="none" stroke={hair} strokeWidth="4.5" strokeLinecap="round" />
      <path d="M110 75 Q120 70 130 76" fill="none" stroke={hair} strokeWidth="4.5" strokeLinecap="round" />
      <ellipse cx="81" cy="92" rx="10" ry="12" fill="#fff" />
      <ellipse cx="119" cy="92" rx="10" ry="12" fill="#fff" />
      <circle cx="83" cy="94" r="6.5" fill="#3B2A20" />
      <circle cx="121" cy="94" r="6.5" fill="#3B2A20" />
      <circle cx="85.5" cy="91" r="2.4" fill="#fff" />
      <circle cx="123.5" cy="91" r="2.4" fill="#fff" />
      <path d="M97 104 Q100 110 104 104" fill="none" stroke={skin.shade} strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="70" cy="110" rx="8" ry="5" fill="#FF8A8A" opacity="0.35" />
      <ellipse cx="130" cy="110" rx="8" ry="5" fill="#FF8A8A" opacity="0.35" />
      {beard
        ? <path d="M62 104 C66 132 84 140 100 140 C116 140 134 132 138 104 C130 122 116 126 100 126 C84 126 70 122 62 104Z" fill={hair} opacity="0.9" />
        : null}
      <path d="M86 117 Q100 129 114 117" fill={beard ? '#fff' : '#7A2E2E'} stroke={beard ? 'none' : '#5A1E1E'} strokeWidth="1.5" strokeLinejoin="round" />
      {!beard && <path d="M90 119 Q100 124 110 119 L110 118 Q100 121 90 118Z" fill="#fff" />}
    </svg>
  )
}
