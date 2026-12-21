'use client'

// Jogador sem foto: um dos 16 personagens 3D (desenho próprio, em /public/avatars), de corpo inteiro.
// Cada personagem vem em três camadas: corpo (pele, cabelo, chuteiras), camisa e calção/meião.
// Camisa e calção são tons de cinza com a luz e as dobras do tecido; o app pinta com as cores
// do grupo (mix-blend multiply) e põe o escudo no peito. O personagem sai do nome do jogador.
import type { ReactNode } from 'react'

export const AVATAR_COUNT = 16

// Posição do escudo no peito de cada personagem: x, y (centro, fração da imagem) e largura.
const CREST_AT: [number, number, number][] = [
  [0.632, 0.343, 0.086],
  [0.589, 0.357, 0.061],
  [0.603, 0.314, 0.078],
  [0.634, 0.346, 0.072],
  [0.616, 0.346, 0.080],
  [0.674, 0.303, 0.073],
  [0.640, 0.316, 0.090],
  [0.599, 0.421, 0.070],
  [0.614, 0.395, 0.075],
  [0.585, 0.411, 0.067],
  [0.714, 0.276, 0.099],
  [0.653, 0.371, 0.112],
  [0.645, 0.394, 0.080],
  [0.627, 0.377, 0.065],
  [0.607, 0.387, 0.075],
  [0.606, 0.381, 0.066],
  // 17+: avatares personalizados (feitos a partir da foto do jogador), fora do sorteio por nome
  [0.569, 0.324, 0.071],
]

function hash(s: string) {
  let h = 2166136261
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return h >>> 0
}

export function avatarIndex(name: string) {
  return (hash(name.trim().toLowerCase()) % AVATAR_COUNT) + 1
}

const layer = (kind: string, i: number) => `/avatars/${kind}-${String(i).padStart(2, '0')}.webp`

/** Personagem 3D com o uniforme do grupo. Proporção da imagem: 360 × 640. */
export function PlayerToon({ name, avatar, shirt, trim, badge }: { name: string; avatar?: number | null; shirt: string; trim: string; badge?: ReactNode }) {
  const i = avatar && avatar >= 1 && avatar <= CREST_AT.length ? avatar : avatarIndex(name)
  const [cx, cy, cw] = CREST_AT[i - 1]
  const mask = (kind: string) => ({ WebkitMaskImage: `url(${layer(kind, i)})`, maskImage: `url(${layer(kind, i)})`, WebkitMaskSize: '100% 100%', maskSize: '100% 100%' })
  return (
    <div className="relative isolate aspect-[360/640] w-full" aria-hidden>
      <div className="absolute inset-0" style={{ background: shirt, ...mask('camisa') }} />
      <div className="absolute inset-0" style={{ background: trim, ...mask('calcao') }} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={layer('camisa', i)} alt="" draggable={false} className="absolute inset-0 size-full mix-blend-multiply" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={layer('calcao', i)} alt="" draggable={false} className="absolute inset-0 size-full mix-blend-multiply" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={layer('corpo', i)} alt="" draggable={false} className="absolute inset-0 size-full" />
      {badge && <div className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${cx * 100}%`, top: `${cy * 100}%`, width: `${Math.max(cw, 0.07) * 100}%` }}>{badge}</div>}
    </div>
  )
}
