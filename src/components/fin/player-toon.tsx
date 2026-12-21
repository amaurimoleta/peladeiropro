'use client'

// Avatar 3D do jogador sem foto: uma das 16 cabeças em estilo de animação (personagens próprios,
// em /public/avatars) sobre uma camisa desenhada nas cores do grupo, com o escudo no peito.
// A cabeça sai do nome, então cada jogador fica sempre com o mesmo rosto.
import { useId, type ReactNode } from 'react'

export const AVATAR_HEADS = 16

function hash(s: string) {
  let h = 2166136261
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return h >>> 0
}

export function avatarHead(name: string) {
  return `/avatars/jogador-${String((hash(name.trim().toLowerCase()) % AVATAR_HEADS) + 1).padStart(2, '0')}.webp`
}

export function PlayerToon({ name, shirt, trim, badge }: { name: string; shirt: string; trim: string; badge?: ReactNode }) {
  const id = useId().replace(/:/g, '')
  const body = 'M84 128 Q100 137 116 128 C140 130 164 141 176 162 L186 240 L14 240 L24 162 C36 141 60 130 84 128Z'
  return (
    <div className="relative size-full" aria-hidden>
      {/* camisa atlética nas cores do grupo: corte raglan, painéis laterais e volume no peito */}
      <svg viewBox="0 0 200 240" preserveAspectRatio="xMidYMax meet" className="absolute inset-0 size-full">
        <defs>
          <radialGradient id={`lt${id}`} cx="50%" cy="58%" r="55%"><stop offset="0" stopColor="#fff" stopOpacity="0.26" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
          <linearGradient id={`sd${id}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#000" stopOpacity="0.5" /><stop offset="0.28" stopColor="#000" stopOpacity="0" /><stop offset="0.72" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.55" /></linearGradient>
          <radialGradient id={`nk${id}`} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#000" stopOpacity="0.5" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
          <clipPath id={`cp${id}`}><path d={body} /></clipPath>
        </defs>
        <path d={body} fill={shirt} />
        <g clipPath={`url(#cp${id})`}>
          {/* mangas raglan, um tom mais escuro */}
          <path d="M0 150 L86 128 L44 240 L0 240Z" fill="#000" opacity="0.22" />
          <path d="M200 150 L114 128 L156 240 L200 240Z" fill="#000" opacity="0.22" />
          {/* painéis laterais na cor de destaque */}
          <path d="M40 196 L54 240 L42 240 L30 204Z" fill={trim} opacity="0.9" />
          <path d="M160 196 L146 240 L158 240 L170 204Z" fill={trim} opacity="0.9" />
          {/* volume: luz no peito, sombra nas laterais, linha do peitoral */}
          <rect x="0" y="120" width="200" height="120" fill={`url(#lt${id})`} />
          <rect x="0" y="120" width="200" height="120" fill={`url(#sd${id})`} />
          <path d="M62 196 Q82 210 100 200 Q118 210 138 196" fill="none" stroke="#000" strokeOpacity="0.16" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M100 150 L100 238" stroke="#000" strokeOpacity="0.08" strokeWidth="2" />
        </g>
        {/* costuras raglan */}
        <path d="M88 131 L46 232" stroke={trim} strokeOpacity="0.55" strokeWidth="2" />
        <path d="M112 131 L154 232" stroke={trim} strokeOpacity="0.55" strokeWidth="2" />
        <ellipse cx="100" cy="131" rx="22" ry="7" fill={`url(#nk${id})`} />
        {/* gola V curta */}
        <path d="M83 128.5 L100 147 L117 128.5" fill="none" stroke={trim} strokeWidth="5.5" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
      {/* cabeça 3D */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={avatarHead(name)} alt="" draggable={false} className="absolute left-1/2 w-[53%] -translate-x-1/2" style={{ bottom: '43%' }} />
      {/* escudo do grupo no peito */}
      {badge && <div className="absolute" style={{ left: '60%', top: '64%', width: '13%' }}>{badge}</div>}
    </div>
  )
}
