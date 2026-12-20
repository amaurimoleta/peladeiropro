// Regras financeiras puras (sem Supabase), usadas pelo app e pela prestação pública.

export type Month = string // 'YYYY-MM'

export type PriceKind = 'mensalidade' | 'avulso'

export interface PriceEntry {
  kind: PriceKind
  amount: number
  valid_from: Month
}

export type FeeStatus = 'pending' | 'paid' | 'overdue' | 'waived' | 'dm_leave'

export interface FeeRow {
  reference_month: Month
  amount: number
  status: FeeStatus
  waiver_reason?: string | null
  paid_at?: string | null
}

export interface GuestRow {
  match_date: string
  amount: number
  paid: boolean
}

export interface ExpenseRow {
  expense_date: string
  amount: number
  category: string
  custom_category?: string | null
  description?: string | null
}

export interface RevenueRow {
  revenue_date: string
  amount: number
  category?: string
  description?: string | null
}

export interface LedgerData {
  initial_balance: number
  fees: FeeRow[]
  guests: GuestRow[]
  expenses: ExpenseRow[]
  revenues: RevenueRow[]
}

// ── Categorias de despesa ──
// Os códigos são os aceitos pela tabela expenses (expenses_category_check).
export const EXPENSE_CATEGORY_LABELS: Record<string, string> = {
  court_rental: 'Quadra',
  goalkeeper: 'Goleiro',
  equipment: 'Material',
  drinks: 'Bebidas e confraternização',
  other: 'Outros',
}

export const MEMBER_TYPE_LABELS: Record<string, string> = {
  mensalista: 'Mensalista',
  avulso: 'Avulso',
  isento: 'Isento',
}

export const WAIVER_REASONS = ['DM', 'Afastado', 'Viagem', 'Outro'] as const
export type WaiverReason = (typeof WAIVER_REASONS)[number]

export const WAIVER_LABELS: Record<WaiverReason, string> = {
  DM: 'Departamento médico (DM)',
  Afastado: 'Afastado',
  Viagem: 'Viagem',
  Outro: 'Outro motivo',
}

/** Rótulo do motivo de uma mensalidade dispensada. */
export function waiverLabel(fee: Pick<FeeRow, 'status' | 'waiver_reason'>): string {
  if (fee.status === 'dm_leave') return WAIVER_LABELS.DM
  const r = (fee.waiver_reason || '').trim()
  if (!r) return 'Dispensado'
  if (r in WAIVER_LABELS) return WAIVER_LABELS[r as WaiverReason]
  return r
}

export function expenseCategoryLabel(e: Pick<ExpenseRow, 'category' | 'custom_category'>): string {
  if (e.custom_category) return e.custom_category
  return EXPENSE_CATEGORY_LABELS[e.category] || 'Outros'
}

// ── Meses ──
const MONTH_NAMES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
const MONTH_SHORT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

export function toMonth(d: Date): Month {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function addMonths(m: Month, n: number): Month {
  const [y, mo] = m.split('-').map(Number)
  const idx = y * 12 + (mo - 1) + n
  return `${Math.floor(idx / 12)}-${String((idx % 12) + 1).padStart(2, '0')}`
}

export function monthName(m: Month, opts: { capital?: boolean; year?: boolean } = {}): string {
  const [y, mo] = m.split('-').map(Number)
  let s = MONTH_NAMES[mo - 1]
  if (opts.capital) s = s[0].toUpperCase() + s.slice(1)
  return opts.year === false ? s : `${s} de ${y}`
}

export function monthShort(m: Month): string {
  const [y, mo] = m.split('-').map(Number)
  return `${MONTH_SHORT[mo - 1]}/${String(y).slice(2)}`
}

export function monthOfDate(date: string): Month {
  return date.slice(0, 7)
}

export function lastDayOfMonth(m: Month): string {
  const [y, mo] = m.split('-').map(Number)
  const d = new Date(y, mo, 0).getDate()
  return `${m}-${String(d).padStart(2, '0')}`
}

export function formatDateBR(date: string): string {
  const [y, m, d] = date.slice(0, 10).split('-')
  return `${d}/${m}/${y}`
}

// ── Dinheiro ──
export function money(n: number): string {
  return 'R$\u00A0' + (Math.round(n * 100) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export function signedMoney(n: number): string {
  return (n < 0 ? '−\u00A0' : '+\u00A0') + money(Math.abs(n))
}

// ── Histórico de valores ──
/** Valor vigente no mês: o registro de maior valid_from que não passa do mês. */
export function priceAt(prices: PriceEntry[], kind: PriceKind, m: Month): number | null {
  const list = prices
    .filter(p => p.kind === kind && p.valid_from <= m)
    .sort((a, b) => (a.valid_from < b.valid_from ? -1 : 1))
  return list.length ? Number(list[list.length - 1].amount) : null
}

/** Períodos de um tipo de valor, do mais recente ao mais antigo. */
export function pricePeriods(prices: PriceEntry[], kind: PriceKind, today: Month) {
  const list = prices
    .filter(p => p.kind === kind)
    .sort((a, b) => (a.valid_from < b.valid_from ? -1 : 1))
  return list
    .map((p, i) => {
      const next = list[i + 1]
      const until = next ? addMonths(next.valid_from, -1) : null
      const status: 'agendado' | 'vigente' | 'anterior' =
        p.valid_from > today ? 'agendado' : !next || next.valid_from > today ? 'vigente' : 'anterior'
      return { ...p, amount: Number(p.amount), until, status }
    })
    .reverse()
}

// ── Mês e prestação de contas ──
export interface MonthSummary {
  month: Month
  openingBalance: number
  fees: number
  guests: number
  otherIncome: number
  income: number
  expenses: number
  closingBalance: number
  expensesByCategory: { label: string; amount: number }[]
  expected: number
  paidCount: number
  openCount: number
  openAmount: number
  waivedCount: number
  waivedByReason: { label: string; count: number }[]
  guestCount: number
  guestOpenCount: number
  guestOpenAmount: number
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)

/** Resultado de um mês. Mensalidades contam pelo mês de referência (como no app atual). */
export function monthTotals(data: LedgerData, m: Month) {
  const fees = sum(data.fees.filter(f => f.status === 'paid' && f.reference_month === m).map(f => Number(f.amount)))
  const guests = sum(data.guests.filter(g => g.paid && monthOfDate(g.match_date) === m).map(g => Number(g.amount)))
  const otherIncome = sum(data.revenues.filter(r => monthOfDate(r.revenue_date) === m).map(r => Number(r.amount)))
  const expenses = sum(data.expenses.filter(e => monthOfDate(e.expense_date) === m).map(e => Number(e.amount)))
  return { fees, guests, otherIncome, income: fees + guests + otherIncome, expenses }
}

/** Saldo de caixa ao final do mês m. */
export function balanceUntil(data: LedgerData, m: Month): number {
  const fees = sum(data.fees.filter(f => f.status === 'paid' && f.reference_month <= m).map(f => Number(f.amount)))
  const guests = sum(data.guests.filter(g => g.paid && monthOfDate(g.match_date) <= m).map(g => Number(g.amount)))
  const rev = sum(data.revenues.filter(r => monthOfDate(r.revenue_date) <= m).map(r => Number(r.amount)))
  const exp = sum(data.expenses.filter(e => monthOfDate(e.expense_date) <= m).map(e => Number(e.amount)))
  return Number(data.initial_balance || 0) + fees + guests + rev - exp
}

export function summarizeMonth(data: LedgerData, m: Month): MonthSummary {
  const t = monthTotals(data, m)
  const openingBalance = balanceUntil(data, addMonths(m, -1))

  const byCat = new Map<string, number>()
  for (const e of data.expenses.filter(e => monthOfDate(e.expense_date) === m)) {
    const k = expenseCategoryLabel(e)
    byCat.set(k, (byCat.get(k) || 0) + Number(e.amount))
  }
  const expensesByCategory = [...byCat.entries()].map(([label, amount]) => ({ label, amount })).sort((a, b) => b.amount - a.amount)

  const monthFees = data.fees.filter(f => f.reference_month === m)
  const paid = monthFees.filter(f => f.status === 'paid')
  const open = monthFees.filter(f => f.status === 'pending' || f.status === 'overdue')
  const waived = monthFees.filter(f => f.status === 'waived' || f.status === 'dm_leave')
  const byReason = new Map<string, number>()
  for (const f of waived) {
    const k = waiverLabel(f)
    byReason.set(k, (byReason.get(k) || 0) + 1)
  }
  const monthGuests = data.guests.filter(g => monthOfDate(g.match_date) === m)
  const guestOpen = monthGuests.filter(g => !g.paid)

  return {
    month: m,
    openingBalance,
    ...t,
    closingBalance: openingBalance + t.income - t.expenses,
    expensesByCategory,
    expected: sum([...paid, ...open].map(f => Number(f.amount))),
    paidCount: paid.length,
    openCount: open.length,
    openAmount: sum(open.map(f => Number(f.amount))),
    waivedCount: waived.length,
    waivedByReason: [...byReason.entries()].map(([label, count]) => ({ label, count })),
    guestCount: monthGuests.length,
    guestOpenCount: guestOpen.length,
    guestOpenAmount: sum(guestOpen.map(g => Number(g.amount))),
  }
}

export interface Report {
  current: MonthSummary
  lastMonths: MonthSummary[] // do mais antigo ao mais recente, terminando no mês escolhido
  avgIncome: number
  avgExpenses: number
}

/** Prestação de contas do mês, com os últimos meses e as médias mensais do período mostrado. */
export function buildReport(data: LedgerData, m: Month, months = 3): Report {
  const lastMonths = Array.from({ length: months }, (_, i) => summarizeMonth(data, addMonths(m, i - (months - 1))))
  return {
    current: lastMonths[lastMonths.length - 1],
    lastMonths,
    avgIncome: sum(lastMonths.map(s => s.income)) / months,
    avgExpenses: sum(lastMonths.map(s => s.expenses)) / months,
  }
}

/** Texto curto para colar no grupo de WhatsApp. Sem nomes de jogadores. */
export function reportToWhatsApp(groupName: string, r: Report, link?: string): string {
  const c = r.current
  const lines = [
    `*${groupName} · Prestação de contas*`,
    `_${monthName(c.month, { capital: true })}_`,
    '',
    `Saldo anterior: ${money(c.openingBalance)}`,
    `➕ Entradas: ${money(c.income)}`,
    `   Mensalidades: ${money(c.fees)}`,
    `   Avulsos: ${money(c.guests)}`,
  ]
  if (c.otherIncome) lines.push(`   Outras entradas: ${money(c.otherIncome)}`)
  lines.push(`➖ Saídas: ${money(c.expenses)}`)
  for (const e of c.expensesByCategory) lines.push(`   ${e.label}: ${money(e.amount)}`)
  lines.push(
    `*Saldo final: ${money(c.closingBalance)}*`,
    '',
    `Mensalidades: ${c.paidCount} pagas · ${c.openCount} em aberto${c.waivedCount ? ` · ${c.waivedCount} dispensadas` : ''}`,
    `Média mensal (${r.lastMonths.length} meses): entradas ${money(r.avgIncome)} · saídas ${money(r.avgExpenses)}`,
  )
  if (link) lines.push('', `Detalhes: ${link}`)
  // Texto para colar no WhatsApp: espaço comum, não o espaço fixo usado na tela.
  return lines.join('\n').replace(/\u00A0/g, ' ')
}

export interface YearReport {
  year: string
  months: MonthSummary[] // só os meses já vividos do ano (até o mês atual)
  openingBalance: number
  closingBalance: number
  fees: number
  guests: number
  otherIncome: number
  income: number
  expenses: number
  avgIncome: number
  avgExpenses: number
  expensesByCategory: { label: string; amount: number }[]
  paidCount: number
  openCount: number
  openAmount: number
  waivedCount: number
}

/** Fechamento do ano: de janeiro (ou do primeiro mês com movimento) até dezembro, ou até o mês atual se o ano não acabou. */
export function buildYear(data: LedgerData, year: string, today: Month): YearReport {
  const last = today.slice(0, 4) === year ? today : `${year}-12`
  const count = Number(last.slice(5, 7))
  const all = Array.from({ length: count }, (_, i) => summarizeMonth(data, `${year}-${String(i + 1).padStart(2, '0')}`))
  // Grupo que começou no meio do ano: os meses vazios antes do início não entram nas médias
  const first = all.findIndex(m => m.income || m.expenses || m.paidCount || m.openCount || m.waivedCount)
  const months = first > 0 ? all.slice(first) : all
  const tot = (k: 'fees' | 'guests' | 'otherIncome' | 'income' | 'expenses') => sum(months.map(m => m[k]))
  const byCat = new Map<string, number>()
  for (const m of months) for (const e of m.expensesByCategory) byCat.set(e.label, (byCat.get(e.label) || 0) + e.amount)
  const income = tot('income')
  const expenses = tot('expenses')
  return {
    year,
    months,
    openingBalance: months[0].openingBalance,
    closingBalance: months[months.length - 1].closingBalance,
    fees: tot('fees'),
    guests: tot('guests'),
    otherIncome: tot('otherIncome'),
    income,
    expenses,
    avgIncome: income / months.length,
    avgExpenses: expenses / months.length,
    expensesByCategory: [...byCat.entries()].map(([label, amount]) => ({ label, amount })).sort((a, b) => b.amount - a.amount),
    paidCount: sum(months.map(m => m.paidCount)),
    openCount: sum(months.map(m => m.openCount)),
    openAmount: sum(months.map(m => m.openAmount)),
    waivedCount: sum(months.map(m => m.waivedCount)),
  }
}

/** Texto do fechamento do ano para o WhatsApp. Sem nomes de jogadores. */
export function yearToWhatsApp(groupName: string, y: YearReport): string {
  const n = y.months.length
  const lines = [
    `*${groupName} · Relatório de ${y.year}*`,
    n < 12 ? `_${monthName(y.months[0].month, { capital: true, year: false })} a ${monthName(y.months[n - 1].month, { year: false })}_` : '_Ano completo_',
    '',
    `Saldo em 1º de janeiro: ${money(y.openingBalance)}`,
    `➕ Entradas: ${money(y.income)} (média de ${money(y.avgIncome)}/mês)`,
    `   Mensalidades: ${money(y.fees)}`,
    `   Avulsos: ${money(y.guests)}`,
  ]
  if (y.otherIncome) lines.push(`   Outras entradas: ${money(y.otherIncome)}`)
  lines.push(`➖ Saídas: ${money(y.expenses)} (média de ${money(y.avgExpenses)}/mês)`)
  for (const e of y.expensesByCategory) lines.push(`   ${e.label}: ${money(e.amount)}`)
  lines.push(`*Saldo final: ${money(y.closingBalance)}*`, '', `Mensalidades: ${y.paidCount} pagas · ${y.openCount} em aberto${y.waivedCount ? ` · ${y.waivedCount} dispensadas` : ''}`)
  return lines.join('\n').replace(/\u00A0/g, ' ')
}
