import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ChevronRight, Crown, Users } from '@/components/fin/icons'
import { createClient } from '@/lib/supabase/server'
import { CreateGroupDialog } from '@/components/dashboard/create-group-dialog'
import { LogoutButton } from '@/components/fin/logout-button'
import { Logo } from '@/components/shared/logo'
import { money } from '@/lib/finance/core'
import { Crest, type CrestConfig } from '@/components/fin/crest'

type GroupRow = {
  id: string
  name: string
  monthly_fee_amount: number | null
  created_by: string | null
  crest: Partial<CrestConfig> | null
  group_members: { count: number }[] | null
}

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ voltar?: string }> }) {
  const { voltar } = await searchParams
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase.from('profiles').select('is_master, full_name').eq('id', user.id).single()
  const isMaster = profile?.is_master === true
  const select = 'id, name, monthly_fee_amount, created_by, crest, group_members(count)'

  let groups: GroupRow[] = []
  const creators: Record<string, string> = {}

  if (isMaster) {
    const { data } = await supabase.from('groups').select(select).order('name')
    groups = (data ?? []) as GroupRow[]
    const ids = [...new Set(groups.map(g => g.created_by).filter((x): x is string => !!x))]
    if (ids.length) {
      const { data: people } = await supabase.from('profiles').select('id, full_name').in('id', ids)
      for (const p of people ?? []) creators[p.id] = p.full_name
    }
  } else {
    const { data: memberships } = await supabase
      .from('group_members').select('group_id')
      .eq('profile_id', user.id).eq('status', 'active').in('role', ['admin', 'treasurer'])
    const { data: created } = await supabase.from('groups').select('id').eq('created_by', user.id)
    const ids = [...new Set([...(memberships ?? []).map(m => m.group_id), ...(created ?? []).map(g => g.id)])]
    if (ids.length) {
      const { data } = await supabase.from('groups').select(select).in('id', ids).order('name')
      groups = (data ?? []) as GroupRow[]
    }
  }

  // Quem administra um grupo só vai direto para ele.
  if (!isMaster && groups.length === 1) redirect(`/dashboard/${groups[0].id}`)
  // Usuário novo, sem grupo: vai direto para as boas-vindas e o passo a passo.
  // Usuário novo cai no passo a passo; quem saiu dele (?voltar=1) vê a lista vazia, com a opção de sair da conta.
  if (!isMaster && groups.length === 0 && !voltar) redirect('/dashboard/novo-grupo')

  const firstName = (profile?.full_name || '').split(' ')[0]

  return (
    <div className="min-h-dvh bg-background">
      <header className="gradient-brand text-white">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between gap-2 px-4">
          <Logo size="sm" variant="white" />
          <div className="flex items-center gap-1">
            {isMaster && <Link href="/dashboard/admin" aria-label="Painel da plataforma" className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl px-2 text-sm font-semibold text-white/85 hover:bg-white/10 hover:text-white sm:px-3"><Crown className="size-5" /><span className="hidden sm:inline">Painel</span></Link>}
            {groups.length > 0 && <CreateGroupDialog />}
            <LogoutButton />
          </div>
        </div>
        <div className="mx-auto max-w-3xl px-4 pb-8 pt-4">
          <p className="text-base text-white/75">{firstName ? `Fala, ${firstName}!` : 'Bem-vindo!'}</p>
          <h1 className="font-heading text-2xl font-extrabold leading-tight tracking-tight">
            {isMaster ? 'Todos os grupos' : 'Seus grupos'}
          </h1>
          <p className="mt-1 text-base text-white/75">Escolha um grupo para abrir. Você vê um de cada vez.</p>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-6">
        {groups.length === 0 ? (
          <div className="card-modern-elevated grid justify-items-center gap-3 px-6 py-12 text-center">
            <div className="grid size-14 place-items-center rounded-2xl bg-brand-green/15 text-brand-navy"><Users className="size-7" /></div>
            <h2 className="font-heading text-lg font-bold text-brand-navy dark:text-white">Nenhum grupo ainda</h2>
            <p className="max-w-sm text-base text-muted-foreground">Crie o grupo da sua pelada para lançar mensalidades, despesas e fechar o mês.</p>
            <CreateGroupDialog variant="primary" />
          </div>
        ) : (
          <ul className="card-modern-elevated divide-y divide-border overflow-hidden">
            {groups.map(g => {
              const players = g.group_members?.[0]?.count ?? 0
              return (
                <li key={g.id}>
                  <Link href={`/dashboard/${g.id}`} className="flex items-center gap-3 px-4 py-4 hover:bg-muted/60 sm:px-5">
                    <Crest name={g.name} crest={g.crest} size={48} className="shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-heading text-lg font-bold text-brand-navy dark:text-white">{g.name.trim()}</p>
                      <p className="text-sm text-muted-foreground">
                        {players} {players === 1 ? 'jogador' : 'jogadores'}
                        {g.monthly_fee_amount ? <> · <span className="whitespace-nowrap">{money(Number(g.monthly_fee_amount))}/mês</span></> : null}
                      </p>
                      {isMaster && g.created_by && (
                        <p className="truncate text-sm text-muted-foreground">Criado por {creators[g.created_by] ?? 'desconhecido'}</p>
                      )}
                    </div>
                    <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </main>
    </div>
  )
}
