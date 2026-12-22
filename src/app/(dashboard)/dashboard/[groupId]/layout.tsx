import { createClient } from '@/lib/supabase/server'
import { redirect, notFound } from 'next/navigation'
import type { Viewport } from 'next'
import { AppShell } from '@/components/fin/app-shell'
import { FinanceProvider } from '@/components/fin/finance-provider'
import { loadFinance } from '@/lib/finance/load'
import { PlayerSheetProvider } from '@/components/fin/player-sheet'

// Ocupa a tela inteira (inclusive a faixa lateral do iPhone Duo fechado); as margens seguras ficam por conta do AppShell.
export const viewport: Viewport = { viewportFit: 'cover', themeColor: '#1B1F4B' }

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

  // Tudo em paralelo: permissões, lista de grupos e os dados financeiros da tela.
  // Os dados só são entregues se a pessoa puder administrar o grupo (e o banco também filtra por RLS).
  const [{ data: group }, { data: profile }, { data: memberships }, { data: groups }, finance] = await Promise.all([
    supabase.from('groups').select('id, name, created_by, public_slug').eq('id', groupId).single(),
    supabase.from('profiles').select('is_master, full_name, nickname, avatar_url').eq('id', user.id).single(),
    supabase.from('group_members').select('group_id, role').eq('profile_id', user.id).eq('status', 'active'),
    supabase.from('groups').select('id, name, created_by, crest').order('name'),
    loadFinance(supabase, groupId),
  ])
  if (!group) notFound()

  const isMaster = profile?.is_master === true
  const adminOf = new Set((memberships || []).filter(m => m.role === 'admin' || m.role === 'treasurer').map(m => m.group_id))

  // Grupos que este usuário administra (o master vê todos). Um grupo por vez na tela.
  const myGroups = (groups || []).filter(g => isMaster || adminOf.has(g.id) || g.created_by === user.id)

  const canManage = isMaster || adminOf.has(groupId) || group.created_by === user.id
  if (!canManage) {
    // Jogadores consultam a prestação de contas pelo link público.
    if (group.public_slug) redirect(`/p/${group.public_slug}`)
    redirect('/dashboard')
  }

  return (
    <FinanceProvider key={groupId} groupId={groupId} isMaster={isMaster} initialData={finance.data}>
      <AppShell
        groupId={groupId}
        groupName={group.name}
        groups={myGroups.map(g => ({ id: g.id, name: g.name, crest: g.crest }))}
        userName={profile?.nickname || profile?.full_name || user.email || ''}
        avatarUrl={profile?.avatar_url ?? null}
        isMaster={isMaster}
      >
        <PlayerSheetProvider>{children}</PlayerSheetProvider>
      </AppShell>
    </FinanceProvider>
  )
}
