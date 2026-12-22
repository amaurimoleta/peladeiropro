// Foto do jogador: adicionar no cadastro, ver no card da ficha e remover (Supabase falso, imagem fictícia).
const { chromium } = require('playwright')
const path = require('path')
const OUT = process.env.E2E_OUT || 'test-results/e2e'
const BASE = (process.env.E2E_BASE || 'http://localhost:3100')
const G1 = '11111111-1111-1111-1111-111111111111'
const session = { access_token: 'tok', refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', aud: 'authenticated', email: 'admin@exemplo.com' } }
const cookieVal = 'base64-' + Buffer.from(JSON.stringify(session)).toString('base64url')
const FOTO = path.join(__dirname, 'fixtures', 'jogador-ficticio.jpg')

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

  await step('adicionar foto no cadastro', async () => {
    await m.goto(`${BASE}/dashboard/${G1}/grupo`, { waitUntil: 'networkidle' })
    await m.getByRole('button', { name: /Diego Ramos/ }).first().click()
    const dlg = m.getByRole('dialog')
    await dlg.getByText('Foto do jogador').waitFor()
    await dlg.locator('input[type=file]').setInputFiles(FOTO)
    await dlg.locator('img').first().waitFor()
    await m.screenshot({ path: `${OUT}/f-cadastro-foto.png` })
    await dlg.getByRole('button', { name: 'Salvar' }).click()
    await m.getByText('Jogador atualizado').waitFor()
  })

  await step('foto aparece na lista e no card', async () => {
    await m.locator('img[src*="/storage/v1/object/public/avatars/"]').first().waitFor()
    await m.goto(`${BASE}/dashboard/${G1}/cobrancas`, { waitUntil: 'networkidle' })
    await m.getByRole('tab', { name: 'Grade', exact: true }).click()
    await m.getByRole('button', { name: 'Diego Ramos', exact: true }).click()
    const card = m.getByRole('dialog').locator('figure')
    await card.locator('img[src*="avatars"]').waitFor()
    await m.waitForFunction(() => { const i = document.querySelector('[role=dialog] figure img'); return i && i.complete && i.naturalWidth > 0 }, null, { timeout: 8000 })
    await card.screenshot({ path: `${OUT}/f-card-foto.png` })
    await m.keyboard.press('Escape')
  })

  await step('escolher avatar e ver no card', async () => {
    await m.goto(`${BASE}/dashboard/${G1}/grupo`, { waitUntil: 'networkidle' })
    await m.getByRole('button', { name: /Marcos Silva/ }).first().click()
    const dlg = m.getByRole('dialog')
    await dlg.getByRole('radio', { name: 'Avatar 5' }).click()
    await m.waitForTimeout(400)
    await m.screenshot({ path: `${OUT}/f-cadastro-avatar.png` })
    await dlg.getByRole('button', { name: 'Salvar' }).click()
    await m.getByText('Jogador atualizado').waitFor()
    await m.goto(`${BASE}/dashboard/${G1}/cobrancas`, { waitUntil: 'networkidle' })
    await m.getByRole('tab', { name: 'Grade', exact: true }).click()
    await m.getByRole('button', { name: 'Marcos Silva' }).click()
    await m.getByRole('dialog').locator('figure img[src*="corpo-05"]').waitFor()
    await m.getByRole('dialog').locator('figure').screenshot({ path: `${OUT}/f-card-avatar.png` })
    await m.keyboard.press('Escape')
  })

  await step('remover foto', async () => {
    await m.goto(`${BASE}/dashboard/${G1}/grupo`, { waitUntil: 'networkidle' })
    await m.getByRole('button', { name: /Diego Ramos/ }).first().click()
    const dlg = m.getByRole('dialog')
    await dlg.getByRole('button', { name: 'Remover' }).click()
    await dlg.getByRole('button', { name: 'Salvar' }).click()
    await m.getByText('Jogador atualizado').waitFor()
  })

  if (errors.length) { process.exitCode = 1; console.log('ERROS', errors) }
  await browser.close()
})()
