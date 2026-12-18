import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { authorized, denied } from '../_shared/auth.ts'

// Gera os lembretes do dia (3 dias antes, no dia, 3 e 7 dias depois) e registra no histórico.
// Responde só contagens: nada de nomes ou telefones na resposta.
Deno.serve(async (req) => {
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  if (!(await authorized(req, supabase))) return denied()

  const iso = (d: Date) => d.toISOString().split('T')[0]
  const shift = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d) }
  const types: Record<string, string> = { [shift(3)]: 'pre_due', [shift(0)]: 'due_day', [shift(-3)]: 'post_due', [shift(-7)]: 'urgent' }
  const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
  const monthLabel = (m: string) => `${MONTHS[Number(m.slice(5, 7)) - 1]} de ${m.slice(0, 4)}`
  const brl = (n: number) => 'R$ ' + n.toFixed(2).replace('.', ',')

  const { data: fees, error } = await supabase
    .from('monthly_fees')
    .select('id, amount, due_date, reference_month, member:group_members(id, name), group:groups(id, name, pix_key, pix_beneficiary_name)')
    .in('status', ['pending', 'overdue'])
    .in('due_date', Object.keys(types))
  if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: { 'Content-Type': 'application/json' } })

  let count = 0
  for (const fee of fees ?? []) {
    const member = fee.member as unknown as { name: string } | null
    const group = fee.group as unknown as { id: string; name: string; pix_key: string | null; pix_beneficiary_name: string | null } | null
    if (!member || !group) continue
    const type = types[fee.due_date]
    const pix = group.pix_key ? `\n\nChave PIX: ${group.pix_key}${group.pix_beneficiary_name ? `\nFavorecido: ${group.pix_beneficiary_name}` : ''}` : ''
    const value = brl(Number(fee.amount)), month = monthLabel(fee.reference_month)
    const text = {
      pre_due: `Fala, ${member.name}! A mensalidade de ${month} (${value}) vence em 3 dias.`,
      due_day: `Fala, ${member.name}! Hoje vence a mensalidade de ${month} (${value}).`,
      post_due: `Fala, ${member.name}! A mensalidade de ${month} (${value}) está 3 dias atrasada.`,
      urgent: `Fala, ${member.name}! A mensalidade de ${month} (${value}) está com mais de 7 dias de atraso.`,
    }[type] + pix + `\n\n${group.name.trim()}`
    await supabase.from('audit_logs').insert({
      group_id: group.id, action: `reminder_${type}`, entity_type: 'monthly_fee', entity_id: fee.id, user_name: 'Sistema',
      details: { member_name: member.name, amount: Number(fee.amount), reference_month: fee.reference_month, message: text, reminder_type: type },
    })
    count++
  }
  return new Response(JSON.stringify({ processed: count }), { headers: { 'Content-Type': 'application/json' } })
})
