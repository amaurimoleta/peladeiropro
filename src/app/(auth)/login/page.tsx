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
  if (/invalid login credentials/i.test(msg)) return 'E-mail ou senha incorretos. Confira e tente de novo.'
  if (/email not confirmed/i.test(msg)) return 'Falta confirmar o e-mail. Abra o link que enviamos para a sua caixa de entrada.'
  if (/network|fetch/i.test(msg)) return 'Sem conexão com o servidor. Verifique a internet e tente de novo.'
  return msg
}

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    const { error } = await createClient().auth.signInWithPassword({ email: email.trim(), password })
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
      title="Entrar"
      subtitle="Acesse a tesouraria do seu grupo."
      footer={<>Ainda não tem conta? <Link href="/register" className="inline-flex min-h-11 items-center font-semibold txt-gramado underline-offset-4 hover:underline">Criar conta grátis</Link></>}
    >
      <form onSubmit={handleLogin} className="grid gap-5" noValidate={false}>
        <div className="grid gap-2">
          <Label htmlFor="email" className="text-base font-semibold">E-mail</Label>
          <Input id="email" type="email" autoComplete="email" inputMode="email" placeholder="seu@email.com" value={email} onChange={e => setEmail(e.target.value)} required />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="password" className="text-base font-semibold">Senha</Label>
          <Input id="password" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required />
        </div>
        {error && <p role="alert" className="rounded-xl bg-debito/10 px-4 py-3 text-base txt-debito">{error}</p>}
        <Button type="submit" disabled={loading} className="btn-modern-green h-12 text-base text-brand-navy">
          {loading ? 'Entrando…' : <>Entrar <ArrowRight className="size-5" /></>}
        </Button>
      </form>
    </AuthShell>
  )
}
