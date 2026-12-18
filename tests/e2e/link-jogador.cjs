// Teste de ponta a ponta com o Supabase falso (tests/e2e/mock-supabase.mjs) e dados fictícios.
// Ficha do jogador gera o link pessoal; o jogador abre sem login, vê o que deve e cadastra o WhatsApp.
const { chromium } = require('playwright')
const OUT = process.env.E2E_OUT || 'test-results/e2e'
const BASE = process.env.E2E_BASE || 'http://localhost:3100'
const G1 = '11111111-1111-1111-1111-111111111111'
const session = { access_token: 'tok', refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', aud: 'authenticated', email: 'admin@exemplo.com' } }
;(async () => {
  require('fs').mkdirSync(OUT, { recursive: true })
  const b = await chromium.launch()
  const errors = []
  const admin = await b.newContext({ viewport: { width: 390, height: 844 }, permissions: ['clipboard-read', 'clipboard-write'] })
  await admin.addCookies([{ name: 'sb-localhost-auth-token', value: 'base64-' + Buffer.from(JSON.stringify(session)).toString('base64url'), url: BASE }])
  const m = await admin.newPage()
  m.on('pageerror', e => errors.push(e.message))
  await m.goto(`${BASE}/dashboard/${G1}/cobrancas`, { waitUntil: 'networkidle' })
  await m.getByRole('tab', { name: 'Grade', exact: true }).click()
  await m.screenshot({ path: `${OUT}/j-grade.png`, fullPage: true })
  await m.getByRole('button', { name: /Felipe Nunes/ }).first().click()
  await m.getByRole('button', { name: 'Copiar link' }).waitFor()
  await m.waitForFunction(() => ![...document.querySelectorAll('button')].find(x => x.textContent.includes('Copiar link'))?.disabled)
  await m.getByRole('button', { name: 'Copiar link' }).click()
  const link = await m.evaluate(() => navigator.clipboard.readText())
  if (!/\/j\/tok\d+$/.test(link)) throw new Error('link inesperado: ' + link)
  const enviar = await m.getByRole('link', { name: 'Enviar' }).getAttribute('href')
  if (!enviar.startsWith('https://wa.me/?text=') || !decodeURIComponent(enviar).includes(link)) throw new Error('envio sem o link: ' + enviar)
  await m.screenshot({ path: `${OUT}/j-ficha.png` })

  const anon = await (await b.newContext({ viewport: { width: 375, height: 812 } })).newPage()
  anon.on('pageerror', e => errors.push(e.message))
  await anon.goto(link, { waitUntil: 'networkidle' })
  await anon.getByText('Fala, Felipe!').waitFor()
  await anon.getByRole('button', { name: 'Copiar chave PIX' }).waitFor()
  const txt = await anon.textContent('body')
  if (/Marcos|Diego|Eduardo/.test(txt)) throw new Error('dados de outro jogador na página')
  await anon.getByLabel('DDD + número').fill('(41) 98888-1234')
  await anon.getByRole('button', { name: 'Salvar WhatsApp' }).click()
  await anon.getByText('WhatsApp salvo. Valeu!').first().waitFor()
  await anon.screenshot({ path: `${OUT}/j-jogador.png`, fullPage: true })

  await anon.goto(`${BASE}/j/naoexiste`, { waitUntil: 'networkidle' })
  await anon.getByText('Link inválido').waitFor()
  if (errors.length) throw new Error('erros na página: ' + errors.join(' | '))
  console.log('OK link do jogador')
  await b.close()
})().catch(e => { console.log('FAIL', e.message.split('\n')[0]); process.exit(1) })
