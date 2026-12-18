'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { SupabaseClient } from '@supabase/supabase-js'
import { type LedgerData, type Month, type PriceEntry, toMonth } from '@/lib/finance/core'

export interface FinGroup {
  id: string
  name: string
  monthly_fee_amount: number
  due_day: number
  initial_balance: number
  goalkeeper_pays_fee: boolean
  public_slug: string | null
  pix_key: string | null
  pix_key_type: string | null
  pix_beneficiary_name: string | null
  created_by: string
}

export interface FinMember {
  id: string
  name: string
  phone: string | null
  role: string
  status: 'active' | 'inactive'
  member_type: 'mensalista' | 'avulso' | 'isento'
  position: string | null
  joined_at: string
  profile_id: string | null
}

export interface FinFee {
  id: string
  member_id: string
  reference_month: Month
  amount: number
  due_date: string
  status: 'pending' | 'paid' | 'overdue' | 'waived' | 'dm_leave'
  paid_at: string | null
  waiver_reason: string | null
  notes: string | null
}

export interface FinGuest {
  id: string
  name: string
  phone: string | null
  match_date: string
  amount: number
  paid: boolean
  paid_at: string | null
}

export interface FinExpense {
  id: string
  category: string
  custom_category_id: string | null
  description: string
  amount: number
  expense_date: string
  notes: string | null
}

export interface FinRevenue {
  id: string
  description: string
  amount: number
  revenue_date: string
  category: string
}

export interface FinPrice extends PriceEntry {
  id: string
}

export interface FinCategory {
  id: string
  name: string
  color: string
}

export interface FinRecurring {
  id: string
  category: string
  custom_category_id: string | null
  description: string
  amount: number
  day_of_month: number
  active: boolean
  last_generated_month: string | null
}

export interface FinData {
  group: FinGroup
  members: FinMember[]
  fees: FinFee[]
  guests: FinGuest[]
  expenses: FinExpense[]
  revenues: FinRevenue[]
  prices: FinPrice[]
  categories: FinCategory[]
  recurring: FinRecurring[]
  /** Meses fechados (prestação apresentada): não aceitam lançamentos. */
  closedMonths: Month[]
}

interface Ctx {
  groupId: string
  supabase: SupabaseClient
  data: FinData | null
  loading: boolean
  error: string | null
  reload: () => Promise<void>
  today: string
  thisMonth: Month
  ledger: LedgerData | null
  isMaster: boolean
}

const FinanceContext = createContext<Ctx | null>(null)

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

function todayISO() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function FinanceProvider({ groupId, isMaster, children }: { groupId: string; isMaster: boolean; children: React.ReactNode }) {
  const supabase = useMemo(() => createClient(), [])
  const [data, setData] = useState<FinData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const today = todayISO()

  const reload = useCallback(async () => {
    const [g, m, f, gu, e, r, p, c, rec, cm] = await Promise.all([
      supabase.from('groups').select('id, name, monthly_fee_amount, due_day, initial_balance, goalkeeper_pays_fee, public_slug, pix_key, pix_key_type, pix_beneficiary_name, created_by').eq('id', groupId).single(),
      supabase.from('group_members').select('id, name, phone, role, status, member_type, position, joined_at, profile_id').eq('group_id', groupId).order('name'),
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
    if (firstError || !g.data) {
      const msg = firstError?.message || 'Grupo não encontrado'
      setError(msg)
      setLoading(false)
      // Quem chamou (ex.: depois de salvar) precisa saber que a tela não foi atualizada.
      throw new Error(`Não consegui atualizar os dados: ${msg}`)
    }
    const num = <T extends { amount: number }>(xs: T[] | null) => (xs || []).map(x => ({ ...x, amount: Number(x.amount) }))
    setData({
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
    })
    setError(null)
    setLoading(false)
  }, [groupId, supabase])

  useEffect(() => {
    // Carrega fora do corpo do efeito (o React avisa sobre setState síncrono aqui).
    const t = setTimeout(() => void reload().catch(() => {}), 0)
    return () => clearTimeout(t)
  }, [reload])

  const ledger = useMemo<LedgerData | null>(() => {
    if (!data) return null
    const catName = new Map(data.categories.map(c => [c.id, c.name]))
    return {
      initial_balance: data.group.initial_balance,
      fees: data.fees,
      guests: data.guests,
      expenses: data.expenses.map(e => ({ ...e, custom_category: e.custom_category_id ? catName.get(e.custom_category_id) || null : null })),
      revenues: data.revenues,
    }
  }, [data])

  return (
    <FinanceContext.Provider value={{ groupId, supabase, data, loading, error, reload, today, thisMonth: toMonth(new Date()), ledger, isMaster }}>
      {children}
    </FinanceContext.Provider>
  )
}

export function useFinance() {
  const ctx = useContext(FinanceContext)
  if (!ctx) throw new Error('useFinance fora do FinanceProvider')
  return ctx
}
