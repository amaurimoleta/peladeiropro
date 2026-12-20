'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft } from '@/components/fin/icons'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Field, Panel } from '@/components/fin/ui'
import { Logo } from '@/components/shared/logo'

const ROLE: Record<string, string> = { admin: 'Administrador', treasurer: 'Tesoureiro', member: 'Jogador' }

type Membership = { role: string; groups: { id: string; name: string } | null }

export default function ProfilePage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [userId, setUserId] = useState('')
  const [email, setEmail] = useState('')
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [groups, setGroups] = useState<{ id: string; name: string; role: string }[]>([])

  useEffect(() => {
    const supabase = createClient()
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return router.push('/login')
      setUserId(user.id)
      setEmail(user.email ?? '')
      const { data: p } = await supabase.from('profiles').select('full_name, phone').eq('id', user.id).single()
      setFullName(p?.full_name ?? '')
      setPhone(p?.phone ?? '')
      const { data: m } = await supabase
        .from('group_members').select('role, groups(id, name)')
        .eq('profile_id', user.id).eq('status', 'active')
      setGroups(((m ?? []) as unknown as Membership[])
        .filter(x => x.groups)
        .map(x => ({ id: x.groups!.id, name: x.groups!.name.trim(), role: x.role })))
      setLoading(false)
    }
    load()
  }, [router])

  async function save(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    const { error } = await createClient().from('profiles').update({ full_name: fullName.trim(), phone: phone.trim() || null }).eq('id', userId)
    setSaving(false)
    if (error) toast.error('Não consegui salvar', { description: error.message })
    else toast.success('Dados salvos')
  }

  return (
    <div className="min-h-dvh bg-background">
      <header className="gradient-brand text-white">
        <div className="mx-auto flex h-16 max-w-2xl items-center justify-between px-4">
          <Logo size="sm" variant="white" />
          <Link href="/dashboard" className="flex h-11 items-center gap-2 rounded-xl px-3 text-base text-white/85 hover:bg-white/15 hover:text-white">
            <ArrowLeft className="size-5" /> Voltar
          </Link>
        </div>
      </header>
      <main className="mx-auto grid max-w-2xl grid-cols-1 gap-4 px-4 py-6">
        <h1 className="font-heading text-2xl font-extrabold tracking-tight text-brand-navy dark:text-white">Meu perfil</h1>
        {loading ? (
          <div className="grid gap-4" aria-busy="true">
            <div className="h-64 animate-pulse rounded-2xl bg-muted" />
            <div className="h-32 animate-pulse rounded-2xl bg-muted" />
          </div>
        ) : (
          <>
            <Panel title="Seus dados">
              <form onSubmit={save} className="grid gap-4">
                <Field label="E-mail" hint="O e-mail de acesso não muda por aqui."><Input value={email} disabled /></Field>
                <Field label="Nome"><Input value={fullName} onChange={e => setFullName(e.target.value)} required /></Field>
                <Field label="Telefone (WhatsApp)"><Input inputMode="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="(41) 99999-9999" /></Field>
                <Button type="submit" disabled={saving} className="btn-modern-green h-12 text-base text-brand-navy sm:w-fit">{saving ? 'Salvando…' : 'Salvar'}</Button>
              </form>
            </Panel>
            <Panel title="Seus grupos">
              {groups.length === 0 ? (
                <p className="text-base text-muted-foreground">Você ainda não está em nenhum grupo.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {groups.map(g => (
                    <li key={g.id}>
                      <Link href={`/dashboard/${g.id}`} className="flex items-center justify-between gap-3 py-3 hover:text-brand-navy">
                        <span className="min-w-0 truncate text-base font-semibold">{g.name}</span>
                        <span className="shrink-0 text-sm text-muted-foreground">{ROLE[g.role] ?? g.role}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </>
        )}
      </main>
    </div>
  )
}
