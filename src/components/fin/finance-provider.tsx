'use client'

import type { CrestConfig } from './crest'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { SupabaseClient } from '@supabase/supabase-js'
import { type LedgerData, type Month, type PriceEntry } from '@/lib/finance/core'
import { loadFinance } from '@/lib/finance/load'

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
  crest: Partial<CrestConfig> | null
}

export interface FinMember {
  id: string
  name: string
  phone: string | null
  photo_url?: string | null
  avatar?: number | null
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

// Datas no fuso de Brasília, iguais no servidor (UTC) e no celular: evita dia/mês trocado à noite.
function todayISO() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
}

export function FinanceProvider({ groupId, isMaster, initialData, children }: { groupId: string; isMaster: boolean; initialData: FinData | null; children: React.ReactNode }) {
  const supabase = useMemo(() => createClient(), [])
  const [data, setData] = useState<FinData | null>(initialData)
  const [loading, setLoading] = useState(!initialData)
  const [error, setError] = useState<string | null>(null)
  const today = todayISO()

  const reload = useCallback(async () => {
    const res = await loadFinance(supabase, groupId)
    if (!res.data) {
      setError(res.error)
      setLoading(false)
      // Quem chamou (ex.: depois de salvar) precisa saber que a tela não foi atualizada.
      throw new Error(`Não consegui atualizar os dados: ${res.error}`)
    }
    setData(res.data)
    setError(null)
    setLoading(false)
  }, [groupId, supabase])

  useEffect(() => {
    // Os dados já vêm do servidor junto com a página; só busca aqui se faltarem.
    if (initialData) return
    // Carrega fora do corpo do efeito (o React avisa sobre setState síncrono aqui).
    const t = setTimeout(() => void reload().catch(() => {}), 0)
    return () => clearTimeout(t)
  }, [reload, initialData])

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
    <FinanceContext.Provider value={{ groupId, supabase, data, loading, error, reload, today, thisMonth: today.slice(0, 7) as Month, ledger, isMaster }}>
      {children}
    </FinanceContext.Provider>
  )
}

export function useFinance() {
  const ctx = useContext(FinanceContext)
  if (!ctx) throw new Error('useFinance fora do FinanceProvider')
  return ctx
}
