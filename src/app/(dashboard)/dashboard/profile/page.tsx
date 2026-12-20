'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Camera, KeyRound, LogOut, Mail, ShieldCheck, Trash2, UserRound, Users } from '@/components/fin/icons'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Field, Panel } from '@/components/fin/ui'
import { Crest, type CrestConfig } from '@/components/fin/crest'
import { UserPhoto } from '@/components/fin/app-shell'
import { Logo } from '@/components/shared/logo'

const ROLE: Record<string, string> = { admin: 'Administrador', treasurer: 'Tesoureiro', member: 'Jogador' }
const PROVIDER: Record<string, string> = { email: 'E-mail e senha', google: 'Google', apple: 'Apple' }

type Membership = { role: string; groups: { id: string; name: string; crest: Partial<CrestConfig> | null } | null }

const when = (iso?: string | null) => iso
  ? new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' }).format(new Date(iso))
  : '—'

/** Reduz a foto para no máximo 512 px e converte em WebP antes de enviar. */
async function shrink(file: File): Promise<Blob> {
  const img = await createImageBitmap(file)
  const side = Math.min(img.width, img.height)
  const out = Math.min(512, side)
  const cv = document.createElement('canvas')
  cv.width = out; cv.height = out
  const ctx = cv.getContext('2d')!
  // Recorte quadrado no centro.
  ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, out, out)
  return await new Promise<Blob>((ok, fail) => cv.toBlob(b => (b ? ok(b) : fail(new Error('Não consegui ler a foto'))), 'image/webp', 0.86))
}

export default function ProfilePage() {
  const router = useRouter()
  const fileRef = useRef<HTMLInputElement>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState('')
  const [userId, setUserId] = useState('')
  const [email, setEmail] = useState('')
  const [pendingEmail, setPendingEmail] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [fullName, setFullName] = useState('')
  const [nickname, setNickname] = useState('')
  const [phone, setPhone] = useState('')
  const [avatar, setAvatar] = useState<string | null>(null)
  const [isMaster, setIsMaster] = useState(false)
  const [login, setLogin] = useState({ provider: 'email', last: '', created: '' })
  const [pass, setPass] = useState({ a: '', b: '' })
  const [groups, setGroups] = useState<{ id: string; name: string; role: string; crest: Partial<CrestConfig> | null }[]>([])

  useEffect(() => {
    const supabase = createClient()
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return router.push('/login')
      setUserId(user.id)
      setEmail(user.email ?? '')
      setPendingEmail(user.new_email ?? '')
      setLogin({ provider: user.app_metadata?.provider ?? 'email', last: user.last_sign_in_at ?? '', created: user.created_at ?? '' })
      const { data: p } = await supabase.from('profiles').select('full_name, nickname, phone, avatar_url, is_master').eq('id', user.id).single()
      setFullName(p?.full_name ?? '')
      setNickname(p?.nickname ?? '')
      setPhone(p?.phone ?? '')
      setAvatar(p?.avatar_url ?? null)
      setIsMaster(p?.is_master === true)
      const { data: m } = await supabase
        .from('group_members').select('role, groups(id, name, crest)')
        .eq('profile_id', user.id).eq('status', 'active')
      setGroups(((m ?? []) as unknown as Membership[])
        .filter(x => x.groups)
        .map(x => ({ id: x.groups!.id, name: x.groups!.name.trim(), role: x.role, crest: x.groups!.crest })))
      setLoading(false)
    }
    load()
  }, [router])

  async function act(key: string, fn: () => Promise<string | void>) {
    setBusy(key)
    try {
      const msg = await fn()
      if (msg) toast.success(msg)
      router.refresh()
    } catch (e) {
      toast.error('Não deu certo', { description: e instanceof Error ? e.message : String(e) })
    } finally {
      setBusy('')
    }
  }

  const saveData = (e: React.FormEvent) => {
    e.preventDefault()
    act('dados', async () => {
      const { error } = await createClient().from('profiles')
        .update({ full_name: fullName.trim(), nickname: nickname.trim() || null, phone: phone.trim() || null }).eq('id', userId)
      if (error) throw error
      return 'Dados salvos'
    })
  }

  const uploadPhoto = (file: File) => act('foto', async () => {
    if (!file.type.startsWith('image/')) throw new Error('Escolha uma imagem (JPG, PNG ou WebP).')
    const sb = createClient()
    const blob = await shrink(file)
    const path = `${userId}/${crypto.randomUUID()}.webp`
    const up = await sb.storage.from('avatars').upload(path, blob, { contentType: 'image/webp', upsert: false })
    if (up.error) throw up.error
    const url = sb.storage.from('avatars').getPublicUrl(path).data.publicUrl
    const { error } = await sb.from('profiles').update({ avatar_url: url }).eq('id', userId)
    if (error) throw error
    await removeOld(sb, avatar)
    setAvatar(url)
    return 'Foto atualizada'
  })

  const removePhoto = () => act('foto', async () => {
    const sb = createClient()
    const { error } = await sb.from('profiles').update({ avatar_url: null }).eq('id', userId)
    if (error) throw error
    await removeOld(sb, avatar)
    setAvatar(null)
    return 'Foto removida'
  })

  const changeEmail = (e: React.FormEvent) => {
    e.preventDefault()
    act('email', async () => {
      const target = newEmail.trim().toLowerCase()
      if (target === email.toLowerCase()) throw new Error('Esse já é o seu e-mail.')
      const { error } = await createClient().auth.updateUser({ email: target }, { emailRedirectTo: `${location.origin}/dashboard/profile` })
      if (error) throw error
      setPendingEmail(target)
      setNewEmail('')
      return 'Enviamos um link de confirmação. A troca só vale depois de confirmar.'
    })
  }

  const changePassword = (e: React.FormEvent) => {
    e.preventDefault()
    act('senha', async () => {
      if (pass.a.length < 8) throw new Error('A senha precisa ter pelo menos 8 caracteres.')
      if (pass.a !== pass.b) throw new Error('As duas senhas não são iguais.')
      const { error } = await createClient().auth.updateUser({ password: pass.a })
      if (error) {
        if (/reauth|recent/i.test(error.message)) throw new Error('Por segurança, saia e entre de novo antes de trocar a senha.')
        throw error
      }
      setPass({ a: '', b: '' })
      return 'Senha trocada'
    })
  }

  const signOut = (scope: 'local' | 'global') => act(scope, async () => {
    await createClient().auth.signOut({ scope })
    router.push('/login')
  })

  const display = nickname.trim() || fullName.trim() || email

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
        {loading ? (
          <div className="grid gap-4" aria-busy="true">
            <div className="h-40 animate-pulse rounded-2xl bg-muted" />
            <div className="h-64 animate-pulse rounded-2xl bg-muted" />
          </div>
        ) : (
          <>
            {/* Cabeçalho com a foto */}
            <section className="card-modern flex flex-col items-center gap-4 p-5 text-center sm:flex-row sm:text-left">
              <div className="relative">
                <UserPhoto url={avatar} name={display} className="size-24 text-2xl" />
                <button
                  type="button"
                  aria-label="Trocar foto"
                  disabled={busy === 'foto'}
                  onClick={() => fileRef.current?.click()}
                  className="absolute -bottom-1 -right-1 grid size-10 place-items-center rounded-full border-4 border-card bg-brand-green text-brand-navy shadow-md disabled:opacity-60"
                >
                  <Camera className="size-5" />
                </button>
                <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) uploadPhoto(f); e.target.value = '' }} />
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="truncate font-heading text-[2rem] font-extrabold leading-tight text-brand-navy dark:text-white">{display}</h1>
                {nickname.trim() && fullName.trim() && <p className="truncate text-base text-muted-foreground">{fullName}</p>}
                <p className="truncate text-sm text-muted-foreground">{email}</p>
                <div className="mt-2 flex flex-wrap justify-center gap-2 sm:justify-start">
                  {isMaster && <span className="chip chip-pago">Acesso geral (master)</span>}
                  {groups.map(g => <span key={g.id} className="chip bg-muted text-foreground">{ROLE[g.role] ?? g.role} · {g.name}</span>)}
                </div>
                {avatar && (
                  <button type="button" onClick={removePhoto} disabled={busy === 'foto'} className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground">
                    <Trash2 className="size-4" /> Remover foto
                  </button>
                )}
              </div>
            </section>

            <Panel title="Seus dados" icon={UserRound}>
              <form onSubmit={saveData} className="grid gap-4">
                <Field label="Nome completo"><Input value={fullName} onChange={e => setFullName(e.target.value)} required autoComplete="name" /></Field>
                <Field label="Apelido" hint="Como te chamam na pelada. Aparece no topo do app."><Input value={nickname} maxLength={30} onChange={e => setNickname(e.target.value)} placeholder="Ex.: Mané" autoComplete="nickname" /></Field>
                <Field label="Telefone (WhatsApp)"><Input inputMode="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="(41) 99999-9999" autoComplete="tel" /></Field>
                <Button type="submit" disabled={busy === 'dados'} className="btn-modern-green h-12 text-base text-brand-navy sm:w-fit">{busy === 'dados' ? 'Salvando…' : 'Salvar dados'}</Button>
              </form>
            </Panel>

            <Panel title="E-mail de acesso" icon={Mail}>
              <form onSubmit={changeEmail} className="grid gap-4">
                <p className="text-base">Atual: <b className="break-all">{email}</b></p>
                {pendingEmail && pendingEmail !== email && (
                  <p className="rounded-xl bg-amber-500/10 p-3 text-sm">Troca pendente para <b className="break-all">{pendingEmail}</b>. Confirme pelo link que enviamos.</p>
                )}
                <Field label="Novo e-mail"><Input type="email" value={newEmail} onChange={e => setNewEmail(e.target.value)} required autoComplete="email" /></Field>
                <Button type="submit" variant="outline" disabled={busy === 'email' || !newEmail.trim()} className="h-11 sm:w-fit">{busy === 'email' ? 'Enviando…' : 'Trocar e-mail'}</Button>
              </form>
            </Panel>

            <Panel title="Senha" icon={KeyRound}>
              <form onSubmit={changePassword} className="grid gap-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Nova senha" hint="Pelo menos 8 caracteres."><Input type="password" value={pass.a} onChange={e => setPass({ ...pass, a: e.target.value })} autoComplete="new-password" required /></Field>
                  <Field label="Repita a nova senha"><Input type="password" value={pass.b} onChange={e => setPass({ ...pass, b: e.target.value })} autoComplete="new-password" required /></Field>
                </div>
                <Button type="submit" variant="outline" disabled={busy === 'senha'} className="h-11 sm:w-fit">{busy === 'senha' ? 'Trocando…' : 'Trocar senha'}</Button>
              </form>
            </Panel>

            <Panel title="Login e segurança" icon={ShieldCheck}>
              <dl className="grid gap-3 text-base sm:grid-cols-3">
                <div><dt className="text-sm text-muted-foreground">Forma de entrar</dt><dd className="font-semibold">{PROVIDER[login.provider] ?? login.provider}</dd></div>
                <div><dt className="text-sm text-muted-foreground">Último acesso</dt><dd className="font-semibold tabular-nums">{when(login.last)}</dd></div>
                <div><dt className="text-sm text-muted-foreground">Conta criada</dt><dd className="font-semibold tabular-nums">{when(login.created)}</dd></div>
              </dl>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                <Button variant="outline" className="h-11" disabled={!!busy} onClick={() => signOut('local')}><LogOut className="size-4" /> Sair deste aparelho</Button>
                <Button variant="outline" className="h-11 txt-debito" disabled={!!busy} onClick={() => signOut('global')}><LogOut className="size-4" /> Sair de todos os aparelhos</Button>
              </div>
            </Panel>

            <Panel title="Seus grupos" icon={Users}>
              {groups.length === 0 ? (
                <p className="text-base text-muted-foreground">Você ainda não está em nenhum grupo.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {groups.map(g => (
                    <li key={g.id}>
                      <Link href={`/dashboard/${g.id}`} className="flex items-center gap-3 py-3 hover:text-brand-navy">
                        <Crest name={g.name} crest={g.crest} size={36} />
                        <span className="min-w-0 flex-1 truncate text-base font-semibold">{g.name}</span>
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

async function removeOld(sb: ReturnType<typeof createClient>, url: string | null) {
  const path = url?.split('/storage/v1/object/public/avatars/')[1]
  if (path) await sb.storage.from('avatars').remove([decodeURIComponent(path)])
}
