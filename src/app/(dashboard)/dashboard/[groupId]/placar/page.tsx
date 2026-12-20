'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import { Copy, Receipt, Trophy } from '@/components/fin/icons'
import { buttonVariants } from '@/components/ui/button'
import { useFinance } from '@/components/fin/finance-provider'
import { LoadingPage, PageTitle, useOrigin } from '@/components/fin/ui'
import { MatchBoard, RankingBoard } from '@/components/fin/placar'
import { type Month, paidDate } from '@/lib/finance/core'
import { cn } from '@/lib/utils'

export default function PlacarPage() {
  const { data, thisMonth, error } = useFinance()
  const origin = useOrigin()
  const [month, setMonth] = useState<Month>(thisMonth)
  const today = paidDate(new Date().toISOString())
  const members = useMemo(() => (data?.members || []).filter(m => m.member_type !== 'isento').map(m => ({ id: m.id, name: m.name.trim() })), [data])
  if (error) return <p className="txt-debito">Erro ao carregar: {error}</p>
  if (!data) return <LoadingPage />

  const link = origin && data.group.public_slug ? `${origin}/p/${data.group.public_slug}/placar` : null
  const base = `/dashboard/${data.group.id}`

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
        <RankingBoard fees={data.fees} members={members} today={today} />
      </div>
    </div>
  )
}
