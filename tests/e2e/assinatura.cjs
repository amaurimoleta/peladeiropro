// Assinatura (SaaS): aviso de teste grátis, tela de planos, painel do master, preços e páginas legais (dados fictícios).
const { chromium } = require('playwright')
const OUT = process.env.E2E_OUT || 'test-results/e2e'
const BASE = (process.env.E2E_BASE || 'http://localhost:3100')
const G1 = '11111111-1111-1111-1111-111111111111'
const session = { access_token: 'tok', refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', aud: 'authenticated', email: 'admin@exemplo.com' } }
const cookieVal = 'base64-' + Buffer.from(JSON.stringify(session)).toString('base64url')

;(async () => {
  require('fs').mkdirSync(OUT, { recursive: true })
  const browser = await chromium.launch()
  const c = await browser.newContext({ viewport: { width: 390, height: 844 } })
  await c.addCookies([{ name: 'sb-localhost-auth-token', value: cookieVal, url: BASE }])
  const m = await c.newPage()
  const errors = []
  m.on('pageerror', e => errors.push('PAGEERROR ' + e.message.slice(0, 200)))
  const step = async (name, fn) => {
    try { await fn(); console.log('OK  ', name) } catch (e) { process.exitCode = 1; console.log('FAIL', name, '-', e.message.split('\n')[0]); await m.screenshot({ path: OUT + '/fail-' + name.replace(/\W+/g, '_') + '.png' }).catch(() => {}) }
  }

  await step('aviso de teste grátis no resumo', async () => {
    await m.goto(`${BASE}/dashboard/${G1}`, { waitUntil: 'networkidle' })
    await m.getByRole('link', { name: /Teste grátis: faltam \d+ dias/ }).waitFor()
    await m.screenshot({ path: `${OUT}/s-aviso-teste.png` })
  })

  await step('tela de assinatura com planos e PIX', async () => {
    await m.getByRole('link', { name: /Teste grátis/ }).click()
    await m.waitForURL(/\/assinatura$/)
    await m.getByRole('heading', { name: 'Teste grátis' }).waitFor()
    await m.getByRole('radio', { name: /Anual/ }).waitFor()
    await m.getByText('pix@peladeiro.exemplo').waitFor()
    await m.getByRole('radio', { name: /Mensal/ }).click()
    const wa = await m.getByRole('link', { name: /Enviar comprovante/ }).getAttribute('href')
    if (!/wa\.me\/5541999990000/.test(wa) || !/plano%20mensal/.test(wa)) throw new Error('link do WhatsApp errado: ' + wa)
    await m.screenshot({ path: `${OUT}/s-assinatura.png`, fullPage: true })
  })

  await step('menu Mais leva à assinatura', async () => {
    await m.goto(`${BASE}/dashboard/${G1}`, { waitUntil: 'networkidle' })
    await m.getByRole('button', { name: 'Mais' }).click()
    await m.getByRole('dialog').getByRole('link', { name: /Assinatura/ }).click()
    await m.waitForURL(/\/assinatura$/)
  })

  await step('master registra pagamento anual', async () => {
    await m.goto(`${BASE}/dashboard/admin`, { waitUntil: 'networkidle' })
    await m.getByRole('heading', { name: 'Painel da plataforma' }).waitFor()
    await m.screenshot({ path: `${OUT}/s-admin.png`, fullPage: true })
    const row = m.locator('li', { hasText: 'Futebol de Domingo' })
    await row.getByRole('button', { name: 'Registrar pagamento' }).click()
    const dlg = m.getByRole('dialog')
    await dlg.locator('select').selectOption('anual')
    await dlg.getByRole('button', { name: 'Confirmar pagamento' }).click()
    await m.locator('li', { hasText: 'Futebol de Domingo' }).getByText('Plano anual').waitFor()
  })

  await step('assinatura paga some do aviso', async () => {
    await m.goto(`${BASE}/dashboard/${G1}`, { waitUntil: 'networkidle' })
    if (await m.getByRole('link', { name: /Teste grátis/ }).count()) throw new Error('aviso de teste continua')
    await m.goto(`${BASE}/dashboard/${G1}/assinatura`, { waitUntil: 'networkidle' })
    await m.getByRole('heading', { name: 'Plano anual' }).waitFor()
    await m.getByRole('heading', { name: 'Pagamentos' }).waitFor()
  })

  await step('preços na página inicial e páginas legais', async () => {
    const p = await browser.newPage({ viewport: { width: 390, height: 844 } })
    await p.goto(`${BASE}/`, { waitUntil: 'networkidle' })
    await p.locator('#precos').getByText('R$ 19,90').waitFor()
    await p.locator('#precos').scrollIntoViewIfNeeded()
    await p.screenshot({ path: `${OUT}/s-precos.png` })
    for (const [path, title] of [['/termos', 'Termos de uso'], ['/privacidade', 'Privacidade']]) {
      const r = await p.goto(BASE + path, { waitUntil: 'networkidle' })
      if (r.status() !== 200) throw new Error(path + ' ' + r.status())
      await p.getByRole('heading', { level: 1, name: title }).waitFor()
    }
    await p.goto(`${BASE}/register`, { waitUntil: 'networkidle' })
    await p.getByRole('link', { name: 'Termos de uso' }).waitFor()
    await p.close()
  })

  console.log('ERRORS', errors)
  if (errors.length) process.exitCode = 1
  await browser.close()
})()
