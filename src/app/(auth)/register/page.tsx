'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight } from '@/components/fin/icons'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { AuthShell } from '@/components/fin/auth-shell'

function authMessage(msg: string) {
  if (/already registered|already exists/i.test(msg)) return 'Já existe uma conta com este e-mail. Entre com ela ou use outro e-mail.'
  if (/password/i.test(msg) && /6|short|weak/i.test(msg)) return 'Senha fraca: use pelo menos 8 caracteres, misturando letras e números.'
  if (/network|fetch/i.test(msg)) return 'Sem conexão com o servidor. Verifique a internet e tente de novo.'
  return msg
}

export default function RegisterPage() {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault()
    if (password.length < 8) return setError('A senha precisa ter pelo menos 8 caracteres.')
    setLoading(true)
    setError(null)
    const { error } = await createClient().auth.signUp({ email: email.trim(), password, options: { data: { full_name: fullName.trim() } } })
    if (error) {
      setError(authMessage(error.message))
      setLoading(false)
      return
    }
    router.push('/dashboard')
    router.refresh()
  }

  return (
    <AuthShell
      title="Criar conta"
      subtitle="Só quem cuida do dinheiro precisa de conta. Os jogadores recebem o link da prestação."
      footer={<>Já tem conta? <Link href="/login" className="inline-flex min-h-11 items-center font-semibold txt-gramado underline-offset-4 hover:underline">Entrar</Link></>}
    >
      <form onSubmit={handleRegister} className="grid gap-5">
        <div className="grid gap-2">
          <Label htmlFor="name" className="text-base font-semibold">Seu nome</Label>
          <Input id="name" autoComplete="name" value={fullName} onChange={e => setFullName(e.target.value)} required />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="email" className="text-base font-semibold">E-mail</Label>
          <Input id="email" type="email" autoComplete="email" inputMode="email" placeholder="seu@email.com" value={email} onChange={e => setEmail(e.target.value)} required />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="password" className="text-base font-semibold">Senha</Label>
          <Input id="password" type="password" autoComplete="new-password" minLength={8} aria-describedby="pw-hint" value={password} onChange={e => setPassword(e.target.value)} required />
          <p id="pw-hint" className="text-sm text-muted-foreground">Pelo menos 8 caracteres. Evite senhas que você já usa em outros sites.</p>
        </div>
        {error && <p role="alert" className="rounded-xl bg-debito/10 px-4 py-3 text-base txt-debito">{error}</p>}
        <Button type="submit" disabled={loading} className="btn-modern-green h-12 text-base text-brand-navy">
          {loading ? 'Criando…' : <>Criar conta <ArrowRight className="size-5" /></>}
        </Button>
        <p className="text-sm text-muted-foreground">Ao criar a conta, você concorda com os <Link href="/termos" className="font-semibold txt-gramado underline-offset-4 hover:underline">Termos de uso</Link> e a <Link href="/privacidade" className="font-semibold txt-gramado underline-offset-4 hover:underline">Política de privacidade</Link>.</p>
      </form>
    </AuthShell>
  )
}
