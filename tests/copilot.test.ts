import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseCommand, type CopilotContext } from '../src/lib/copilot/parse.ts'
import { priceAt, buildReport, buildYear, yearToWhatsApp, pricePeriods, reportToWhatsApp } from '../src/lib/finance/core.ts'

const ctx: CopilotContext = {
  today: '2026-12-17',
  groupName: 'Futebol de Domingo',
  members: [
    { id: 'm1', name: 'Marcos Silva', member_type: 'mensalista', joined_at: '2026-01-01' },
    { id: 'm2', name: 'Eduardo Lima', member_type: 'mensalista', joined_at: '2026-01-01' },
    { id: 'm3', name: 'Pedro Alves', member_type: 'avulso' },
    { id: 'm4', name: 'João Batista', member_type: 'isento' },
    { id: 'm5', name: 'Rafael Costa', member_type: 'mensalista', joined_at: '2026-01-01' },
    { id: 'm6', name: 'Rafael Souza', member_type: 'mensalista', joined_at: '2026-01-01' },
  ],
  fees: [
    { id: 'f1', member_id: 'm1', reference_month: '2026-11', status: 'pending' },
    { id: 'f2', member_id: 'm1', reference_month: '2026-12', status: 'pending' },
    { id: 'f3', member_id: 'm2', reference_month: '2026-12', status: 'paid', paid_at: '2026-12-05T12:00:00Z' },
  ],
  prices: [
    { kind: 'mensalidade', amount: 70, valid_from: '2000-01' },
    { kind: 'mensalidade', amount: 85, valid_from: '2026-11' },
    { kind: 'avulso', amount: 25, valid_from: '2000-01' },
  ],
  customCategories: [{ id: 'c1', name: 'Arbitragem' }],
}

const ok = (txt: string) => {
  const r = parseCommand(txt, ctx)
  if (!r.ok) throw new Error(txt + ' => ' + r.error)
  return r.intent as unknown as Record<string, unknown>
}
const fail = (txt: string) => {
  const r = parseCommand(txt, ctx)
  assert.equal(r.ok, false, txt)
  return (r as { error: string }).error
}

test('pagamento com mês e data (Marcos não vira março)', () => {
  const i = ok('Marcos pagou novembro dia 25/12')
  assert.equal(i.type, 'fee_payment'); assert.equal(i.month, '2026-11'); assert.equal(i.date, '2026-12-25'.replace('25', '25'))
  assert.equal(i.feeId, 'f1'); assert.equal(i.amount, 85)
})
test('data por extenso', () => {
  const i = ok('Marcos pagou a mensalidade de novembro dia 10 de dezembro')
  assert.equal(i.month, '2026-11'); assert.equal(i.date, '2026-12-10'); assert.equal(i.amount, 85)
})
test('sem mês pega a mais antiga em aberto; ontem', () => {
  const i = ok('marcos pagou ontem')
  assert.equal(i.month, '2026-11'); assert.equal(i.date, '2026-12-16')
})
test('valor informado', () => {
  const i = ok('Marcos pagou 80 reais de dezembro hoje')
  assert.equal(i.month, '2026-12'); assert.equal(i.amount, 80); assert.equal(i.date, '2026-12-17')
})
test('mês já pago', () => { assert.match(fail('Eduardo pagou dezembro'), /já consta paga/) })
test('isento e avulso', () => {
  assert.match(fail('João pagou dezembro'), /isento/)
  assert.match(fail('Pedro pagou dezembro'), /avulso/)
})
test('nome ambíguo', () => { assert.match(fail('Rafael pagou dezembro'), /mais de um/) })
test('nome completo resolve ambiguidade', () => { assert.equal(ok('Rafael Souza pagou dezembro').memberId, 'm6') })
test('mês não gerado cria a mensalidade', () => {
  const i = ok('Rafael Souza pagou outubro dia 3/10')
  assert.equal(i.feeId, null); assert.equal(i.month, '2026-10'); assert.equal(i.amount, 70)
})
test('jogador inexistente', () => { assert.match(fail('Zé Ninguém pagou dezembro'), /Não achei/) })
test('despesa com categoria', () => {
  const i = ok('gastei 350 com o aluguel do campo dia 14/12')
  assert.equal(i.type, 'expense'); assert.equal(i.amount, 350); assert.equal(i.category, 'court_rental'); assert.equal(i.date, '2026-12-14')
  assert.equal(ok('paguei 200 ao goleiro').category, 'goalkeeper')
  assert.equal(ok('comprei 2 bolas por R$ 180').category, 'equipment')
  assert.equal(ok('paguei 120 de arbitragem').customCategoryId, 'c1')
})
test('despesa sem valor', () => { assert.match(fail('paguei o goleiro'), /valor/) })
test('dispensa', () => {
  const i = ok('Eduardo está no DM em janeiro')
  assert.equal(i.type, 'waive'); assert.equal(i.reason, 'DM'); assert.deepEqual(i.months, ['2027-01'])
  const j = ok('Marcos afastado novembro e dezembro')
  assert.deepEqual(j.months, ['2026-11', '2026-12']); assert.deepEqual(j.feeIds, ['f1', 'f2']); assert.equal(j.reason, 'Afastado')
  assert.match(fail('Eduardo viajou em dezembro'), /já pagou/)
})
test('novo valor', () => {
  const i = ok('Mensalidade passa para 90 a partir de janeiro')
  assert.equal(i.type, 'price'); assert.equal(i.amount, 90); assert.equal(i.from, '2027-01'); assert.equal(i.previous, 85)
  const j = ok('avulso sobe para 30')
  assert.equal(j.kind, 'avulso'); assert.equal(j.from, '2027-01')
})
test('avulso do dia', () => {
  const i = ok('Pedro jogou de avulso hoje e pagou 30')
  assert.equal(i.type, 'guest'); assert.equal(i.memberId, 'm3'); assert.equal(i.amount, 30); assert.equal(i.paid, true)
  const j = ok('Tiago Rocha jogou de avulso domingo e ficou devendo')
  assert.equal(j.memberId, null); assert.equal(j.name, 'Tiago Rocha'); assert.equal(j.amount, 25); assert.equal(j.paid, false)
})
test('novo jogador e conversão', () => {
  const i = ok('adiciona Lucas Prado como mensalista a partir de janeiro')
  assert.equal(i.type, 'add_member'); assert.equal(i.name, 'Lucas Prado'); assert.equal(i.start, '2027-01')
  assert.equal(ok('cadastra Bruno Dias como goleiro').memberType, 'isento')
  assert.match(fail('adiciona Lucas'), /sobrenome/)
  const c = ok('Pedro passou a mensalista')
  assert.equal(c.type, 'convert'); assert.equal(c.start, '2027-01')
})

test('histórico de valores', () => {
  assert.equal(priceAt(ctx.prices, 'mensalidade', '2026-10'), 70)
  assert.equal(priceAt(ctx.prices, 'mensalidade', '2026-11'), 85)
  const per = pricePeriods([...ctx.prices, { kind: 'mensalidade', amount: 90, valid_from: '2027-01' }], 'mensalidade', '2026-12')
  assert.deepEqual(per.map(p => p.status), ['agendado', 'vigente', 'anterior'])
  assert.equal(per[1].until, '2026-12')
})

test('prestação de contas', () => {
  const data = {
    initial_balance: 100,
    fees: [
      { reference_month: '2026-11', amount: 85, status: 'paid' as const },
      { reference_month: '2026-12', amount: 85, status: 'paid' as const },
      { reference_month: '2026-12', amount: 85, status: 'pending' as const },
      { reference_month: '2026-12', amount: 0, status: 'dm_leave' as const },
      { reference_month: '2026-12', amount: 0, status: 'waived' as const, waiver_reason: 'Viagem' },
    ],
    guests: [{ match_date: '2026-12-07', amount: 25, paid: true }, { match_date: '2026-12-14', amount: 25, paid: false }],
    expenses: [
      { expense_date: '2026-12-01', amount: 100, category: 'court_rental' },
      { expense_date: '2026-11-01', amount: 50, category: 'goalkeeper' },
      { expense_date: '2026-12-02', amount: 30, category: 'other', custom_category: 'Arbitragem' },
    ],
    revenues: [{ revenue_date: '2026-12-10', amount: 40 }],
  }
  const r = buildReport(data, '2026-12')
  const c = r.current
  assert.equal(c.openingBalance, 100 + 85 - 50)
  assert.equal(c.income, 85 + 25 + 40)
  assert.equal(c.expenses, 130)
  assert.equal(c.closingBalance, 135 + 150 - 130)
  assert.equal(c.paidCount, 1); assert.equal(c.openCount, 1); assert.equal(c.waivedCount, 2)
  assert.deepEqual(c.expensesByCategory.map(e => e.label), ['Quadra', 'Arbitragem'])
  assert.equal(r.lastMonths.length, 3)
  assert.equal(Math.round(r.avgExpenses * 100) / 100, 60)
  const w = reportToWhatsApp('Futebol de Domingo', r)
  assert.match(w, /Saldo final: R\$ 155,00/)
  assert.doesNotMatch(w, /Marcos/)

  // Ano: de janeiro até o mês atual
  const y = buildYear(data, '2026', '2026-12')
  assert.equal(y.months.length, 2) // começa no primeiro mês com movimento (novembro)
  assert.equal(y.openingBalance, 100)
  assert.equal(y.income, 85 + 85 + 25 + 40)
  assert.equal(y.expenses, 180)
  assert.equal(y.closingBalance, 100 + 235 - 180)
  assert.equal(y.avgExpenses, 90)
  assert.deepEqual(y.expensesByCategory.map(e => e.label), ['Quadra', 'Goleiro', 'Arbitragem'])
  assert.equal(buildYear(data, '2026', '2026-11').months.length, 1)
  assert.match(yearToWhatsApp('Futebol de Domingo', y), /Saldo final: R\$ 155,00/)
})

test('vários jogadores pagam numa frase', () => {
  const i = ok('Marcos, Rafael Costa e Rafael Souza pagaram dezembro') as { type: string; items: { memberId: string; month: string; feeId: string | null; amount: number }[] }
  assert.equal(i.type, 'fee_batch')
  assert.deepEqual(i.items.map(x => x.memberId), ['m1', 'm5', 'm6'])
  assert.ok(i.items.every(x => x.month === '2026-12' && x.amount === 85))
  assert.equal(i.items[0].feeId, 'f2')
})

test('lote recusa quem já pagou e nome ambíguo', () => {
  assert.match(fail('Marcos e Eduardo pagaram dezembro'), /Eduardo Lima já pagou/)
  assert.match(fail('Marcos e Rafael pagaram dezembro'), /mais de um/)
})

test('nome com "e" não vira lote de jogadores: vira os dois meses do mesmo jogador', () => {
  const i = ok('Marcos pagou novembro e dezembro') as { type: string; items: { memberId: string; month: string; amount: number }[] }
  assert.equal(i.type, 'fee_batch')
  assert.deepEqual(i.items.map(x => [x.memberId, x.month, x.amount]), [['m1', '2026-11', 85], ['m1', '2026-12', 85]])
})

test('ditado: números por extenso e valor dividido entre os meses', () => {
  assert.equal(ok('Paguei duzentos reais pro goleiro hoje').amount, 200)
  assert.equal(ok('Gastei mil e duzentos com o campo hoje').amount, 1200)
  assert.equal(ok('Marcos pagou novembro dia vinte e cinco').date, '2026-11-25')
  assert.equal(ok('Marcos pagou oitenta e cinco de novembro').amount, 85)
  const b = ok('Marcos pagou cento e cinquenta de novembro e dezembro') as { items: { amount: number }[] }
  assert.deepEqual(b.items.map(x => x.amount), [75, 75])
  assert.equal(ok('Comprei uma bola por 180 reais').amount, 180)
})
