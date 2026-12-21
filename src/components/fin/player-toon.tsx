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
  return (
    <div className="relative size-full" aria-hidden>
      {/* camisa nas cores do grupo, com volume */}
      <svg viewBox="0 0 200 210" preserveAspectRatio="xMidYMax meet" className="absolute inset-0 size-full">
        <defs>
          <radialGradient id={`lt${id}`} cx="50%" cy="20%" r="75%"><stop offset="0" stopColor="#fff" stopOpacity="0.32" /><stop offset="0.6" stopColor="#fff" stopOpacity="0" /></radialGradient>
          <linearGradient id={`sd${id}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#000" stopOpacity="0.35" /><stop offset="0.3" stopColor="#000" stopOpacity="0" /><stop offset="0.7" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.4" /></linearGradient>
          <radialGradient id={`nk${id}`} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#000" stopOpacity="0.45" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
        </defs>
        <path d="M24 210 C30 170 58 153 84 149 Q100 158 116 149 C142 153 170 170 176 210Z" fill={shirt} />
        <path d="M24 210 C30 170 58 153 84 149 Q100 158 116 149 C142 153 170 170 176 210Z" fill={`url(#lt${id})`} />
        <path d="M24 210 C30 170 58 153 84 149 Q100 158 116 149 C142 153 170 170 176 210Z" fill={`url(#sd${id})`} />
        <path d="M48 176 C54 186 56 198 55 210" fill="none" stroke={trim} strokeWidth="5" strokeLinecap="round" opacity="0.85" />
        <path d="M152 176 C146 186 144 198 145 210" fill="none" stroke={trim} strokeWidth="5" strokeLinecap="round" opacity="0.85" />
        <ellipse cx="100" cy="152" rx="24" ry="7" fill={`url(#nk${id})`} />
        <path d="M82 149.5 Q100 161 118 149.5" fill="none" stroke={trim} strokeWidth="6" strokeLinecap="round" />
      </svg>
      {/* cabeça 3D */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={avatarHead(name)} alt="" draggable={false} className="absolute left-1/2 w-[54%] -translate-x-1/2" style={{ bottom: '25.5%' }} />
      {/* escudo do grupo no peito */}
      {badge && <div className="absolute" style={{ left: '61%', top: '80%', width: '12%' }}>{badge}</div>}
    </div>
  )
}
