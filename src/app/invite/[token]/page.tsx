'use client'

import { useEffect, useState } from 'react'
import { use } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { toast } from 'sonner'
import { AuthShell } from '@/components/fin/auth-shell'
import { UserPlus, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react'
import type { GroupInvite, Group } from '@/lib/types'

type InviteState =
  | { status: 'loading' }
  | { status: 'valid'; invite: GroupInvite; group: Group; isLoggedIn: boolean }
  | { status: 'already_member'; group: Group }
  | { status: 'error'; message: string }
  | { status: 'joining' }
  | { status: 'joined'; groupId: string }

export default function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = use(params)
  const [state, setState] = useState<InviteState>({ status: 'loading' })
  const router = useRouter()
  const [supabase] = useState(() => createClient())

  useEffect(() => {
    async function validateInvite() {
      // Fetch invite by token
      const { data: invite, error: inviteError } = await supabase
        .from('group_invites')
        .select('*')
        .eq('token', token)
        .single()

      if (inviteError || !invite) {
        setState({ status: 'error', message: 'Link de convite inválido ou não encontrado.' })
        return
      }

      // Check expiration
      if (new Date(invite.expires_at) < new Date()) {
        setState({ status: 'error', message: 'Este convite expirou.' })
        return
      }

      // Check max uses
      if (invite.uses >= invite.max_uses) {
        setState({ status: 'error', message: 'Este convite atingiu o limite máximo de usos.' })
        return
      }

      // Fetch group info
      const { data: group, error: groupError } = await supabase
        .from('groups')
        .select('*')
        .eq('id', invite.group_id)
        .single()

      if (groupError || !group) {
        setState({ status: 'error', message: 'Grupo não encontrado.' })
        return
      }

      // Check if user is logged in
      const { data: { user } } = await supabase.auth.getUser()

      if (!user) {
        setState({ status: 'valid', invite, group, isLoggedIn: false })
        return
      }

      // Check if already a member
      const { data: existingMember } = await supabase
        .from('group_members')
        .select('id')
        .eq('group_id', invite.group_id)
        .eq('profile_id', user.id)
        .eq('status', 'active')
        .single()

      if (existingMember) {
        setState({ status: 'already_member', group })
        return
      }

      setState({ status: 'valid', invite, group, isLoggedIn: true })
    }

    validateInvite()
  }, [token, supabase])

  async function handleJoin() {
    if (state.status !== 'valid' || !state.isLoggedIn) return

    setState({ status: 'joining' })

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      toast.error('Você precisa estar logado para entrar no grupo.')
      setState({ status: 'error', message: 'Sessão expirada. Entre de novo.' })
      return
    }

    // Double-check membership
    const { data: existingMember } = await supabase
      .from('group_members')
      .select('id')
      .eq('group_id', state.invite.group_id)
      .eq('profile_id', user.id)
      .eq('status', 'active')
      .single()

    if (existingMember) {
      toast.info('Você já faz parte deste grupo!')
      router.push(`/dashboard/${state.invite.group_id}`)
      return
    }

    // Get user profile name
    const { data: profile } = await supabase
      .from('profiles')
      .select('full_name')
      .eq('id', user.id)
      .single()

    const memberName = profile?.full_name || user.user_metadata?.full_name || user.email || 'Membro'

    // Insert into group_members
    const { error: memberError } = await supabase
      .from('group_members')
      .insert({
        group_id: state.invite.group_id,
        profile_id: user.id,
        name: memberName,
        role: 'member',
        member_type: 'mensalista',
      })

    if (memberError) {
      toast.error('Erro ao entrar no grupo', { description: memberError.message })
      setState({ status: 'error', message: 'Erro ao entrar no grupo. Tente novamente.' })
      return
    }

    // Increment uses count
    await supabase
      .from('group_invites')
      .update({ uses: state.invite.uses + 1 })
      .eq('id', state.invite.id)

    toast.success('Você entrou no grupo!', {
      description: `Bem-vindo ao ${state.group.name}`,
      icon: <CheckCircle2 className="h-4 w-4" />,
    })

    setState({ status: 'joined', groupId: state.invite.group_id })
    router.push(`/dashboard/${state.invite.group_id}`)
  }

  function handleRedirectToRegister() {
    if (state.status !== 'valid') return
    const redirectUrl = `/invite/${token}`
    router.push(`/register?redirect=${encodeURIComponent(redirectUrl)}`)
  }

  const btn = 'btn-modern-green flex h-12 w-full items-center justify-center gap-2 text-base text-brand-navy'
  const groupName = 'group' in state ? state.group.name.trim() : ''

  if (state.status === 'loading' || state.status === 'joining') {
    return (
      <AuthShell title={state.status === 'loading' ? 'Abrindo convite…' : 'Entrando no grupo…'}>
        <Loader2 className="size-8 animate-spin text-muted-foreground" aria-label="Carregando" />
      </AuthShell>
    )
  }
  if (state.status === 'error') {
    return (
      <AuthShell title="Convite indisponível" subtitle={state.message}>
        <div className="grid gap-4">
          <AlertCircle className="size-8 txt-debito" aria-hidden />
          <Link href="/login" className={btn}>Ir para o login</Link>
        </div>
      </AuthShell>
    )
  }
  if (state.status === 'joined') {
    return (
      <AuthShell title="Você entrou no grupo!" subtitle="Abrindo o grupo…">
        <CheckCircle2 className="size-8 txt-gramado" aria-hidden />
      </AuthShell>
    )
  }
  if (state.status === 'already_member') {
    return (
      <AuthShell title="Você já está no grupo" subtitle={`Você já faz parte do ${groupName}.`}>
        <Link href={`/dashboard/${state.group.id}`} className={btn}>Abrir o grupo</Link>
      </AuthShell>
    )
  }
  return (
    <AuthShell title={groupName} subtitle="Você foi convidado para entrar neste grupo.">
      {state.isLoggedIn ? (
        <button type="button" onClick={handleJoin} className={btn}><UserPlus className="size-5" /> Entrar no grupo</button>
      ) : (
        <div className="grid gap-4">
          <button type="button" onClick={handleRedirectToRegister} className={btn}><UserPlus className="size-5" /> Criar conta e entrar</button>
          <Link href={`/login?redirect=${encodeURIComponent(`/invite/${token}`)}`} className="text-center text-base font-semibold txt-gramado hover:underline">
            Já tenho conta
          </Link>
        </div>
      )}
    </AuthShell>
  )
}
