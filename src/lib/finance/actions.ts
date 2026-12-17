// Gravações no Supabase. Cada ação devolve uma função para desfazer, usada pelo copiloto.

import type { SupabaseClient } from '@supabase/supabase-js'
import { logAudit } from '@/lib/audit'
import { type Month, type PriceKind, type WaiverReason, priceAt, toMonth } from './core'
import type { FinData, FinFee, FinMember } from '@/components/fin/finance-provider'

export type Undo = () => Promise<void>

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message)
  return res.data
}

const paidAtISO = (date: string) => new Date(date + 'T12:00:00').toISOString()
const dueDate = (m: Month, day: number) => `${m}-${String(Math.min(Math.max(day || 10, 1), 28)).padStart(2, '0')}`

/** Mensalistas que devem pagar no mês m. */
export function eligibleForMonth(data: FinData, m: Month): FinMember[] {
  return data.members.filter(p => {
    if (p.status !== 'active' || p.member_type !== 'mensalista') return false
    if (!data.group.goalkeeper_pays_fee && p.position === 'goleiro') return false
    return toMonth(new Date(p.joined_at)) <= m
  })
}

export function missingFees(data: FinData, m: Month): FinMember[] {
  const have = new Set(data.fees.filter(f => f.reference_month === m).map(f => f.member_id))
  return eligibleForMonth(data, m).filter(p => !have.has(p.id))
}

export async function generateFees(sb: SupabaseClient, data: FinData, m: Month): Promise<number> {
  const amount = priceAt(data.prices, 'mensalidade', m) ?? data.group.monthly_fee_amount
  const rows = missingFees(data, m).map(p => ({
    group_id: data.group.id,
    member_id: p.id,
    reference_month: m,
    amount,
    due_date: dueDate(m, data.group.due_day),
    status: 'pending',
  }))
  if (!rows.length) return 0
  check(await sb.from('monthly_fees').insert(rows))
  await logAudit(sb, { groupId: data.group.id, action: 'generate_fees', entityType: 'monthly_fee', details: { month: m, count: rows.length } })
  return rows.length
}

/** Marca a mensalidade como paga; cria a cobrança se o mês ainda não foi gerado. */
export async function payFee(
  sb: SupabaseClient,
  data: FinData,
  p: { memberId: string; month: Month; feeId: string | null; date: string; amount: number },
): Promise<Undo> {
  const gid = data.group.id
  if (p.feeId) {
    const before = data.fees.find(f => f.id === p.feeId)
    check(await sb.from('monthly_fees').update({ status: 'paid', paid_at: paidAtISO(p.date), payment_method: 'pix', amount: p.amount }).eq('id', p.feeId))
    await logAudit(sb, { groupId: gid, action: 'mark_fee_paid', entityType: 'monthly_fee', entityId: p.feeId, details: { month: p.month } })
    return async () => {
      check(await sb.from('monthly_fees').update({ status: before?.status || 'pending', paid_at: before?.paid_at || null, amount: before?.amount ?? p.amount }).eq('id', p.feeId!))
    }
  }
  const row = check(
    await sb.from('monthly_fees').insert({
      group_id: gid, member_id: p.memberId, reference_month: p.month, amount: p.amount,
      due_date: dueDate(p.month, data.group.due_day), status: 'paid', paid_at: paidAtISO(p.date), payment_method: 'pix',
    }).select('id').single(),
  ) as { id: string }
  await logAudit(sb, { groupId: gid, action: 'mark_fee_paid', entityType: 'monthly_fee', entityId: row.id, details: { month: p.month } })
  return async () => {
    check(await sb.from('monthly_fees').delete().eq('id', row.id))
  }
}

export async function unpayFee(sb: SupabaseClient, data: FinData, fee: FinFee): Promise<Undo> {
  check(await sb.from('monthly_fees').update({ status: 'pending', paid_at: null, payment_method: null }).eq('id', fee.id))
  await logAudit(sb, { groupId: data.group.id, action: 'edit_fee_payment', entityType: 'monthly_fee', entityId: fee.id, details: { month: fee.reference_month, status: 'pending' } })
  return async () => {
    check(await sb.from('monthly_fees').update({ status: fee.status, paid_at: fee.paid_at }).eq('id', fee.id))
  }
}

/** Dispensa no mês. DM usa o status antigo dm_leave; os outros motivos ficam em waiver_reason. */
export async function waiveFees(
  sb: SupabaseClient,
  data: FinData,
  p: { memberId: string; months: Month[]; reason: WaiverReason; note?: string },
): Promise<Undo> {
  const status = p.reason === 'DM' ? 'dm_leave' : 'waived'
  const waiver_reason = p.reason === 'Outro' && p.note?.trim() ? p.note.trim() : p.reason
  const undos: Undo[] = []
  for (const m of p.months) {
    const fee = data.fees.find(f => f.member_id === p.memberId && f.reference_month === m)
    if (fee) {
      check(await sb.from('monthly_fees').update({ status, waiver_reason, amount: 0, paid_at: null }).eq('id', fee.id))
      undos.push(async () => {
        check(await sb.from('monthly_fees').update({ status: fee.status, waiver_reason: fee.waiver_reason, amount: fee.amount, paid_at: fee.paid_at }).eq('id', fee.id))
      })
    } else {
      const row = check(
        await sb.from('monthly_fees').insert({
          group_id: data.group.id, member_id: p.memberId, reference_month: m, amount: 0,
          due_date: dueDate(m, data.group.due_day), status, waiver_reason,
        }).select('id').single(),
      ) as { id: string }
      undos.push(async () => {
        check(await sb.from('monthly_fees').delete().eq('id', row.id))
      })
    }
  }
  await logAudit(sb, { groupId: data.group.id, action: status === 'dm_leave' ? 'mark_fee_dm' : 'mark_fee_waived', entityType: 'monthly_fee', details: { months: p.months, reason: waiver_reason } })
  return async () => {
    for (const u of undos) await u()
  }
}

/** Volta a cobrar: a mensalidade volta a pendente com o valor vigente no mês. */
export async function unwaiveFee(sb: SupabaseClient, data: FinData, fee: FinFee): Promise<Undo> {
  const amount = priceAt(data.prices, 'mensalidade', fee.reference_month) ?? data.group.monthly_fee_amount
  check(await sb.from('monthly_fees').update({ status: 'pending', waiver_reason: null, amount }).eq('id', fee.id))
  await logAudit(sb, { groupId: data.group.id, action: 'edit_fee_payment', entityType: 'monthly_fee', entityId: fee.id, details: { month: fee.reference_month, status: 'pending' } })
  return async () => {
    check(await sb.from('monthly_fees').update({ status: fee.status, waiver_reason: fee.waiver_reason, amount: fee.amount }).eq('id', fee.id))
  }
}

export async function addGuest(
  sb: SupabaseClient,
  data: FinData,
  p: { memberId: string | null; name: string; date: string; amount: number; paid: boolean; phone?: string | null },
): Promise<Undo> {
  let createdMember: string | null = null
  if (!p.memberId) {
    const m = check(await sb.from('group_members').insert({ group_id: data.group.id, name: p.name, phone: p.phone || null, member_type: 'avulso', role: 'member', status: 'active' }).select('id').single()) as { id: string }
    createdMember = m.id
  }
  const row = check(
    await sb.from('guest_players').insert({
      group_id: data.group.id, name: p.name, phone: p.phone || null, match_date: p.date, amount: p.amount,
      paid: p.paid, paid_at: p.paid ? paidAtISO(p.date) : null,
    }).select('id').single(),
  ) as { id: string }
  await logAudit(sb, { groupId: data.group.id, action: 'add_guest', entityType: 'guest_player', entityId: row.id, details: { name: p.name, date: p.date } })
  return async () => {
    check(await sb.from('guest_players').delete().eq('id', row.id))
    if (createdMember) check(await sb.from('group_members').delete().eq('id', createdMember))
  }
}

export async function setGuestPaid(sb: SupabaseClient, guestId: string, paid: boolean, date: string) {
  check(await sb.from('guest_players').update({ paid, paid_at: paid ? paidAtISO(date) : null }).eq('id', guestId))
}

export async function deleteGuest(sb: SupabaseClient, guestId: string) {
  check(await sb.from('guest_players').delete().eq('id', guestId))
}

export async function addExpense(
  sb: SupabaseClient,
  data: FinData,
  p: { date: string; description: string; amount: number; category: string; customCategoryId: string | null; notes?: string },
): Promise<Undo> {
  const row = check(
    await sb.from('expenses').insert({
      group_id: data.group.id, expense_date: p.date, description: p.description, amount: p.amount,
      category: p.category, custom_category_id: p.customCategoryId, notes: p.notes || null,
    }).select('id').single(),
  ) as { id: string }
  await logAudit(sb, { groupId: data.group.id, action: 'add_expense', entityType: 'expense', entityId: row.id, details: { description: p.description, amount: p.amount } })
  return async () => {
    check(await sb.from('expenses').delete().eq('id', row.id))
  }
}

export async function deleteExpense(sb: SupabaseClient, groupId: string, id: string) {
  check(await sb.from('expenses').delete().eq('id', id))
  await logAudit(sb, { groupId, action: 'delete_expense', entityType: 'expense', entityId: id })
}

export async function addRevenue(sb: SupabaseClient, data: FinData, p: { date: string; description: string; amount: number }): Promise<Undo> {
  const row = check(await sb.from('revenues').insert({ group_id: data.group.id, revenue_date: p.date, description: p.description, amount: p.amount, category: 'other' }).select('id').single()) as { id: string }
  return async () => {
    check(await sb.from('revenues').delete().eq('id', row.id))
  }
}

export async function deleteRevenue(sb: SupabaseClient, id: string) {
  check(await sb.from('revenues').delete().eq('id', id))
}

/**
 * Novo valor a partir de um mês. Ajusta as mensalidades ainda em aberto desse mês em diante
 * e mantém groups.monthly_fee_amount igual ao valor vigente (o app antigo lê esse campo).
 */
export async function setPrice(sb: SupabaseClient, data: FinData, p: { kind: PriceKind; amount: number; from: Month }): Promise<Undo> {
  const gid = data.group.id
  const existing = data.prices.find(x => x.kind === p.kind && x.valid_from === p.from)
  if (existing) check(await sb.from('group_prices').update({ amount: p.amount }).eq('id', existing.id))
  else check(await sb.from('group_prices').insert({ group_id: gid, kind: p.kind, amount: p.amount, valid_from: p.from }))

  const touched: FinFee[] = []
  if (p.kind === 'mensalidade') {
    const nextChange = data.prices.filter(x => x.kind === 'mensalidade' && x.valid_from > p.from).map(x => x.valid_from).sort()[0]
    const affected = data.fees.filter(f => f.status === 'pending' || f.status === 'overdue').filter(f => f.reference_month >= p.from && (!nextChange || f.reference_month < nextChange))
    if (affected.length) {
      check(await sb.from('monthly_fees').update({ amount: p.amount }).in('id', affected.map(f => f.id)))
      touched.push(...affected)
    }
    const nowPrices = [...data.prices.filter(x => x.id !== existing?.id), { id: 'new', kind: p.kind, amount: p.amount, valid_from: p.from }]
    const current = priceAt(nowPrices, 'mensalidade', toMonth(new Date()))
    if (current !== null && current !== data.group.monthly_fee_amount) check(await sb.from('groups').update({ monthly_fee_amount: current }).eq('id', gid))
  }
  await logAudit(sb, { groupId: gid, action: 'set_price', entityType: 'group_price', details: { kind: p.kind, amount: p.amount, from: p.from } })

  return async () => {
    if (existing) check(await sb.from('group_prices').update({ amount: existing.amount }).eq('id', existing.id))
    else check(await sb.from('group_prices').delete().eq('group_id', gid).eq('kind', p.kind).eq('valid_from', p.from))
    for (const f of touched) check(await sb.from('monthly_fees').update({ amount: f.amount }).eq('id', f.id))
    if (p.kind === 'mensalidade') check(await sb.from('groups').update({ monthly_fee_amount: data.group.monthly_fee_amount }).eq('id', gid))
  }
}

export async function deletePrice(sb: SupabaseClient, id: string) {
  check(await sb.from('group_prices').delete().eq('id', id))
}

export async function addMember(
  sb: SupabaseClient,
  data: FinData,
  p: { name: string; memberType: 'mensalista' | 'avulso' | 'isento'; start: Month; phone: string | null; position?: string | null },
): Promise<Undo> {
  const row = check(
    await sb.from('group_members').insert({
      group_id: data.group.id, name: p.name.trim(), phone: p.phone, member_type: p.memberType, role: 'member', status: 'active',
      position: p.position ?? (p.memberType === 'isento' ? 'goleiro' : null),
      joined_at: new Date(p.start + '-01T12:00:00').toISOString(),
    }).select('id').single(),
  ) as { id: string }
  await logAudit(sb, { groupId: data.group.id, action: 'add_member', entityType: 'group_member', entityId: row.id, details: { name: p.name, type: p.memberType } })
  return async () => {
    check(await sb.from('group_members').delete().eq('id', row.id))
  }
}

export async function updateMember(sb: SupabaseClient, data: FinData, id: string, patch: Partial<Pick<FinMember, 'name' | 'phone' | 'member_type' | 'status' | 'joined_at' | 'position'>>): Promise<Undo> {
  const before = data.members.find(m => m.id === id)
  check(await sb.from('group_members').update(patch).eq('id', id))
  await logAudit(sb, { groupId: data.group.id, action: 'update_member', entityType: 'group_member', entityId: id, details: patch })
  return async () => {
    if (!before) return
    const back: Record<string, unknown> = {}
    for (const k of Object.keys(patch)) back[k] = before[k as keyof FinMember]
    check(await sb.from('group_members').update(back).eq('id', id))
  }
}

/** Despesas fixas ativas ainda não lançadas no mês. */
export function pendingRecurring(data: FinData, m: Month) {
  return data.recurring.filter(r => r.active && (!r.last_generated_month || r.last_generated_month < m))
}

export async function launchRecurring(sb: SupabaseClient, data: FinData, m: Month): Promise<number> {
  const list = pendingRecurring(data, m)
  if (!list.length) return 0
  const [y, mo] = m.split('-').map(Number)
  const last = new Date(y, mo, 0).getDate()
  check(
    await sb.from('expenses').insert(
      list.map(r => ({
        group_id: data.group.id, category: r.category, custom_category_id: r.custom_category_id, description: r.description,
        amount: r.amount, expense_date: `${m}-${String(Math.min(r.day_of_month, last)).padStart(2, '0')}`, notes: 'Despesa fixa',
      })),
    ),
  )
  check(await sb.from('recurring_expenses').update({ last_generated_month: m }).in('id', list.map(r => r.id)))
  await logAudit(sb, { groupId: data.group.id, action: 'generate_recurring', entityType: 'expense', details: { month: m, count: list.length } })
  return list.length
}
