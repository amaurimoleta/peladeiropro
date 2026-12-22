// Roda os testes de ponta a ponta, cada um com o Supabase falso recém-iniciado (dados fictícios).
// O app precisa estar no ar em E2E_BASE (padrão http://localhost:3100), compilado com
// NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321 e NEXT_PUBLIC_SUPABASE_ANON_KEY=x.
import { spawn } from 'node:child_process'
import { setTimeout as sleep } from 'node:timers/promises'

const here = new URL('.', import.meta.url).pathname
const scripts = ['fluxos-admin.cjs', 'fluxos-extras.cjs', 'copiloto-lote.cjs', 'link-jogador.cjs', 'largura-celular.cjs', 'trilho-lateral.cjs', 'placar.cjs', 'foto-jogador.cjs', 'assinatura.cjs', 'stripe.cjs']
let failed = 0

for (const s of scripts) {
  const mock = spawn(process.execPath, [here + 'mock-supabase.mjs'], { stdio: 'ignore' })
  await sleep(800)
  console.log(`\n### ${s}`)
  const code = await new Promise(res => spawn(process.execPath, [here + s], { stdio: 'inherit' }).on('exit', res))
  mock.kill()
  await sleep(300)
  if (code !== 0) { failed++; console.log(`### ${s} falhou`) }
}
console.log(failed ? `\n${failed} teste(s) falharam` : '\nTodos os testes de ponta a ponta passaram')
process.exit(failed ? 1 : 0)
