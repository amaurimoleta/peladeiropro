'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus } from '@/components/fin/icons'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Field, Modal, parseAmount } from '@/components/fin/ui'

// Cria o grupo, o criador como administrador e o primeiro valor de
// mensalidade e de avulso (o histórico de valores começa aqui).
export function CreateGroupDialog({ variant = 'header' }: { variant?: 'header' | 'primary' }) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [fee, setFee] = useState('')
  const [guest, setGuest] = useState('')
  const [dueDay, setDueDay] = useState('10')
  const [busy, setBusy] = useState(false)
  const router = useRouter()

  async function create(e: React.FormEvent) {
    e.preventDefault()
    const feeV = parseAmount(fee)
    const guestV = guest.trim() ? parseAmount(guest) : 0
    const day = Number(dueDay)
    if (!name.trim()) return toast.error('Dê um nome ao grupo')
    if (feeV === null) return toast.error('Valor da mensalidade inválido', { description: 'Use só números, como 85 ou 85,50.' })
    if (guestV === null) return toast.error('Valor do avulso inválido', { description: 'Use só números, como 25.' })
    if (!(day >= 1 && day <= 28)) return toast.error('O vencimento precisa ser um dia entre 1 e 28')

    setBusy(true)
    const supabase = createClient()
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Sua sessão expirou. Entre de novo.')
      const { data: group, error } = await supabase
        .from('groups')
        .insert({ name: name.trim(), monthly_fee_amount: feeV, due_day: day, created_by: user.id })
        .select('id')
        .single()
      if (error) throw error
      const { error: e1 } = await supabase.from('group_members').insert({
        group_id: group.id, profile_id: user.id, name: user.user_metadata?.full_name || user.email || 'Administrador', role: 'admin',
      })
      if (e1) throw e1
      const { error: e2 } = await supabase.from('group_prices').insert([
        { group_id: group.id, kind: 'mensalidade', amount: feeV, valid_from: '2000-01', created_by: user.id },
        { group_id: group.id, kind: 'avulso', amount: guestV, valid_from: '2000-01', created_by: user.id },
      ])
      if (e2) throw e2
      toast.success('Grupo criado', { description: 'Agora cadastre os jogadores na aba Grupo.' })
      setOpen(false)
      router.push(`/dashboard/${group.id}/grupo`)
      router.refresh()
    } catch (err) {
      toast.error('Não consegui criar o grupo', { description: (err as Error).message })
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      {variant === 'header' ? (
        <Button onClick={() => setOpen(true)} className="bg-white/15 text-white hover:bg-white/25"><Plus className="size-5" /> Novo grupo</Button>
      ) : (
        <Button onClick={() => setOpen(true)} className="btn-modern-green h-12 text-base text-brand-navy"><Plus className="size-5" /> Criar grupo</Button>
      )}
      {open && (
        <Modal open onOpenChange={setOpen} title="Novo grupo" description="Você pode mudar tudo isso depois, na aba Grupo.">
          <form onSubmit={create} className="grid gap-4">
            <Field label="Nome do grupo"><Input value={name} onChange={e => setName(e.target.value)} placeholder="Pelada de quinta" required /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Mensalidade (R$)"><Input inputMode="decimal" value={fee} onChange={e => setFee(e.target.value)} placeholder="85" required /></Field>
              <Field label="Avulso por jogo (R$)"><Input inputMode="decimal" value={guest} onChange={e => setGuest(e.target.value)} placeholder="25" /></Field>
            </div>
            <Field label="Vencimento (dia do mês)"><Input inputMode="numeric" value={dueDay} onChange={e => setDueDay(e.target.value)} required /></Field>
            <Button type="submit" disabled={busy} className="btn-modern-green h-12 text-base text-brand-navy">{busy ? 'Criando…' : 'Criar grupo'}</Button>
          </form>
        </Modal>
      )}
    </>
  )
}
