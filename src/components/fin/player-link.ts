'use client'

import { useEffect, useState } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'

/** Pega (ou cria) o link pessoal do jogador: a página com o que ele tem em aberto e o PIX. */
export function usePlayerLink(supabase: SupabaseClient, memberId: string | null | undefined): string | null {
  const [link, setLink] = useState<{ id: string; url: string } | null>(null)
  useEffect(() => {
    if (!memberId) return
    let alive = true
    supabase.rpc('player_link_token', { p_member: memberId }).then(({ data }) => {
      if (alive && data) setLink({ id: memberId, url: `${window.location.origin}/j/${data}` })
    })
    return () => { alive = false }
  }, [supabase, memberId])
  return link && link.id === memberId ? link.url : null
}
