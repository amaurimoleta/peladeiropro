'use client'

import { useRouter } from 'next/navigation'
import { LogOut } from '@/components/fin/icons'
import { createClient } from '@/lib/supabase/client'

export function LogoutButton() {
  const router = useRouter()
  async function logout() {
    await createClient().auth.signOut()
    router.push('/login')
    router.refresh()
  }
  return (
    <button type="button" onClick={logout} aria-label="Sair" className="grid size-11 place-items-center rounded-xl text-white/80 hover:bg-white/15 hover:text-white">
      <LogOut className="size-5" />
    </button>
  )
}
