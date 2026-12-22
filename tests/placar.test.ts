import { test } from 'node:test'
import assert from 'node:assert/strict'
import { feePoints, daysLate, paidDate, buildMatch, buildRanking, fairRating, cardAttributes, type ScoreFee } from '../src/lib/finance/core.ts'

const f = (member_id: string, m: string, status: ScoreFee['status'], paid?: string): ScoreFee & { amount: number } =>
  ({ member_id, reference_month: m, due_date: `${m}-10`, status, paid_at: paid ? new Date(paid + 'T12:00:00-03:00').toISOString() : null, amount: 85 })

test('pontos: em dia 3, até 10 dias de atraso 1, depois 0', () => {
  assert.equal(feePoints(f('a', '2026-11', 'paid', '2026-11-10')), 3)
  assert.equal(feePoints(f('a', '2026-11', 'paid', '2026-11-02')), 3)
  assert.equal(feePoints(f('a', '2026-11', 'paid', '2026-11-11')), 1)
  assert.equal(feePoints(f('a', '2026-11', 'paid', '2026-11-20')), 1)
  assert.equal(feePoints(f('a', '2026-11', 'paid', '2026-11-21')), 0)
  assert.equal(feePoints(f('a', '2026-11', 'overdue')), 0)
  assert.equal(daysLate(f('a', '2026-11', 'paid', '2026-11-21')), 11)
})

test('usa a data de pagamento informada, no horário de Brasília', () => {
  // 23h de 10/11 em Brasília = 02h de 11/11 em UTC: ainda conta como em dia
  const fee = { status: 'paid' as const, due_date: '2026-11-10', paid_at: '2026-11-11T02:00:00Z' }
  assert.equal(paidDate(fee.paid_at), '2026-11-10')
  assert.equal(feePoints(fee), 3)
})

test('placar do mês e ranking', () => {
  const members = [{ id: 'a', name: 'Ana' }, { id: 'b', name: 'Bia' }, { id: 'c', name: 'Caio' }, { id: 'd', name: 'Duda' }]
  const fees = [
    f('a', '2026-11', 'paid', '2026-11-05'), f('a', '2026-12', 'paid', '2026-12-09'),
    f('b', '2026-11', 'paid', '2026-11-15'), f('b', '2026-12', 'overdue'),
    f('c', '2026-11', 'paid', '2026-12-01'), f('c', '2026-12', 'paid', '2026-12-10'),
    f('d', '2026-11', 'waived'), f('d', '2026-12', 'pending'),
  ]
  const m = buildMatch(fees, members, '2026-12', '2026-12-20')
  assert.equal(m.phase, '2t')
  assert.equal(m.paid, 2); assert.equal(m.open, 2); assert.equal(m.waived, 0)
  assert.equal(m.openAmount, 170)
  const r = buildRanking(fees, members, '2026', '2026-12-20')
  assert.deepEqual(r.map(x => [x.name, x.points, x.position]), [['Ana', 6, 1], ['Caio', 3, 2], ['Bia', 1, 3], ['Duda', 0, 4]])
  assert.equal(r[0].streak, 2)
  assert.equal(r[1].veryLate, 1)
})

test('desempate: quem paga mais cedo fica na frente', () => {
  const members = [{ id: 'a', name: 'Ana' }, { id: 'b', name: 'Bia' }]
  const fees = [f('a', '2026-11', 'paid', '2026-11-09'), f('b', '2026-11', 'paid', '2026-11-02')]
  const r = buildRanking(fees, members, '2026', '2026-12-20')
  assert.deepEqual(r.map(x => [x.name, x.position]), [['Bia', 1], ['Ana', 2]])
})

test('nota justa: erro antigo pesa menos, tempo de casa dá bônus e dispensa não pesa', () => {
  // Veterano: 24 meses em dia + 3 meses de DM + 1 atraso grande há 20 meses.
  const vet: ReturnType<typeof f>[] = []
  for (let i = 0; i < 24; i++) {
    const d = new Date(Date.UTC(2024, 11 + i, 1)); const ym = d.toISOString().slice(0, 7)
    vet.push(i === 4 ? f('v', ym, 'paid', `${ym}-28`) : f('v', ym, 'paid', `${ym}-05`))
  }
  vet.push(f('v', '2026-09', 'waived'), f('v', '2026-10', 'waived'), f('v', '2026-11', 'dm_leave'))
  const rv = fairRating(vet, '2026-12-20')
  assert.equal(rv.months, 24)
  assert.equal(rv.tenure, 27)
  assert.ok(rv.rating >= 93, `veterano ${rv.rating}`)
  // Novato: 2 meses em dia, 5 dias antes. Nota alta, mas sem bônus de casa.
  const rn = fairRating([f('n', '2026-11', 'paid', '2026-11-05'), f('n', '2026-12', 'paid', '2026-12-05')], '2026-12-20')
  assert.equal(rn.rating, 92)
  assert.ok(rv.rating > rn.rating)
  // Só dispensas: sem nota.
  assert.equal(fairRating([f('x', '2026-11', 'waived')], '2026-12-20').months, 0)
})

test('nota justa: meses de DM contam como ausência e não deixam ninguém no topo', () => {
  const months = Array.from({ length: 12 }, (_, i) => `2026-${String(i + 1).padStart(2, '0')}`)
  // Ano todo em dia, pagando 9 dias antes.
  const assiduo = months.map(m => f('a', m, 'paid', `${m}-01`))
  // Em dia nos meses que pagou, mas 5 meses de DM.
  const dm = months.map((m, i) => (i < 7 ? f('d', m, 'paid', `${m}-10`) : f('d', m, 'dm_leave')))
  const ra = fairRating(assiduo, '2026-12-20'), rd = fairRating(dm, '2026-12-20')
  assert.ok(ra.rating > rd.rating + 5, `assíduo ${ra.rating} × DM ${rd.rating}`)
  assert.ok(ra.rating >= 95)
})

test('atributos do card: ritmo, finalização, passe, drible, defesa e físico', () => {
  const ms = Array.from({ length: 12 }, (_, i) => `2026-${String(i + 1).padStart(2, '0')}`)
  const note = (rate: number) => Math.round(30 + 69 * rate)
  const by = (list: ReturnType<typeof f>[]) => Object.fromEntries(cardAttributes(list, '2026-12-20').map(a => [a.k, note(a.rate)]))
  // Paga todo dia 1, 9 dias antes do vencimento (dia 10): ritmo alto, passe baixo (não adianta mês).
  const a = by(ms.map(m => f('a', m, 'paid', `${m}-01`)))
  assert.deepEqual([a.RIT, a.FIN, a.PAS, a.DRI, a.DEF, a['FÍS']], [92, 99, 30, 99, 99, 99])
  // 7 meses em dia no vencimento, 5 de DM: físico cai, resto em dia.
  const d = by(ms.map((m, i) => (i < 7 ? f('d', m, 'paid', `${m}-10`) : f('d', m, 'dm_leave'))))
  assert.equal(d.FIN, 99); assert.equal(d.RIT, 30); assert.equal(d['FÍS'], note(7 / 12))
  // Paga de 3 em 3 meses no começo do trimestre: passe alto; o 1º mês de cada pacote atrasa 15 dias.
  const p = by(ms.map((m, i) => { const q = ms[i - (i % 3)]; const day = new Date(Date.UTC(+q.slice(0, 4), +q.slice(5) - 1, 25)).toISOString().slice(0, 10); return f('p', m, 'paid', day) }))
  assert.ok(p.PAS > 70, `passe ${p.PAS}`)
  // Deve dezembro e novembro, com atrasos longos: defesa e drible baixos.
  const x = by(ms.map((m, i) => (i >= 10 ? f('x', m, 'overdue') : f('x', m, 'paid', `${m}-25`))))
  assert.ok(x.DEF <= 35 && x.DRI < 70, `def ${x.DEF} dri ${x.DRI}`)
})
