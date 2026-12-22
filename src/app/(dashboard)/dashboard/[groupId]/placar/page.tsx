'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import { Copy, Image as ImageIcon, Receipt, Trophy } from '@/components/fin/icons'
import { buttonVariants } from '@/components/ui/button'
import { useFinance } from '@/components/fin/finance-provider'
import { LoadingPage, PageTitle, useOrigin } from '@/components/fin/ui'
import { MatchBoard, RankingBoard } from '@/components/fin/placar'
import { placarImage, shareOrDownload } from '@/components/fin/placar-image'
import { type Month, paidDate } from '@/lib/finance/core'
import { cn } from '@/lib/utils'

export default function PlacarPage() {
  const { data, thisMonth, error } = useFinance()
  const origin = useOrigin()
  const [month, setMonth] = useState<Month>(thisMonth)
  const [making, setMaking] = useState(false)
  const today = paidDate(new Date().toISOString())
  const members = useMemo(() => (data?.members || []).filter(m => m.member_type === 'mensalista').map(m => ({ id: m.id, name: m.name.trim() })), [data])
  if (error) return <p className="txt-debito">Erro ao carregar: {error}</p>
  if (!data) return <LoadingPage />

  const link = origin && data.group.public_slug ? `${origin}/p/${data.group.public_slug}/placar` : null
  const base = `/dashboard/${data.group.id}`

  async function makeImage() {
    const d = data!
    setMaking(true)
    try {
      const blob = await placarImage({ groupName: d.group.name.trim(), fees: d.fees, members, month, today })
      const how = await shareOrDownload(blob, `placar-${month}.png`, `Placar de ${month} · ${d.group.name.trim()}`)
      if (how === 'downloaded') toast.success('Imagem salva. Mande no grupo do WhatsApp.')
    } catch (e) {
      if ((e as Error).name !== 'AbortError') toast.error('Não consegui gerar a imagem', { description: (e as Error).message })
    } finally {
      setMaking(false)
    }
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      <PageTitle title="Placar" subtitle="Adimplentes × inadimplentes e ranking dos pagadores" icon={Trophy} tone="gramado" />
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <MatchBoard
          fees={data.fees}
          members={members}
          month={month}
          onMonth={setMonth}
          today={today}
          maxMonth={thisMonth}
          actions={
            <>
              <Link href={`${base}/cobrancas`} className={cn(buttonVariants({ variant: 'outline' }), 'h-12 border-[#FF5C7A]/50 bg-[#FF0039]/10 text-[#FF8FA3] hover:bg-[#FF0039]/20 hover:text-white')}>
                <Receipt className="size-4" /> Cobrar
              </Link>
              <button
                type="button"
                disabled={!link}
                onClick={() => { if (link) navigator.clipboard.writeText(link).then(() => toast.success('Link do placar copiado'), () => toast.error('Não consegui copiar')) }}
                className={cn(buttonVariants(), 'h-12 bg-[#00C853] text-[#0D0F26] hover:bg-[#00E676]')}
              >
                <Copy className="size-4" /> Link do placar
              </button>
            </>
          }
        />
        <RankingBoard fees={data.fees} members={members} today={today} group={data.group} looks={new Map(data.members.map(m => [m.id, { photo: m.photo_url, avatar: m.avatar }]))} />
      </div>
      <button type="button" onClick={makeImage} disabled={making} className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-[#FFC400] font-heading text-[0.9375rem] font-bold text-[#0D0F26] shadow-[0_10px_28px_-12px_rgba(255,196,0,0.7)] transition-transform hover:-translate-y-0.5 disabled:opacity-60 lg:max-w-sm">
        <ImageIcon className="size-5" /> {making ? 'Gerando imagem…' : 'Imagem do placar para o WhatsApp'}
      </button>
    </div>
  )
}
