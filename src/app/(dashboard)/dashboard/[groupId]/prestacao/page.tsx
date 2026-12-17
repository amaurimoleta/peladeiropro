'use client'

import { useState } from 'react'
import { useFinance } from '@/components/fin/finance-provider'
import { ReportView } from '@/components/fin/report-view'
import { LoadingPage, PageTitle } from '@/components/fin/ui'
import { type Month, buildReport } from '@/lib/finance/core'

export default function PrestacaoPage() {
  const { data, ledger, thisMonth, error } = useFinance()
  const [month, setMonth] = useState<Month>(thisMonth)
  if (error) return <p className="txt-debito">Erro ao carregar: {error}</p>
  if (!data || !ledger) return <LoadingPage />

  const report = buildReport(ledger, month)
  const byId = new Map(data.members.map(m => [m.id, m.name]))
  const open = data.fees
    .filter(f => f.reference_month === month && (f.status === 'pending' || f.status === 'overdue'))
    .map(f => ({ name: byId.get(f.member_id) || 'Jogador', amount: f.amount }))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
  const link = typeof window !== 'undefined' && data.group.public_slug ? `${window.location.origin}/p/${data.group.public_slug}` : undefined

  return (
    <div>
      <PageTitle title="Prestação de contas" subtitle="O que entrou, o que saiu e o saldo do mês" />
      <ReportView
        groupName={data.group.name.trim()}
        report={report}
        month={month}
        onMonthChange={setMonth}
        maxMonth={thisMonth}
        shareLink={link}
        openNames={open}
      />
    </div>
  )
}
