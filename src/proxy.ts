import { type NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

export async function proxy(request: NextRequest) {
  return await updateSession(request)
}

// Só as rotas que dependem do login passam por aqui. Página inicial, prestação
// pública (/p) e link do jogador (/j) não precisam consultar a sessão.
export const config = {
  matcher: ['/dashboard/:path*', '/login', '/register', '/invite/:path*'],
}
