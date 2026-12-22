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

// ── Placar do mês e ranking dos pagadores ──
// Pontos por mensalidade, pela data de pagamento informada no lançamento (paid_at), nunca pela data em que foi lançada:
// paga até o vencimento = 3; paga com até 10 dias de atraso = 1; depois disso = 0.
export const SCORE_ON_TIME = 3
export const SCORE_LATE = 1
export const SCORE_LATE_DAYS = 10

export interface ScoreFee {
  member_id: string
  reference_month: Month
  due_date: string
  status: FeeStatus
  paid_at: string | null
}

export interface ScoreMember {
  id: string
  name: string
}

const spDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' })

/** Data do pagamento (AAAA-MM-DD) no horário de Brasília. */
export function paidDate(paidAt: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(paidAt)) return paidAt
  return spDate.format(new Date(paidAt))
}

function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / 86400000)
}

/** Dias de atraso do pagamento (0 quando pago até o vencimento). */
export function daysLate(fee: Pick<ScoreFee, 'due_date' | 'paid_at'>): number {
  if (!fee.paid_at) return 0
  return Math.max(0, daysBetween(fee.due_date.slice(0, 10), paidDate(fee.paid_at)))
}

export function feePoints(fee: Pick<ScoreFee, 'status' | 'due_date' | 'paid_at'>): number {
  if (fee.status !== 'paid' || !fee.paid_at) return 0
  const late = daysLate(fee)
  if (late === 0) return SCORE_ON_TIME
  return late <= SCORE_LATE_DAYS ? SCORE_LATE : 0
}

export type PlayKind = 'em_dia' | 'atrasado' | 'muito_atrasado'
export interface MatchPlay { member_id: string; name: string; date: string; kind: PlayKind; days_late: number }
export interface MatchResult {
  month: Month
  /** 1º tempo até o vencimento; 2º tempo depois dele; encerrado depois do fim do mês seguinte. */
  phase: '1t' | '2t' | 'fim'
  paid: number
  open: number
  waived: number
  /** Pendentes ainda dentro do prazo (só no 1º tempo). */
  notDue: number
  paidAmount: number
  openAmount: number
  plays: MatchPlay[]
  debtors: { member_id: string; name: string; amount: number; days_late: number }[]
}

/** Placar de um mês: adimplentes (pagaram) × inadimplentes (venceu e não pagou). */
export function buildMatch(fees: (ScoreFee & { amount: number })[], members: ScoreMember[], month: Month, today: string): MatchResult {
  const names = new Map(members.map(m => [m.id, m.name]))
  const list = fees.filter(f => f.reference_month === month && names.has(f.member_id))
  const due = list.map(f => f.due_date.slice(0, 10)).sort()[0] || `${month}-10`
  const phase: MatchResult['phase'] = today <= due ? '1t' : today > lastDayOfMonth(addMonths(month, 1)) ? 'fim' : '2t'
  const r: MatchResult = { month, phase, paid: 0, open: 0, waived: 0, notDue: 0, paidAmount: 0, openAmount: 0, plays: [], debtors: [] }
  for (const f of list) {
    const name = names.get(f.member_id)!
    const amount = Number((f as { amount: number }).amount) || 0
    if (f.status === 'paid') {
      r.paid++; r.paidAmount += amount
      if (f.paid_at) {
        const late = daysLate(f)
        r.plays.push({ member_id: f.member_id, name, date: paidDate(f.paid_at), days_late: late, kind: late === 0 ? 'em_dia' : late <= SCORE_LATE_DAYS ? 'atrasado' : 'muito_atrasado' })
      }
    } else if (f.status === 'waived' || f.status === 'dm_leave') r.waived++
    else if (f.due_date.slice(0, 10) >= today) r.notDue++
    else {
      r.open++; r.openAmount += amount
      r.debtors.push({ member_id: f.member_id, name, amount, days_late: daysBetween(f.due_date.slice(0, 10), today) })
    }
  }
  r.plays.sort((a, b) => b.date.localeCompare(a.date) || a.name.localeCompare(b.name, 'pt-BR'))
  r.debtors.sort((a, b) => b.days_late - a.days_late || a.name.localeCompare(b.name, 'pt-BR'))
  return r
}

export interface RankingRow {
  member_id: string
  name: string
  points: number
  onTime: number
  late: number
  veryLate: number
  open: number
  /** Meses seguidos pagos em dia, contando do mais recente com vencimento já passado. */
  streak: number
  /** Soma dos dias pagos antes do vencimento (desempate: quem paga mais cedo fica na frente). */
  earlyDays: number
  /** Nota justa de 40 a 99 (ver fairRating). */
  rating: number
  /** Meses que contam na nota (vencidos ou pagos, sem dispensas). */
  months: number
  /** Meses de casa no período, contando os dispensados (DM, viagem, afastado). */
  tenure: number
  position: number
}

/** Meses entre a referência e hoje (0 = mês atual). */
function monthsAgo(ref: Month, today: string): number {
  const [y, m] = ref.split('-').map(Number)
  const [ty, tm] = today.slice(0, 7).split('-').map(Number)
  return (ty - y) * 12 + (tm - m)
}

export const RATING_RECENT_MONTHS = 12
export const RATING_OLD_WEIGHT = 0.5
export const RATING_TENURE_STEP = 6
export const RATING_TENURE_MAX = 4
export const RATING_W_PUNCTUAL = 0.6
export const RATING_W_PRESENCE = 0.3
export const RATING_W_EARLY = 0.1
export const RATING_EARLY_CAP = 10
export const GOLD_MIN_MONTHS = 6

/**
 * Nota justa, de 40 a 99:
 * - cada mês vale 1 (em dia), 1/3 (até 10 dias) ou 0 (depois disso ou em aberto);
 * - dispensas (DM, viagem, afastado) não entram: não ajudam nem atrapalham;
 * - aproveitamento = média ponderada; os últimos 12 meses pesam 1 e os mais antigos 0,5,
 *   para um erro antigo não marcar o veterano para sempre;
 * - nota = 40 + 55 × aproveitamento + bônus de casa (+1 a cada 6 meses no grupo, até +4).
 */
export function fairRating(list: ScoreFee[], today: string): { rating: number; months: number; tenure: number } {
  const tenure = list.filter(f => f.status === 'paid' || f.due_date.slice(0, 10) < today).length
  const counted = list.filter(f => f.status !== 'waived' && f.status !== 'dm_leave' && (f.status === 'paid' || f.due_date.slice(0, 10) < today))
  if (!counted.length) return { rating: 0, months: 0, tenure }
  // Pontualidade: a regra do placar (em dia, até 10 dias, depois disso), com meses antigos pesando menos.
  let num = 0, den = 0
  for (const f of counted) {
    const w = monthsAgo(f.reference_month, today) < RATING_RECENT_MONTHS ? 1 : RATING_OLD_WEIGHT
    num += w * (feePoints(f) / SCORE_ON_TIME)
    den += w
  }
  // Presença: meses pagos sobre os meses no grupo. DM/afastamento não gera dívida, mas conta como mês não pago.
  const dm = list.filter(f => f.status === 'dm_leave' && f.due_date.slice(0, 10) < today).length
  const paid = counted.filter(f => f.status === 'paid' && f.paid_at).length
  const presence = paid / (counted.length + dm)
  // Antecedência: quem paga antes do vencimento ganha um pouco mais (até 10 dias).
  let early = 0
  for (const f of counted) {
    if (f.status === 'paid' && f.paid_at && feePoints(f) === SCORE_ON_TIME) early += Math.min(RATING_EARLY_CAP, daysBetween(paidDate(f.paid_at), f.due_date.slice(0, 10))) / RATING_EARLY_CAP
  }
  const score = RATING_W_PUNCTUAL * (num / den) + RATING_W_PRESENCE * presence + RATING_W_EARLY * (early / counted.length)
  const bonus = Math.min(RATING_TENURE_MAX, Math.floor(tenure / RATING_TENURE_STEP))
  return { rating: Math.min(99, Math.round(40 + 55 * score + bonus)), months: counted.length, tenure }
}

/** Ranking dos pagadores. year = 'AAAA' para o ano; null para todos os meses. */
export function buildRanking(fees: ScoreFee[], members: ScoreMember[], year: string | null, today: string): RankingRow[] {
  const byMember = new Map<string, ScoreFee[]>()
  for (const f of fees) {
    if (year && !f.reference_month.startsWith(year)) continue
    if (!byMember.has(f.member_id)) byMember.set(f.member_id, [])
    byMember.get(f.member_id)!.push(f)
  }
  const rows: RankingRow[] = members.map(m => {
    const list = (byMember.get(m.id) || []).filter(f => f.status !== 'waived' && f.status !== 'dm_leave').sort((a, b) => a.reference_month.localeCompare(b.reference_month))
    const fr = fairRating(byMember.get(m.id) || [], today)
    const row: RankingRow = { member_id: m.id, name: m.name, points: 0, onTime: 0, late: 0, veryLate: 0, open: 0, streak: 0, earlyDays: 0, rating: fr.rating, months: fr.months, tenure: fr.tenure, position: 0 }
    for (const f of list) {
      if (f.status === 'paid' && f.paid_at) {
        const p = feePoints(f)
        row.points += p
        if (p === SCORE_ON_TIME) { row.onTime++; row.earlyDays += Math.max(0, daysBetween(paidDate(f.paid_at), f.due_date.slice(0, 10))) }
        else if (p === SCORE_LATE) row.late++
        else row.veryLate++
      } else if (f.due_date.slice(0, 10) < today) row.open++
    }
    for (let i = list.length - 1; i >= 0; i--) {
      const f = list[i]
      if (f.status !== 'paid' && f.due_date.slice(0, 10) >= today) continue // ainda não venceu: não quebra a sequência
      if (feePoints(f) === SCORE_ON_TIME) row.streak++
      else break
    }
    return row
  })
  const tie = (a: RankingRow, b: RankingRow) => b.rating - a.rating || b.points - a.points || b.onTime - a.onTime || a.open - b.open || b.streak - a.streak || b.earlyDays - a.earlyDays
  rows.sort((a, b) => tie(a, b) || a.name.localeCompare(b.name, 'pt-BR'))
  rows.forEach((r, i) => {
    const prev = rows[i - 1]
    r.position = prev && tie(prev, r) === 0 ? prev.position : i + 1
  })
  return rows
}

// ── Atributos do card (estilo futebol, ligados aos pagamentos do grupo) ──
// Cada um é uma taxa de 0 a 1; o card mostra 30 + 69 × taxa.
// "Meses que contam": vencidos ou pagos, sem DM, viagem e dispensa (esses só entram no FÍS).
export interface CardAttr { k: 'RIT' | 'FIN' | 'PAS' | 'DRI' | 'DEF' | 'FÍS'; label: string; v: string; rate: number }

export function cardAttributes(list: (ScoreFee & { amount?: number })[], today: string): CardAttr[] {
  const counted = list.filter(f => f.status !== 'waived' && f.status !== 'dm_leave' && (f.status === 'paid' || f.due_date.slice(0, 10) < today))
  const dm = list.filter(f => f.status === 'dm_leave' && f.due_date.slice(0, 10) < today).length
  const n = counted.length
  const paidOf = (f: ScoreFee) => f.status === 'paid' && !!f.paid_at
  const lateDays = (f: ScoreFee) => paidOf(f) ? daysBetween(f.due_date.slice(0, 10), paidDate(f.paid_at!)) : daysBetween(f.due_date.slice(0, 10), today)
  const paid = counted.filter(paidOf)
  const onTime = paid.filter(f => lateDays(f) <= 0)
  const early = onTime.reduce((s, f) => s + Math.min(10, -lateDays(f)), 0)
  const ahead = paid.filter(f => paidDate(f.paid_at!) < `${f.reference_month}-01`)
  const late = counted.filter(f => lateDays(f) > 0)
  const avgLate = late.length ? late.reduce((s, f) => s + lateDays(f), 0) / late.length : 0
  const open = counted.filter(f => !paidOf(f))
  const longLate = late.filter(f => lateDays(f) > SCORE_LATE_DAYS).length
  const owed = open.reduce((s, f) => s + (f.amount ?? 0), 0)
  const r = (x: number) => Math.max(0, Math.min(1, x))
  const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0)
  return [
    { k: 'RIT', label: 'Ritmo · paga antes do vencimento', v: `${onTime.length ? Math.round(early / onTime.length) : 0}d antes`, rate: n ? r(early / 10 / n) : 0 },
    { k: 'FIN', label: 'Finalização · meses em dia', v: `${pct(onTime.length, n)}%`, rate: n ? r(onTime.length / n) : 0 },
    { k: 'PAS', label: 'Passe · meses adiantados', v: `${ahead.length} de ${n}`, rate: n ? r(ahead.length / n) : 0 },
    { k: 'DRI', label: 'Drible · dias para quitar um atraso', v: late.length ? `${Math.round(avgLate)}d` : 'sem atraso', rate: n ? (late.length ? r(1 - Math.max(0, avgLate - 2) / 28) : 1) : 0 },
    { k: 'DEF', label: 'Defesa · em aberto e atrasos longos', v: owed ? money(owed).replace(',00', '') : open.length ? `${open.length} em aberto` : longLate ? `${longLate} atraso${longLate > 1 ? 's' : ''} longo${longLate > 1 ? 's' : ''}` : 'em dia', rate: n ? r(1 - 0.25 * open.length - 0.1 * longLate) : 0 },
    { k: 'FÍS', label: 'Físico · presença (DM conta como ausência)', v: `${paid.length} de ${n + dm}`, rate: n + dm ? r(paid.length / (n + dm)) : 0 },
  ]
}
