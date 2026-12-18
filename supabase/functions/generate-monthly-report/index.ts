import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { authorized, denied } from '../_shared/auth.ts'

// Resumo do mês anterior de cada grupo, gravado no histórico do grupo.
// Responde só contagens: os números ficam no app, para quem tem acesso.
Deno.serve(async (req) => {
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  if (!(await authorized(req, supabase))) return denied()

  const prev = new Date(); prev.setDate(1); prev.setMonth(prev.getMonth() - 1)
  let month = `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, '0')}`
  let groupId: string | null = null
  try {
    const body = await req.json()
    if (typeof body?.reference_month === 'string' && /^\d{4}-\d{2}$/.test(body.reference_month)) month = body.reference_month
    if (typeof body?.group_id === 'string') groupId = body.group_id
  } catch { /* corpo vazio: usa o mês anterior */ }

  const [y, m] = month.split('-').map(Number)
  const first = `${month}-01`, last = new Date(Date.UTC(y, m, 0)).toISOString().split('T')[0]
  let q = supabase.from('groups').select('id, name')
  if (groupId) q = q.eq('id', groupId)
  const { data: groups, error } = await q
  if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: { 'Content-Type': 'application/json' } })

  const sum = (xs: { amount: number }[]) => xs.reduce((s, x) => s + Number(x.amount), 0)
  for (const g of groups ?? []) {
    const [{ data: fees }, { data: expenses }, { data: guests }, { data: revenues }] = await Promise.all([
      supabase.from('monthly_fees').select('amount, status').eq('group_id', g.id).eq('reference_month', month),
      supabase.from('expenses').select('amount').eq('group_id', g.id).gte('expense_date', first).lte('expense_date', last),
      supabase.from('guest_players').select('amount, paid').eq('group_id', g.id).gte('match_date', first).lte('match_date', last),
      supabase.from('revenues').select('amount').eq('group_id', g.id).gte('revenue_date', first).lte('revenue_date', last),
    ])
    const f = fees ?? [], paid = f.filter(x => x.status === 'paid'), open = f.filter(x => x.status === 'pending' || x.status === 'overdue')
    const income = sum(paid) + sum((guests ?? []).filter(x => x.paid)) + sum(revenues ?? [])
    const out = sum(expenses ?? [])
    await supabase.from('audit_logs').insert({
      group_id: g.id, action: 'monthly_report_generated', entity_type: 'report', user_name: 'Sistema',
      details: { reference_month: month, income, expenses: out, net: income - out, fees_paid: paid.length, fees_open: open.length, open_amount: sum(open) },
    })
  }
  return new Response(JSON.stringify({ month, reports_generated: (groups ?? []).length }), { headers: { 'Content-Type': 'application/json' } })
})
