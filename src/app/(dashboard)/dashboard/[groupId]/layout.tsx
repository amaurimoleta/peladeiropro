import { createClient } from '@/lib/supabase/server'
import { redirect, notFound } from 'next/navigation'
import { AppShell } from '@/components/fin/app-shell'
import { FinanceProvider } from '@/components/fin/finance-provider'

export default async function GroupLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ groupId: string }>
}) {
  const { groupId } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [{ data: group }, { data: profile }, { data: memberships }] = await Promise.all([
    supabase.from('groups').select('id, name, created_by, public_slug').eq('id', groupId).single(),
    supabase.from('profiles').select('is_master, full_name').eq('id', user.id).single(),
    supabase.from('group_members').select('group_id, role').eq('profile_id', user.id).eq('status', 'active'),
  ])
  if (!group) notFound()

  const isMaster = profile?.is_master === true
  const adminOf = new Set((memberships || []).filter(m => m.role === 'admin' || m.role === 'treasurer').map(m => m.group_id))

  // Grupos que este usuário administra (o master vê todos). Um grupo por vez na tela.
  const { data: groups } = await supabase.from('groups').select('id, name, created_by').order('name')
  const myGroups = (groups || []).filter(g => isMaster || adminOf.has(g.id) || g.created_by === user.id)

  const canManage = isMaster || adminOf.has(groupId) || group.created_by === user.id
  if (!canManage) {
    // Jogadores consultam a prestação de contas pelo link público.
    if (group.public_slug) redirect(`/p/${group.public_slug}`)
    redirect('/dashboard')
  }

  return (
    <FinanceProvider groupId={groupId} isMaster={isMaster}>
      <AppShell
        groupId={groupId}
        groupName={group.name}
        groups={myGroups.map(g => ({ id: g.id, name: g.name }))}
        userName={profile?.full_name || user.email || ''}
        isMaster={isMaster}
      >
        {children}
      </AppShell>
    </FinanceProvider>
  )
}
