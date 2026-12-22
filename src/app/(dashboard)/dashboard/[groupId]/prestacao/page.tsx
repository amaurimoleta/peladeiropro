'use client'

import { DebtorButton, PlayerName } from '@/components/fin/player-sheet'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { BarChart3, ChevronRight, Copy, Download, FileText, History, Lock, LockOpen, MessageCircle, Trophy, UserRound } from '@/components/fin/icons'
import { toast } from 'sonner'
import { Button, buttonVariants } from '@/components/ui/button'
import { useFinance } from '@/components/fin/finance-provider'
import { ReportView } from '@/components/fin/report-view'
import { Avatar, Chip, LoadingPage, NativeSelect, PageTitle, Panel, useOrigin } from '@/components/fin/ui'
import { usePlayerLink } from '@/components/fin/player-link'
import { type Month, addMonths, buildReport, monthShort, monthName, money, summarizeMonth, waiverLabel } from '@/lib/finance/core'
import * as A from '@/lib/finance/actions'

export default function PrestacaoPage() {
  const { data, ledger, thisMonth, error, supabase, reload } = useFinance()
  const origin = useOrigin()
  const [month, setMonth] = useState<Month>(thisMonth)
  const [busy, setBusy] = useState(false)
  if (error) return <p className="txt-debito">Erro ao carregar: {error}</p>
  if (!data || !ledger) return <LoadingPage />

  const report = buildReport(ledger, month)
  const byId = new Map(data.members.map(m => [m.id, m.name]))
  const open = data.fees
    .filter(f => f.reference_month === month && (f.status === 'pending' || f.status === 'overdue'))
    .map(f => ({ name: byId.get(f.member_id) || 'Jogador', amount: f.amount }))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
  const link = origin && data.group.public_slug ? `${origin}/p/${data.group.public_slug}` : undefined
  const closed = A.isClosed(data, month)

  async function toggleClosed() {
    const d = data!
    if (!closed && !window.confirm(`Fechar ${monthName(month)}? Depois disso ninguém altera lançamentos do mês até você reabrir.`)) return
    setBusy(true)
    try {
      if (closed) await A.reopenMonth(supabase, d, month)
      else await A.closeMonth(supabase, d, month)
      await reload()
      toast.success(closed ? 'Mês reaberto' : 'Mês fechado')
    } catch (e) {
      toast.error('Não consegui salvar', { description: (e as Error).message })
    } finally {
      setBusy(false)
    }
  }

  function exportYear() {
    const year = month.slice(0, 4)
    const blob = new Blob([A.yearCsv(data!, year)], { type: 'text/csv;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${data!.group.name.trim().replace(/\s+/g, '-').toLowerCase()}-${year}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      <PageTitle
        icon={FileText}
        title="Prestação de contas"
        subtitle="O que entrou, o que saiu e o saldo do mês"
        action={
          <Link href={`/dashboard/${data.group.id}/prestacao/ano`} className={buttonVariants({ variant: 'outline', className: 'h-11' })}>
            <Trophy className="size-5" /> Relatório anual
          </Link>
        }
      />
      <ReportView groupName={data.group.name.trim()} crest={data.group.crest} report={report} month={month} onMonthChange={setMonth} maxMonth={thisMonth} shareLink={link} openNames={open} />

      <PlayerPending />

      <PlanVsActual month={month} />

      <Panel icon={Lock} title="Fechamento">
        <div className="flex flex-wrap items-center gap-3">
          <p className="min-w-[12rem] flex-1 text-base">
            {closed
              ? <><Lock className="mr-1 inline size-4 align-[-2px]" aria-hidden />{monthName(month, { capital: true })} está fechado. Nenhum lançamento do mês pode ser alterado.</>
              : 'Depois de apresentar ao grupo, feche o mês para ninguém alterar sem querer.'}
          </p>
          <Button onClick={toggleClosed} disabled={busy} variant={closed ? 'outline' : 'default'} className={closed ? 'h-11' : 'h-11 bg-brand-navy text-white hover:bg-brand-navy-light'}>
            {closed ? <><LockOpen className="size-5" /> Reabrir mês</> : <><Lock className="size-5" /> Fechar {monthName(month, { year: false })}</>}
          </Button>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t pt-4">
          <p className="min-w-[12rem] flex-1 text-base text-muted-foreground">Planilha com todos os lançamentos de {month.slice(0, 4)}, para conferência ou backup.</p>
          <Button variant="outline" onClick={exportYear} className="h-11"><Download className="size-5" /> Baixar planilha {month.slice(0, 4)}</Button>
        </div>
      </Panel>

      <AuditTrail />
    </div>
  )
}

/** Despesas: previsto (despesas fixas) × realizado nos últimos 6 meses. */
function PlanVsActual({ month }: { month: Month }) {
  const { data, ledger } = useFinance()
  const d = data!
  const planned = d.recurring.filter(r => r.active).reduce((s, r) => s + r.amount, 0)
  const months = Array.from({ length: 6 }, (_, i) => addMonths(month, i - 5))
  const rows = months.map(m => ({ m, actual: summarizeMonth(ledger!, m).expenses }))
  const max = Math.max(1, planned, ...rows.map(r => r.actual))
  const avg = rows.reduce((s, r) => s + r.actual, 0) / rows.length

  if (planned <= 0) {
    return (
      <Panel icon={BarChart3} tone="previsto" title="Despesas: previsto × realizado">
        <p className="text-base text-muted-foreground">Cadastre as despesas fixas (quadra, goleiro) no Caixa para comparar o previsto com o realizado.</p>
      </Panel>
    )
  }
  return (
    <Panel icon={BarChart3} tone="previsto" title="Despesas: previsto × realizado">
      <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
        <span className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-[#2D3278]" /> Previsto ({money(planned)}/mês)</span>
        <span className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-[#FF0039]" /> Acima do previsto</span>
        <span className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-brand-green" /> Dentro do previsto</span>
      </div>
      <div className="grid grid-cols-6 items-end gap-2" style={{ height: 160 }} role="img" aria-label={`Despesas dos últimos 6 meses. Média de ${money(avg)} por mês.`}>
        {rows.map(r => (
          <div key={r.m} className="flex h-full items-end justify-center gap-1" title={`${monthName(r.m)}: previsto ${money(planned)}, realizado ${money(r.actual)}`}>
            <div className="w-1/3 max-w-5 rounded-t bg-[#2D3278]" style={{ height: `${(planned / max) * 100}%` }} />
            <div className={`w-1/3 max-w-5 rounded-t ${r.actual > planned ? 'bg-[#FF0039]' : 'bg-brand-green'}`} style={{ height: `${Math.max(2, (r.actual / max) * 100)}%` }} />
          </div>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-6 gap-2 text-center text-sm text-muted-foreground">
        {rows.map(r => <span key={r.m}><span className="sm:hidden">{monthShort(r.m).split('/')[0]}</span><span className="hidden sm:inline">{monthShort(r.m)}</span></span>)}
      </div>
      <p className="mt-3 text-base">Média realizada: <span className="font-semibold tabular-nums">{money(avg)}</span>/mês</p>
    </Panel>
  )
}

type Log = { id: string; user_name: string | null; action: string; details: Record<string, unknown> | null; created_at: string }

const ACTION: Record<string, string> = {
  mark_fee_paid: 'Lançou pagamento', edit_fee_payment: 'Alterou mensalidade', mark_fee_dm: 'Dispensou (DM)', mark_fee_waived: 'Dispensou mensalidade',
  generate_fees: 'Gerou cobranças', add_expense: 'Lançou despesa', delete_expense: 'Apagou despesa', add_guest: 'Lançou avulso', generate_recurring: 'Lançou despesas fixas',
  set_price: 'Mudou valor', close_month: 'Fechou o mês', reopen_month: 'Reabriu o mês', add_member: 'Cadastrou jogador', update_member: 'Alterou jogador',
  monthly_report_generated: 'Resumo mensal automático',
}

/** Quem lançou o quê: últimas 30 ações registradas no grupo. */
function AuditTrail() {
  const { supabase, groupId } = useFinance()
  const [logs, setLogs] = useState<Log[] | null>(null)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open || logs) return
    let alive = true
    supabase
      .from('audit_logs').select('id, user_name, action, details, created_at')
      .eq('group_id', groupId).not('action', 'like', 'reminder_%')
      .order('created_at', { ascending: false }).limit(30)
      .then(({ data }) => { if (alive) setLogs((data || []) as Log[]) })
    return () => { alive = false }
  }, [open, logs, supabase, groupId])

  const when = (iso: string) => new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
  const detail = (l: Log) => {
    const d = l.details || {}
    const m = (d.month || d.reference_month) as string | undefined
    if (typeof d.count === 'number') return `${d.count} itens`
    return m && /^\d{4}-\d{2}$/.test(m) ? monthName(m) : ''
  }

  return (
    <Panel icon={History} tone="neutro" title="Histórico de alterações" action={<Button variant="ghost" onClick={() => setOpen(o => !o)} className="h-10"><History className="size-5" /> {open ? 'Esconder' : 'Mostrar'}</Button>}>
      {!open ? (
        <p className="text-base text-muted-foreground">Quem lançou, alterou ou fechou cada coisa, com data e hora.</p>
      ) : !logs ? (
        <div className="h-24 animate-pulse rounded-xl bg-muted" aria-busy="true" />
      ) : logs.length === 0 ? (
        <p className="text-base text-muted-foreground">Nada registrado ainda.</p>
      ) : (
        <ul className="divide-y">
          {logs.map(l => (
            <li key={l.id} className="flex items-start justify-between gap-3 py-2.5">
              <span className="min-w-0">
                <span className="block text-base">{ACTION[l.action] || l.action.replace(/_/g, ' ')}{detail(l) ? ` · ${detail(l)}` : ''}</span>
                <span className="text-sm text-muted-foreground">{l.user_name || 'Sistema'}</span>
              </span>
              <span className="shrink-0 text-sm tabular-nums text-muted-foreground">{when(l.created_at)}</span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

/** Situação de um jogador: o que está pendente, com cobrança pelo WhatsApp levando à página dele. */
function PlayerPending() {
  const { data, supabase, today } = useFinance()
  const d = data!
  const players = d.members
    .filter(m => m.status === 'active' && m.member_type !== 'avulso')
    .map(m => ({ m, open: A.openFeesOf(d, m.id) }))
    .sort((a, b) => (b.open.length > 0 ? 1 : 0) - (a.open.length > 0 ? 1 : 0) || a.m.name.localeCompare(b.m.name, 'pt-BR'))
  const [id, setId] = useState<string>('')
  const sel = players.find(p => p.m.id === id) ?? null
  const link = usePlayerLink(supabase, sel?.m.id)
  const total = sel ? sel.open.reduce((s, f) => s + f.amount, 0) : 0
  const recent = sel ? d.fees.filter(f => f.member_id === sel.m.id && f.status !== 'pending' && f.status !== 'overdue').sort((a, b) => b.reference_month.localeCompare(a.reference_month)).slice(0, 3) : []
  const withOpen = players.filter(p => p.open.length).length

  async function copyLink() {
    if (!link) return
    try { await navigator.clipboard.writeText(link); toast.success('Link da página do jogador copiado') } catch { toast.error('Não deu para copiar o link') }
  }

  return (
    <Panel icon={UserRound} tone="debito" title="Pendências por jogador">
      <label className="grid gap-1.5">
        <span className="text-sm text-muted-foreground">{withOpen ? `${withOpen} jogador${withOpen > 1 ? 'es' : ''} com pendência` : 'Todos em dia'}</span>
        <NativeSelect value={id} onChange={e => setId(e.target.value)} aria-label="Escolher jogador">
          <option value="">Escolha um jogador</option>
          {players.map(p => (
            <option key={p.m.id} value={p.m.id}>
              {p.m.name.trim()}{p.open.length ? ` · ${p.open.length} em aberto` : ' · em dia'}
            </option>
          ))}
        </NativeSelect>
      </label>

      {sel && (
        <div className="mt-4 grid gap-3">
          <div className="flex items-center gap-3">
            <Avatar name={sel.m.name} photo={sel.m.photo_url} status={sel.open.length ? 'aberto' : 'pago'} />
            <div className="min-w-0 flex-1">
              <PlayerName id={sel.m.id} name={sel.m.name.trim()} className="block max-w-full font-semibold" />
              <p className="text-sm text-muted-foreground">{sel.open.length ? `${sel.open.length} mensalidade${sel.open.length > 1 ? 's' : ''} pendente${sel.open.length > 1 ? 's' : ''}` : 'Nenhuma mensalidade pendente'}</p>
            </div>
            {sel.open.length > 0 && <span className="whitespace-nowrap font-heading text-lg font-extrabold tabular-nums txt-debito">{money(total)}</span>}
          </div>

          {sel.open.length > 0 ? (
            <ul className="divide-y rounded-xl border">
              {sel.open.map(f => (
                <li key={f.id}>
                  <DebtorButton id={sel.m.id} name={monthName(f.reference_month)} month={f.reference_month} className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left hover:bg-muted">
                    <span className="min-w-0 whitespace-nowrap"><span className="sm:hidden">{monthName(f.reference_month, { capital: true, year: false })}/{f.reference_month.slice(2, 4)}</span><span className="hidden sm:inline">{monthName(f.reference_month, { capital: true })}</span></span>
                    <span className="flex items-center gap-2">
                      <span className="whitespace-nowrap tabular-nums">{money(f.amount)}</span>
                      <Chip kind="aberto">{f.due_date && f.due_date < today ? 'Atrasada' : 'Em aberto'}</Chip>
                      <ChevronRight className="-mr-1 size-4 shrink-0 text-muted-foreground" aria-hidden />
                    </span>
                  </DebtorButton>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-xl bg-muted p-3 text-base font-semibold txt-gramado">Em dia. Nada a cobrar.</p>
          )}

          {recent.length > 0 && (
            <p className="text-sm text-muted-foreground">
              Últimos meses: {recent.map(f => `${monthShort(f.reference_month)} ${f.status === 'paid' ? 'pago' : waiverLabel(f).toLowerCase()}`).join(' · ')}
            </p>
          )}

          <div className="grid gap-2 sm:grid-cols-2">
            {sel.open.length > 0 && (
              <a
                href={link ? A.chargeHref(d, sel.m, sel.open, link) : undefined}
                aria-disabled={!link}
                target="_blank"
                rel="noreferrer"
                className={`btn-modern-green flex h-12 items-center justify-center gap-2 text-base text-brand-navy ${link ? '' : 'pointer-events-none opacity-60'}`}
              >
                <MessageCircle className="size-5" /> Cobrar no WhatsApp
              </a>
            )}
            <Button variant="outline" className="h-12" disabled={!link} onClick={copyLink}><Copy className="size-4" /> Copiar link da página</Button>
          </div>
          <p className="text-xs text-muted-foreground">
            A cobrança leva o link da página do jogador: ele vê só o que está pendente dele, copia o PIX{sel.m.phone ? '' : ' e cadastra o WhatsApp'}, sem login.
          </p>
        </div>
      )}
    </Panel>
  )
}
