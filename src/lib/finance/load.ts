import type { SupabaseClient } from '@supabase/supabase-js'
import type { Month } from '@/lib/finance/core'
import type { FinData, FinExpense, FinFee, FinGuest, FinPrice, FinRecurring, FinRevenue, FinCategory, FinMember } from '@/components/fin/finance-provider'

// O Supabase devolve no máximo 1000 linhas por consulta: busca em páginas.
async function fetchAll<T>(build: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>) {
  const out: T[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await build(from, from + 999)
    if (error) return { data: null, error }
    out.push(...(data || []))
    if (!data || data.length < 1000) return { data: out, error: null }
  }
}

/** Carrega tudo o que as telas financeiras de um grupo usam. Roda no servidor (primeira carga) e no navegador (atualizações). */
export async function loadFinance(supabase: SupabaseClient, groupId: string): Promise<{ data: FinData; error: null } | { data: null; error: string }> {
  const [g, m, f, gu, e, r, p, c, rec, cm] = await Promise.all([
    supabase.from('groups').select('id, name, monthly_fee_amount, due_day, initial_balance, goalkeeper_pays_fee, public_slug, pix_key, pix_key_type, pix_beneficiary_name, created_by, crest').eq('id', groupId).single(),
    supabase.from('group_members').select('id, name, phone, photo_url, avatar, role, status, member_type, position, joined_at, profile_id').eq('group_id', groupId).order('name'),
    fetchAll<FinFee>((a, b) => supabase.from('monthly_fees').select('id, member_id, reference_month, amount, due_date, status, paid_at, waiver_reason, notes').eq('group_id', groupId).order('reference_month').order('id').range(a, b)),
    fetchAll<FinGuest>((a, b) => supabase.from('guest_players').select('id, name, phone, match_date, amount, paid, paid_at').eq('group_id', groupId).order('match_date', { ascending: false }).order('id').range(a, b)),
    fetchAll<FinExpense>((a, b) => supabase.from('expenses').select('id, category, custom_category_id, description, amount, expense_date, notes').eq('group_id', groupId).order('expense_date', { ascending: false }).order('id').range(a, b)),
    supabase.from('revenues').select('id, description, amount, revenue_date, category').eq('group_id', groupId).order('revenue_date', { ascending: false }),
    supabase.from('group_prices').select('id, kind, amount, valid_from').eq('group_id', groupId).order('valid_from'),
    supabase.from('custom_expense_categories').select('id, name, color').eq('group_id', groupId).order('name'),
    supabase.from('recurring_expenses').select('id, category, custom_category_id, description, amount, day_of_month, active, last_generated_month').eq('group_id', groupId).order('day_of_month'),
    supabase.from('closed_months').select('month').eq('group_id', groupId).order('month'),
  ])
  const firstError = [g, m, f, gu, e, r, p, c, rec, cm].find(x => x.error)?.error
  if (firstError || !g.data) return { data: null, error: firstError?.message || 'Grupo não encontrado' }
  const num = <T extends { amount: number }>(xs: T[] | null) => (xs || []).map(x => ({ ...x, amount: Number(x.amount) }))
  return {
    error: null,
    data: {
      group: { ...g.data, monthly_fee_amount: Number(g.data.monthly_fee_amount), initial_balance: Number(g.data.initial_balance) },
      members: (m.data || []) as FinMember[],
      fees: num(f.data as FinFee[]),
      guests: num(gu.data as FinGuest[]),
      expenses: num(e.data as FinExpense[]),
      revenues: num(r.data as FinRevenue[]),
      prices: num(p.data as FinPrice[]),
      categories: (c.data || []) as FinCategory[],
      recurring: num(rec.data as FinRecurring[]),
      closedMonths: ((cm.data || []) as { month: Month }[]).map(x => x.month),
    },
  }
}
