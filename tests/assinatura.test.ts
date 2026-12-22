import { test } from 'node:test'
import assert from 'node:assert/strict'
import { subscriptionState, yearlySaving, supportLink } from '../src/lib/saas/subscription.ts'

const now = Date.parse('2026-12-22T12:00:00Z')
const day = 86_400_000
const iso = (ms: number) => new Date(ms).toISOString()
const base = { group_id: 'g', plan: null, trial_ends_at: null, current_period_end: null }

test('cortesia sempre libera', () => {
  const s = subscriptionState({ ...base, status: 'courtesy' }, undefined, now)
  assert.equal(s.kind, 'courtesy'); assert.equal(s.canWrite, true)
})

test('teste grátis conta os dias e bloqueia depois', () => {
  const t = subscriptionState({ ...base, status: 'trial', trial_ends_at: iso(now + 10 * day) }, undefined, now)
  assert.equal(t.kind, 'trial'); assert.equal(t.daysLeft, 10); assert.equal(t.canWrite, true)
  const e = subscriptionState({ ...base, status: 'trial', trial_ends_at: iso(now - day) }, undefined, now)
  assert.equal(e.kind, 'expired'); assert.equal(e.canWrite, false)
})

test('plano pago: em dia, carência e vencido', () => {
  const a = subscriptionState({ ...base, status: 'active', plan: 'anual', current_period_end: iso(now + 40 * day) }, { grace_days: 5 }, now)
  assert.equal(a.kind, 'active'); assert.equal(a.label, 'Plano anual')
  const g = subscriptionState({ ...base, status: 'active', plan: 'mensal', current_period_end: iso(now - 2 * day) }, { grace_days: 5 }, now)
  assert.equal(g.kind, 'grace'); assert.equal(g.canWrite, true); assert.equal(g.daysLeft, 3)
  const x = subscriptionState({ ...base, status: 'active', plan: 'mensal', current_period_end: iso(now - 6 * day) }, { grace_days: 5 }, now)
  assert.equal(x.kind, 'expired'); assert.equal(x.canWrite, false)
})

test('cancelada não grava', () => {
  assert.equal(subscriptionState({ ...base, status: 'canceled' }, undefined, now).canWrite, false)
})

test('economia do anual e link do suporte', () => {
  assert.deepEqual(yearlySaving({ monthly_price: 19.9, yearly_price: 199 }), { amount: 19.9 * 12 - 199, months: 2 })
  assert.equal(supportLink('(41) 99999-0000', 'oi'), 'https://wa.me/5541999990000?text=oi')
  assert.equal(supportLink('', 'oi'), null)
})
