'use client'

import { DebtorButton } from '@/components/fin/player-sheet'
import Link from 'next/link'
import { AlertTriangle, ArrowDownLeft, ArrowUpRight, CalendarPlus, ChevronRight, FileText, HandCoins, Lock, Receipt, Repeat, TrendUp, Trophy, Wallet } from '@/components/fin/icons'
import { useFinance } from '@/components/fin/finance-provider'
import { Crest, CrestBackdrop } from '@/components/fin/crest'
import { InstallHint } from '@/components/fin/install-hint'
import { BalanceChart } from '@/components/fin/charts'
import { Amount, Avatar, Chip, LoadingPage, Medal, Panel } from '@/components/fin/ui'
import { addMonths, balanceUntil, buildMatch, buildReport, monthName, money, paidDate, priceAt } from '@/lib/finance/core'
import { isClosed, missingFees, pendingRecurring } from '@/lib/finance/actions'

export default function ResumoPage() {
  const { data, ledger, thisMonth, groupId, error } = useFinance()
  if (error) return <p className="txt-debito">Erro ao carregar: {error}</p>
  if (!data || !ledger) return <LoadingPage />

  const base = `/dashboard/${groupId}`
  const report = buildReport(ledger, thisMonth)
  const c = report.current
  const saldo = balanceUntil(ledger, thisMonth)
  const byId = new Map(data.members.map(m => [m.id, m]))
  const openFees = data.fees
    .filter(f => (f.status === 'pending' || f.status === 'overdue') && f.reference_month <= thisMonth)
    .sort((a, b) => (a.reference_month < b.reference_month ? -1 : 1))
  const openTotal = openFees.reduce((s, f) => s + f.amount, 0)
  const toGenerate = missingFees(data, thisMonth)
  const fixas = pendingRecurring(data, thisMonth)
  const mens = priceAt(data.prices, 'mensalidade', thisMonth)
  const prev = addMonths(thisMonth, -1)
  const prevToClose = !isClosed(data, prev) && data.fees.some(f => f.reference_month === prev)
  const placar = buildMatch(data.fees, data.members.filter(m => m.member_type !== 'isento').map(m => ({ id: m.id, name: m.name })), thisMonth, paidDate(new Date().toISOString()))
  const pct = c.paidCount + c.openCount ? Math.round((c.paidCount / (c.paidCount + c.openCount)) * 100) : 0


  return (
    <div className="grid grid-cols-1 gap-4">
      <h1 className="sr-only">Resumo</h1>

      {/* Cartão-placar */}
      <section className="relative overflow-hidden rounded-[1.25rem] bg-brand-navy p-5 text-white shadow-lg sm:p-6">
        <CrestBackdrop name={data.group.name} crest={data.group.crest} />
        <Crest name={data.group.name} crest={data.group.crest} size={64} className="absolute right-4 top-4 drop-shadow-lg sm:right-6 sm:top-6 sm:size-[76px]" />
        <div className="relative">
          <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-white/70">
            <span className="medal medal-sm medal-solid medal-gramado !size-7 !rounded-lg"><Wallet /></span>
            Saldo em caixa
          </p>
          <p className={`mt-3 font-heading text-[2rem] font-extrabold leading-none tabular-nums sm:text-5xl ${saldo < 0 ? 'text-[#FF8FA3]' : ''}`}>{saldo < 0 ? '−\u00A0' + money(-saldo) : money(saldo)}</p>
          {saldo < 0 && (
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#FF0039] px-2.5 py-1 text-sm font-semibold text-white">
              <AlertTriangle className="size-4" aria-hidden /> Caixa negativo: as saídas passaram as entradas
            </p>
          )}
          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:max-w-md">
            <div className="rounded-xl bg-white/10 p-3 ring-1 ring-white/10">
              <p className="flex items-center gap-1.5 text-sm text-white/75"><ArrowDownLeft className="size-4 text-brand-green-light" aria-hidden /> Entrou em {monthName(thisMonth, { year: false }).slice(0, 3)}</p>
              <p className="mt-1 whitespace-nowrap text-lg font-bold tabular-nums text-brand-green-light">+&nbsp;{money(c.income)}</p>
              <p className="mt-0.5 text-xs text-white/60">Média 3 meses <span className="whitespace-nowrap tabular-nums">{money(report.avgIncome)}</span></p>
            </div>
            <div className="rounded-xl bg-white/10 p-3 ring-1 ring-white/10">
              <p className="flex items-center gap-1.5 text-sm text-white/75"><ArrowUpRight className="size-4 text-[#FF8FA3]" aria-hidden /> Saiu em {monthName(thisMonth, { year: false }).slice(0, 3)}</p>
              <p className="mt-1 whitespace-nowrap text-lg font-bold tabular-nums text-[#FF8FA3]">−&nbsp;{money(c.expenses)}</p>
              <p className="mt-0.5 text-xs text-white/60">Média 3 meses <span className="whitespace-nowrap tabular-nums">{money(report.avgExpenses)}</span></p>
            </div>
          </div>
          <Link href={`${base}/prestacao`} className="mt-4 inline-flex h-11 items-center gap-2 rounded-xl bg-white/15 px-4 text-base font-semibold ring-1 ring-white/15 transition-colors hover:bg-white/25">
            <FileText className="size-5" /> Prestação de contas <ChevronRight className="size-4 opacity-70" />
          </Link>
        </div>
      </section>

      {(toGenerate.length > 0 || fixas.length > 0 || prevToClose) && (
        <div className="grid gap-3 sm:grid-cols-2">
          {toGenerate.length > 0 && (
            <Link href={`${base}/cobrancas`} className="card-modern lift flex items-center gap-3 p-4">
              <Medal icon={CalendarPlus} tone="alerta" />
              <span className="flex-1 text-base">
                Gerar {toGenerate.length} cobrança{toGenerate.length > 1 ? 's' : ''} de {monthName(thisMonth, { year: false })}
                {mens !== null && <span className="text-muted-foreground"> · {money(mens)}</span>}
              </span>
              <ChevronRight className="size-5 text-muted-foreground" />
            </Link>
          )}
          {fixas.length > 0 && (
            <Link href={`${base}/caixa`} className="card-modern lift flex items-center gap-3 p-4">
              <Medal icon={Repeat} tone="alerta" />
              <span className="flex-1 text-base">
                {fixas.length} despesa{fixas.length > 1 ? 's' : ''} fixa{fixas.length > 1 ? 's' : ''} a lançar em {monthName(thisMonth, { year: false })}
              </span>
              <ChevronRight className="size-5 text-muted-foreground" />
            </Link>
          )}
          {prevToClose && (
            <Link href={`${base}/prestacao`} className="card-modern lift flex items-center gap-3 p-4">
              <Medal icon={Lock} tone="navy" />
              <span className="flex-1 text-base">Apresentar e fechar {monthName(prev, { year: false })}</span>
              <ChevronRight className="size-5 text-muted-foreground" />
            </Link>
          )}
        </div>
      )}

      {placar.paid + placar.open > 0 && (
        <Link href={`${base}/placar`} aria-label={`Placar de ${monthName(thisMonth, { year: false })}: ${placar.paid} adimplentes, ${placar.open} inadimplentes`} className="lift relative flex items-center gap-4 overflow-hidden rounded-2xl bg-[#0D0F26] p-4 text-[#EDEEF7] shadow-lg">
          <span aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_120%_at_15%_50%,rgba(0,200,83,0.2),transparent),radial-gradient(50%_120%_at_85%_50%,rgba(255,0,57,0.14),transparent)]" />
          <span className="relative grid size-11 shrink-0 place-items-center rounded-xl bg-[#FFC400]/15 text-[#FFC400]"><Trophy className="size-6" /></span>
          <span className="relative min-w-0 flex-1">
            <span className="block truncate font-heading text-[0.9375rem] font-bold">Placar de {monthName(thisMonth, { year: false })}</span>
            <span className="block truncate text-[0.75rem] text-[#A3A8CC]">Adimplentes × inadimplentes</span>
          </span>
          <span className="relative font-heading text-[2rem] font-extrabold tabular-nums leading-none"><span key={`p${placar.paid}`} className="goal-pop text-[#3DFF8E]">{placar.paid}</span><span className="mx-1 text-base text-[#4A4F7A]">×</span><span key={`o${placar.open}`} className="goal-pop text-[#FF5C7A]">{placar.open}</span></span>
          <ChevronRight className="relative size-5 text-[#A3A8CC]" />
        </Link>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Panel icon={Receipt} tone="gramado" title={`Mensalidades de ${monthName(thisMonth, { year: false })}`} action={<Link href={`${base}/cobrancas`} className="-my-2 inline-flex min-h-11 items-center px-1 text-sm font-semibold txt-gramado hover:underline">Ver todas</Link>}>
          <div className="flex items-end justify-between gap-3">
            <p className="font-heading text-2xl font-bold tabular-nums">
              {c.paidCount}<span className="text-lg text-muted-foreground"> de {c.paidCount + c.openCount} pagas</span>
            </p>
            <span className="text-base font-semibold tabular-nums">{pct}%</span>
          </div>
          <div className="mt-2 h-3 rounded-full bg-[#FFE5EA] dark:bg-debito/20" role="img" aria-label={`${pct}% pagas`}>
            <div className="h-3 rounded-full bg-brand-green" style={{ width: `${pct}%` }} />
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-base">
            <div>
              <dt className="text-sm text-muted-foreground">Recebido</dt>
              <dd className="font-semibold txt-gramado tabular-nums">{money(c.fees)}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Em aberto no mês</dt>
              <dd className="font-semibold txt-debito tabular-nums">{money(c.openAmount)}</dd>
            </div>
            {c.waivedCount > 0 && (
              <div className="col-span-2">
                <dt className="text-sm text-muted-foreground">Dispensados</dt>
                <dd className="text-base">{c.waivedByReason.map(w => `${w.count} ${w.label}`).join(' · ')}</dd>
              </div>
            )}
          </dl>
        </Panel>

        <Panel icon={HandCoins} tone="debito" title="Quem está devendo" action={openFees.length > 0 && <span className="text-base font-bold txt-debito tabular-nums">{money(openTotal)}</span>}>
          {openFees.length === 0 ? (
            <p className="text-base text-muted-foreground">Ninguém em aberto. Tudo em dia! ⚽</p>
          ) : (
            <ul className="divide-y">
              {Object.entries(
                openFees.reduce<Record<string, typeof openFees>>((acc, f) => {
                  ;(acc[f.member_id] ||= []).push(f)
                  return acc
                }, {}),
              )
                .slice(0, 6)
                .map(([mid, fs]) => (
                  <li key={mid}>
                    {/* fs vem do mês mais antigo para o mais novo */}
                    <DebtorButton id={mid} name={byId.get(mid)?.name || 'Jogador'} month={fs[0].reference_month} className="-mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-xl px-2 py-2.5 text-left hover:bg-muted/60">
                      <Avatar name={byId.get(mid)?.name || 'Jogador'} photo={byId.get(mid)?.photo_url} status="aberto" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-base font-medium">{byId.get(mid)?.name || 'Jogador'}</span>
                        <span className="text-sm text-muted-foreground">{fs.map(f => monthName(f.reference_month, { year: false }).slice(0, 3)).join(', ')}</span>
                      </span>
                      <Amount value={fs.reduce((s, f) => s + f.amount, 0)} className="text-base font-semibold txt-debito" />
                      <ChevronRight className="-ml-1 size-4 shrink-0 text-muted-foreground" aria-hidden />
                    </DebtorButton>
                  </li>
                ))}
            </ul>
          )}
          {new Set(openFees.map(f => f.member_id)).size > 6 && (
            <Link href={`${base}/cobrancas`} className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold txt-gramado hover:underline">
              Ver todos os {new Set(openFees.map(f => f.member_id)).size}
            </Link>
          )}
        </Panel>
      </div>

      {c.guestOpenCount > 0 && (
        <p className="text-sm text-muted-foreground">
          <Chip kind="aberto">{c.guestOpenCount} avulso{c.guestOpenCount > 1 ? 's' : ''} em aberto</Chip> em {monthName(thisMonth, { year: false })}, somando {money(c.guestOpenAmount)}.
          {' '}<Link href={`${base}/cobrancas?aba=avulsos`} className="font-semibold txt-gramado hover:underline">Ver avulsos</Link>
        </p>
      )}
      <Panel icon={TrendUp} tone="gramado" title="Saldo mês a mês">
        <BalanceChart ledger={ledger} month={thisMonth} />
      </Panel>

      <InstallHint />
    </div>
  )
}
