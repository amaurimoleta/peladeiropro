'use client'

import { useEffect, useState } from 'react'
import { use } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { toast } from 'sonner'
import { AuthShell } from '@/components/fin/auth-shell'
import { UserPlus, AlertCircle, CheckCircle2, Loader2 } from '@/components/fin/icons'
type InviteGroup = { id: string; name: string }
type InviteInfo = { status: 'invalid' | 'expired' | 'full' | 'valid' | 'member'; group_id?: string; group_name?: string }

type InviteState =
  | { status: 'loading' }
  | { status: 'valid'; group: InviteGroup; isLoggedIn: boolean }
  | { status: 'already_member'; group: InviteGroup }
  | { status: 'error'; message: string }
  | { status: 'joining' }
  | { status: 'joined'; groupId: string }

const ERRORS: Record<string, string> = {
  invalid: 'Link de convite inválido ou não encontrado.',
  expired: 'Este convite expirou. Peça um link novo ao administrador.',
  full: 'Este convite atingiu o limite de usos. Peça um link novo ao administrador.',
}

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
      const [{ data, error }, { data: { user } }] = await Promise.all([
        supabase.rpc('get_invite', { p_token: token }),
        supabase.auth.getUser(),
      ])
      const info = data as InviteInfo | null
      if (error || !info) {
        setState({ status: 'error', message: 'Não foi possível abrir o convite. Tente de novo.' })
        return
      }
      if (info.status in ERRORS) {
        setState({ status: 'error', message: ERRORS[info.status] })
        return
      }
      const group = { id: info.group_id!, name: info.group_name ?? '' }
      if (info.status === 'member') {
        setState({ status: 'already_member', group })
        return
      }
      setState({ status: 'valid', group, isLoggedIn: !!user })
    }

    validateInvite()
  }, [token, supabase])

  async function handleJoin() {
    if (state.status !== 'valid' || !state.isLoggedIn) return
    const group = state.group
    setState({ status: 'joining' })
    const { data, error } = await supabase.rpc('accept_invite', { p_token: token })
    if (error || !data) {
      toast.error('Erro ao entrar no grupo', { description: error?.message })
      setState({ status: 'error', message: 'Erro ao entrar no grupo. Tente novamente.' })
      return
    }
    toast.success('Você entrou no grupo!', {
      description: `Bem-vindo ao ${group.name.trim()}`,
      icon: <CheckCircle2 className="h-4 w-4" />,
    })
    setState({ status: 'joined', groupId: String(data) })
    router.push(`/dashboard/${data}`)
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
          <div className="flex items-start gap-3 rounded-xl border border-[#FF0039]/25 bg-[#FF0039]/[0.07] p-4">
            <AlertCircle className="mt-0.5 size-5 shrink-0 txt-debito" aria-hidden />
            <p className="text-base">Confira se o link está completo ou peça um convite novo a quem administra o grupo.</p>
          </div>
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
