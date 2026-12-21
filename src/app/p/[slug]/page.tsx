'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { ChevronRight, Trophy } from '@/components/fin/icons'
import { createClient } from '@/lib/supabase/client'
import { Logo } from '@/components/shared/logo'
import { ReportView } from '@/components/fin/report-view'
import { Crest, CrestBackdrop, type CrestConfig } from '@/components/fin/crest'
import { LoadingPage } from '@/components/fin/ui'
import { type LedgerData, type Month, buildReport, toMonth } from '@/lib/finance/core'

interface PublicData extends LedgerData {
  group: { name: string; pix_key: string | null; pix_beneficiary_name: string | null; crest?: Partial<CrestConfig> | null }
}

export default function PublicReportPage() {
  const { slug } = useParams<{ slug: string }>()
  const thisMonth = toMonth(new Date())
  const [month, setMonth] = useState<Month>(thisMonth)
  const [state, setState] = useState<{ data: PublicData | null; error: string | null; loading: boolean }>({ data: null, error: null, loading: true })

  useEffect(() => {
    const supabase = createClient()
    supabase.rpc('get_public_report', { p_slug: slug }).then(({ data, error }) => {
      if (error) setState({ data: null, error: 'Não foi possível carregar agora. Tente de novo em instantes.', loading: false })
      else if (!data) setState({ data: null, error: 'Grupo não encontrado. Confira o link.', loading: false })
      else {
        const raw = data as { group: PublicData['group'] & { initial_balance: number }; fees: LedgerData['fees']; guests: LedgerData['guests']; expenses: LedgerData['expenses']; revenues: LedgerData['revenues'] }
        setState({
          data: { group: raw.group, initial_balance: Number(raw.group.initial_balance || 0), fees: raw.fees, guests: raw.guests, expenses: raw.expenses, revenues: raw.revenues },
          error: null,
          loading: false,
        })
      }
    })
  }, [slug])

  const report = useMemo(() => (state.data ? buildReport(state.data, month) : null), [state.data, month])

  return (
    <div className="min-h-dvh bg-background">
      <header className="relative overflow-hidden bg-brand-navy text-white">
        {state.data && <CrestBackdrop name={state.data.group.name} crest={state.data.group.crest} />}
        <div className="relative mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-4">
          <Logo size="sm" variant="white" />
          <span className="text-sm text-white/75">Prestação de contas</span>
        </div>
        {state.data && (
          <div className="relative mx-auto flex max-w-3xl items-center gap-4 px-4 pb-6 pt-1">
            <Crest name={state.data.group.name} crest={state.data.group.crest} size={64} className="drop-shadow-lg" />
            <h1 className="font-heading text-[2rem] font-extrabold leading-tight">{state.data.group.name.trim()}</h1>
          </div>
        )}
      </header>
      <main className="mx-auto max-w-3xl px-4 py-5">
        {state.loading && <LoadingPage />}
        {state.error && <p className="card-modern p-5 text-base">{state.error}</p>}
        {state.data && report && (
          <ReportView
            groupName={state.data.group.name.trim()}
            crest={state.data.group.crest}
            report={report}
            month={month}
            onMonthChange={setMonth}
            maxMonth={thisMonth}
            shareLink={typeof window !== 'undefined' ? window.location.href : undefined}
            pix={{ key: state.data.group.pix_key, name: state.data.group.pix_beneficiary_name }}
          />
        )}
        {state.data && (
          <Link href={`/p/${slug}/placar`} className="lift mt-5 flex items-center gap-3 rounded-2xl bg-[#0D0F26] p-4 text-[#EDEEF7] shadow-lg">
            <span className="grid size-10 place-items-center rounded-xl bg-[#FFC400]/15 text-[#FFC400]"><Trophy className="size-5" /></span>
            <span className="flex-1"><b className="block font-heading text-base">Placar e ranking dos pagadores</b><span className="text-[0.75rem] text-[#A3A8CC]">Adimplentes × inadimplentes do mês</span></span>
            <ChevronRight className="size-5 text-[#A3A8CC]" />
          </Link>
        )}
        <p className="mt-8 text-center text-sm text-muted-foreground">Feito com PeladeiroPro · gestão financeira de peladas</p>
      </main>
    </div>
  )
}
