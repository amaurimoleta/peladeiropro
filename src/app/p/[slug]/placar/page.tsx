'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Logo } from '@/components/shared/logo'
import { LoadingPage } from '@/components/fin/ui'
import { MatchBoard, RankingBoard, type PlacarFee } from '@/components/fin/placar'
import type { CrestConfig } from '@/components/fin/crest'
import { type Month, type ScoreMember, paidDate, toMonth } from '@/lib/finance/core'

interface Data { group: { name: string; crest?: Partial<CrestConfig> | null }; members: (ScoreMember & { avatar?: number | null })[]; fees: PlacarFee[] }

export default function PublicPlacarPage() {
  const { slug } = useParams<{ slug: string }>()
  const thisMonth = toMonth(new Date())
  const today = paidDate(new Date().toISOString())
  const [month, setMonth] = useState<Month>(thisMonth)
  const [state, setState] = useState<{ data: Data | null; error: string | null; loading: boolean }>({ data: null, error: null, loading: true })

  useEffect(() => {
    createClient().rpc('get_public_scoreboard', { p_slug: slug }).then(({ data, error }) => {
      if (error) setState({ data: null, error: 'Não foi possível carregar agora. Tente de novo em instantes.', loading: false })
      else if (!data) setState({ data: null, error: 'Grupo não encontrado. Confira o link.', loading: false })
      else {
        const d = data as Data
        setState({ data: { ...d, fees: d.fees.map(f => ({ ...f, amount: Number(f.amount) })) }, error: null, loading: false })
      }
    })
  }, [slug])

  return (
    <div className="min-h-dvh bg-[#0A0C1F]">
      <header className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-4">
        <Logo size="sm" variant="white" />
        <Link href={`/p/${slug}`} className="-mr-2 inline-flex min-h-11 items-center px-2 text-sm font-semibold text-white/70 hover:text-white">Prestação de contas</Link>
      </header>
      <main className="mx-auto max-w-5xl px-4 pb-10">
        {state.data && <h1 className="mb-4 font-heading text-2xl font-bold text-white">{state.data.group.name}</h1>}
        {state.loading && <LoadingPage />}
        {state.error && <p className="rounded-2xl bg-[#161A3D] p-5 text-base text-white">{state.error}</p>}
        {state.data && (
          <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
            <MatchBoard fees={state.data.fees} members={state.data.members} month={month} onMonth={setMonth} today={today} maxMonth={thisMonth} />
            <RankingBoard fees={state.data.fees} members={state.data.members} today={today} group={state.data.group} looks={new Map(state.data.members.map(m => [m.id, { avatar: m.avatar }]))} />
          </div>
        )}
      </main>
    </div>
  )
}
