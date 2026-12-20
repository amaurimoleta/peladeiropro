// Gera a imagem do placar e do ranking (1080 × 1350, formato de post) para mandar no WhatsApp.
// Tudo é desenhado no próprio aparelho: nada é enviado a outro serviço.
import { type Month, type RankingRow, type ScoreMember, buildMatch, buildRanking, monthName, money } from '@/lib/finance/core'
import type { PlacarFee } from './placar'

const C = { bg: '#0D0F26', card: '#161A3D', ink: '#EDEEF7', soft: '#A3A8CC', dim: '#4A4F7A', green: '#3DFF8E', red: '#FF5C7A', gold: '#FFC400', silver: '#C0C6D8', bronze: '#D08A4E' }

function fontVar(name: string, fallback: string) {
  const v = getComputedStyle(document.body).getPropertyValue(name).trim()
  return v ? `${v}, ${fallback}` : fallback
}

function rounded(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function fit(ctx: CanvasRenderingContext2D, text: string, max: number) {
  if (ctx.measureText(text).width <= max) return text
  let t = text
  while (t.length > 1 && ctx.measureText(t + '…').width > max) t = t.slice(0, -1)
  return t + '…'
}

export async function placarImage(opts: { groupName: string; fees: PlacarFee[]; members: ScoreMember[]; month: Month; today: string }): Promise<Blob> {
  await document.fonts?.ready
  const head = fontVar('--font-barlow-condensed', 'system-ui, sans-serif')
  const body = fontVar('--font-barlow', 'system-ui, sans-serif')
  const m = buildMatch(opts.fees, opts.members, opts.month, opts.today)
  const year = opts.month.slice(0, 4)
  const rank: RankingRow[] = buildRanking(opts.fees, opts.members, year, opts.today).filter(r => r.onTime + r.late + r.veryLate > 0).slice(0, 5)

  const W = 1080, H = 1350
  const cv = document.createElement('canvas')
  cv.width = W; cv.height = H
  const ctx = cv.getContext('2d')!
  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H)
  const glow = (x: number, y: number, r: number, color: string) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, color); g.addColorStop(1, 'rgba(13,15,38,0)')
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
  }
  glow(220, 260, 520, 'rgba(0,200,83,0.22)'); glow(860, 260, 520, 'rgba(255,0,57,0.16)')

  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = C.soft; ctx.font = `700 30px ${body}`; ctx.textAlign = 'left'
  ctx.fillText('PELADEIROPRO · PLACAR', 72, 104)
  ctx.fillStyle = C.ink; ctx.font = `800 56px ${head}`
  ctx.fillText(fit(ctx, opts.groupName, W - 144), 72, 178)
  ctx.fillStyle = C.soft; ctx.font = `600 34px ${body}`
  ctx.fillText(`Rodada de ${monthName(opts.month)}`, 72, 232)

  // Placar
  ctx.textAlign = 'center'
  ctx.font = `800 220px ${head}`
  ctx.fillStyle = C.green; ctx.fillText(String(m.paid), 330, 500)
  ctx.fillStyle = C.dim; ctx.font = `800 96px ${head}`; ctx.fillText('×', 540, 470)
  ctx.font = `800 220px ${head}`; ctx.fillStyle = C.red; ctx.fillText(String(m.open), 750, 500)
  ctx.font = `700 34px ${body}`
  ctx.fillStyle = C.ink; ctx.fillText('Adimplentes', 330, 560); ctx.fillText('Inadimplentes', 750, 560)
  ctx.fillStyle = C.soft; ctx.font = `600 30px ${body}`
  ctx.fillText(`${money(m.paidAmount)} pagos · ${money(m.openAmount)} em aberto`, 540, 624)

  // Devendo
  let y = 680
  if (m.debtors.length) {
    const names = m.debtors.map(d => d.name).join(', ')
    rounded(ctx, 72, y, W - 144, 120, 28); ctx.fillStyle = 'rgba(255,0,57,0.10)'; ctx.fill()
    ctx.textAlign = 'left'; ctx.fillStyle = C.red; ctx.font = `800 28px ${body}`
    ctx.fillText('NA MARCAÇÃO', 108, y + 48)
    ctx.fillStyle = C.ink; ctx.font = `600 32px ${body}`
    ctx.fillText(fit(ctx, names, W - 216), 108, y + 92)
    y += 150
  }

  // Ranking
  rounded(ctx, 72, y, W - 144, H - y - 120, 32); ctx.fillStyle = C.card; ctx.fill()
  ctx.textAlign = 'left'; ctx.fillStyle = C.gold; ctx.font = `800 40px ${head}`
  ctx.fillText(`Ranking ${year}`, 112, y + 70)
  ctx.fillStyle = C.soft; ctx.font = `600 26px ${body}`; ctx.textAlign = 'right'
  ctx.fillText('em dia 3 · até 10 dias 1 · depois 0', W - 112, y + 68)
  const medal = [C.gold, C.silver, C.bronze]
  const cardH = H - y - 120
  const gap = Math.min(78, (cardH - 150) / Math.max(1, rank.length))
  rank.forEach((r, i) => {
    const ry = y + 140 + i * gap
    ctx.textAlign = 'left'
    ctx.fillStyle = medal[i] || C.soft; ctx.font = `800 40px ${head}`
    ctx.fillText(`${r.position}º`, 112, ry)
    ctx.fillStyle = C.ink; ctx.font = `700 36px ${body}`
    ctx.fillText(fit(ctx, r.name, 620), 200, ry)
    ctx.textAlign = 'right'; ctx.fillStyle = C.ink; ctx.font = `800 40px ${head}`
    ctx.fillText(`${r.points} pts`, W - 112, ry)
  })
  if (!rank.length) { ctx.textAlign = 'center'; ctx.fillStyle = C.soft; ctx.font = `600 32px ${body}`; ctx.fillText('Sem pagamentos no ano ainda.', 540, y + 180) }

  ctx.textAlign = 'center'; ctx.fillStyle = C.dim; ctx.font = `600 26px ${body}`
  ctx.fillText('peladeiropro.com.br', 540, H - 56)

  return new Promise((ok, fail) => cv.toBlob(b => (b ? ok(b) : fail(new Error('Não consegui gerar a imagem'))), 'image/png'))
}

/** Compartilha a imagem (WhatsApp pelo menu do celular) ou baixa o arquivo no computador. */
export async function shareOrDownload(blob: Blob, filename: string, text: string) {
  const file = new File([blob], filename, { type: 'image/png' })
  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file], text })
    return 'shared' as const
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob); a.download = filename; a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  return 'downloaded' as const
}
