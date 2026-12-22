// Teste de ponta a ponta com o Supabase falso (tests/e2e/mock-supabase.mjs) e dados fictícios.
const { chromium } = require('playwright')
const OUT = process.env.E2E_OUT || 'test-results/e2e'
const BASE = (process.env.E2E_BASE || 'http://localhost:3100')
const G1 = '11111111-1111-1111-1111-111111111111'
const session = { access_token: 'tok', refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', aud: 'authenticated', email: 'admin@exemplo.com' } }
const cookieVal = 'base64-' + Buffer.from(JSON.stringify(session)).toString('base64url')
;(async () => {
  require('fs').mkdirSync(OUT, { recursive: true })
  const browser = await chromium.launch()
  const errors = []
  async function ctx(viewport, scheme = 'light', auth = true) {
    const c = await browser.newContext({ viewport, deviceScaleFactor: 1, colorScheme: scheme, acceptDownloads: true })
    if (auth) await c.addCookies([{ name: 'sb-localhost-auth-token', value: cookieVal, url: BASE }])
    const p = await c.newPage()
    p.on('console', m => m.type() === 'error' && errors.push(m.text().slice(0, 200)))
    p.on('pageerror', e => errors.push('PAGEERROR ' + e.message.slice(0, 200)))
    return p
  }
  let cur
  const step = async (name, fn) => {
    try { await fn(); console.log('OK  ', name) } catch (e) { process.exitCode = 1; console.log('FAIL', name, '-', e.message.split('\n')[0]); await cur.screenshot({ path: OUT + '/fail2-' + name.replace(/\W+/g, '_') + '.png', fullPage: true }).catch(() => {}) }
  }
  const m = cur = await ctx({ width: 360, height: 780 })
  await step('lista de grupos', async () => {
    await m.goto(`${BASE}/dashboard`, { waitUntil: 'networkidle' })
    await m.getByText('Todos os grupos').waitFor({ timeout: 15000 })
    await m.screenshot({ path: `${OUT}/n-grupos.png`, fullPage: true })
  })
  await step('cobranças: barra e marcar vários', async () => {
    await m.goto(`${BASE}/dashboard/${G1}/cobrancas`, { waitUntil: 'networkidle' })
    await m.getByRole('progressbar').waitFor({ timeout: 15000 })
    await m.getByRole('button', { name: /Marcar vários/ }).click()
    const boxes = m.getByRole('checkbox', { disabled: false })
    await boxes.nth(0).check(); await boxes.nth(1).check()
    await m.screenshot({ path: `${OUT}/n-lote.png`, fullPage: true })
    await m.getByRole('button', { name: 'Marcar como pagas' }).click()
    await m.getByRole('button', { name: 'Confirmar' }).click()
    await m.getByText(/2 mensalidades pagas/).waitFor()
  })
  await step('grade e ficha', async () => {
    await m.getByRole('tab', { name: 'Grade' }).click()
    await m.getByRole('table').waitFor()
    await m.screenshot({ path: `${OUT}/n-grade.png`, fullPage: true })
    await m.getByRole('button', { name: 'Diego Ramos', exact: true }).click()
    await m.getByRole('dialog').getByText(/Deve|Em dia/).first().waitFor()
    await m.screenshot({ path: `${OUT}/n-ficha.png` })
    await m.keyboard.press('Escape')
  })
  // O pagamento em lote pelo copiloto é coberto por copiloto-lote.cjs.
  await step('prestação: gráfico, fechar mês, planilha, histórico', async () => {
    await m.goto(`${BASE}/dashboard/${G1}/prestacao`, { waitUntil: 'networkidle' })
    await m.getByText('Despesas: previsto × realizado').waitFor({ timeout: 15000 })
    m.once('dialog', dl => dl.accept())
    await m.getByRole('button', { name: /Fechar dezembro/ }).click()
    await m.getByText('Mês fechado').waitFor()
    const [dl] = await Promise.all([m.waitForEvent('download'), m.getByRole('button', { name: /Baixar planilha/ }).click()])
    const csv = require('fs').readFileSync(await dl.path(), 'utf8')
    if (!csv.includes('Mensalidade') || !csv.includes(';')) throw new Error('planilha vazia')
    await m.getByRole('button', { name: 'Mostrar' }).last().click()
    await m.getByText(/Fechou o mês/).waitFor()
    await m.screenshot({ path: `${OUT}/n-prestacao.png`, fullPage: true })
  })
  await step('mês fechado bloqueia cobranças', async () => {
    await m.goto(`${BASE}/dashboard/${G1}/cobrancas`, { waitUntil: 'networkidle' })
    await m.getByText(/está fechado/).waitFor({ timeout: 15000 })
    await m.goto(`${BASE}/dashboard/${G1}/prestacao`, { waitUntil: 'networkidle' })
    await m.getByRole('button', { name: /Reabrir mês/ }).click()
    await m.getByText('Mês reaberto').waitFor()
  })
  await step('resumo e caixa', async () => {
    await m.goto(`${BASE}/dashboard/${G1}`, { waitUntil: 'networkidle' })
    await m.getByText('Saldo em caixa').waitFor({ timeout: 15000 })
    await m.screenshot({ path: `${OUT}/n-resumo.png`, fullPage: true })
    await m.goto(`${BASE}/dashboard/${G1}/caixa`, { waitUntil: 'networkidle' })
    await m.getByText('Movimentos').waitFor({ timeout: 15000 })
    await m.screenshot({ path: `${OUT}/n-caixa.png`, fullPage: true })
  })
  const dk = cur = await ctx({ width: 390, height: 844 }, 'dark')
  await step('modo escuro', async () => {
    await dk.goto(`${BASE}/dashboard/${G1}/cobrancas`, { waitUntil: 'networkidle' })
    await dk.getByRole('progressbar').waitFor({ timeout: 15000 })
    await dk.screenshot({ path: `${OUT}/n-dark-cobrancas.png`, fullPage: true })
    await dk.goto(`${BASE}/dashboard/${G1}`, { waitUntil: 'networkidle' })
    await dk.getByText('Saldo em caixa').waitFor({ timeout: 15000 })
    await dk.screenshot({ path: `${OUT}/n-dark-resumo.png`, fullPage: true })
  })
  const d = cur = await ctx({ width: 1366, height: 900 })
  await step('desktop tabela de cobranças', async () => {
    await d.goto(`${BASE}/dashboard/${G1}/cobrancas`, { waitUntil: 'networkidle' })
    await d.getByText('Situação', { exact: true }).waitFor({ timeout: 15000 })
    await d.screenshot({ path: `${OUT}/n-d-cobrancas.png`, fullPage: true })
  })
  const anon = cur = await ctx({ width: 390, height: 844 }, 'light', false)
  await step('página inicial, login, cadastro', async () => {
    for (const path of ['/', '/login', '/register']) {
      await anon.goto(BASE + path, { waitUntil: 'networkidle' })
      await anon.screenshot({ path: `${OUT}/n-anon${path.replace(/\//g, '_') || '_home'}.png`, fullPage: true })
    }
    const body = await anon.textContent('body')
    if (/Ranking|Sorteio|500\+/.test(body)) throw new Error('promessa antiga ainda aparece')
  })
  await step('imagem de prévia do link público', async () => {
    const r = await anon.request.get(`${BASE}/p/futebol-de-domingo-11111111/opengraph-image`)
    if (r.status() !== 200 || !(r.headers()['content-type'] || '').includes('image')) throw new Error('status ' + r.status())
    require('fs').writeFileSync(`${OUT}/n-og.png`, await r.body())
  })
  console.log('ERRORS', JSON.stringify([...new Set(errors)], null, 1))
  if (errors.length) process.exitCode = 1
  await browser.close()
})()
