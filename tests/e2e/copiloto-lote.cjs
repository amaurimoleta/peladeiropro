// Teste de ponta a ponta com o Supabase falso (tests/e2e/mock-supabase.mjs) e dados fictícios.
const { chromium } = require('playwright')
const OUT = process.env.E2E_OUT || 'test-results/e2e'
const BASE = (process.env.E2E_BASE || 'http://localhost:3100'), G1 = '11111111-1111-1111-1111-111111111111'
const session = { access_token: 'tok', refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', aud: 'authenticated', email: 'admin@exemplo.com' } }
;(async () => {
  require('fs').mkdirSync(OUT, { recursive: true })
  const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 360, height: 780 } })
  await c.addCookies([{ name: 'sb-localhost-auth-token', value: 'base64-' + Buffer.from(JSON.stringify(session)).toString('base64url'), url: BASE }])
  const m = await c.newPage()
  await m.goto(`${BASE}/dashboard/${G1}`, { waitUntil: 'networkidle' })
  await m.getByLabel('Abrir o copiloto').filter({ visible: true }).click()
  await m.getByLabel('Mensagem para o copiloto').fill('Rafael e Bruno pagaram janeiro')
  await m.getByLabel('Enviar').click()
  await m.getByText('Entendi assim. Confere?').waitFor()
  await m.screenshot({ path: OUT + '/n-copiloto-lote.png' })
  await m.getByRole('button', { name: 'Confirmar' }).click()
  await m.getByText(/mensalidades pagas \(/).waitFor()
  console.log('OK lote no copiloto')
  await b.close()
})().catch(e => { console.log('FAIL', e.message.split('\n')[0]); process.exit(1) })
