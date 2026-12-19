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
  async function ctx(viewport) {
    const c = await browser.newContext({ viewport, deviceScaleFactor: 1 })
    await c.addCookies([{ name: 'sb-localhost-auth-token', value: cookieVal, url: BASE }])
    const p = await c.newPage()
    p.on('console', m => m.type() === 'error' && errors.push(m.text().slice(0, 200)))
    p.on('pageerror', e => errors.push('PAGEERROR ' + e.message.slice(0, 200)))
    return p
  }
  const step = async (name, fn) => {
    try { await fn(); console.log('OK  ', name) } catch (e) { process.exitCode = 1; console.log('FAIL', name, '-', e.message.split('\n')[0]); await m.screenshot({ path: OUT + '/fail-' + name.replace(/\W+/g, '_') + '.png' }).catch(() => {}) }
  }

  const m = await ctx({ width: 390, height: 844 })
  await step('resumo carrega', async () => {
    await m.goto(`${BASE}/dashboard/${G1}`, { waitUntil: 'networkidle' })
    await m.getByText('Saldo em caixa').waitFor({ timeout: 15000 })
    await m.screenshot({ path: `${OUT}/m-resumo.png`, fullPage: true })
  })
  await step('copiloto: pagamento', async () => {
    await m.getByLabel('Abrir o copiloto').filter({ visible: true }).click()
    await m.getByLabel('Mensagem para o copiloto').fill('Thiago pagou dezembro dia 15/12')
    await m.getByLabel('Enviar').click()
    await m.getByText('Entendi assim. Confere?').waitFor()
    await m.screenshot({ path: `${OUT}/m-copiloto-ficha.png` })
    await m.getByRole('button', { name: 'Confirmar' }).click()
    await m.getByText('Thiago Rocha pagou dezembro').waitFor()
    await m.screenshot({ path: `${OUT}/m-copiloto-ok.png` })
  })
  await step('copiloto: despesa + desfazer', async () => {
    await m.getByLabel('Mensagem para o copiloto').fill('paguei 120 de arbitragem hoje')
    await m.getByLabel('Enviar').click()
    await m.getByText('Arbitragem', { exact: true }).last().waitFor()
    await m.getByRole('button', { name: 'Confirmar' }).click()
    await m.getByRole('button', { name: 'Desfazer' }).last().click()
    await m.getByText('Desfeito. Nada foi alterado.').waitFor()
    await m.getByLabel('Fechar', { exact: true }).click()
  })
  await step('cobranças + pagar pelo sheet', async () => {
    await m.goto(`${BASE}/dashboard/${G1}/cobrancas`, { waitUntil: 'networkidle' })
    await m.getByText('Felipe Nunes').waitFor({ timeout: 15000 })
    await m.screenshot({ path: `${OUT}/m-cobrancas.png`, fullPage: true })
    await m.getByText('Felipe Nunes').click()
    await m.getByRole('button', { name: 'Dispensar neste mês' }).click()
    await m.locator('select').selectOption('Viagem')
    await m.getByRole('button', { name: 'Dispensar', exact: true }).click()
    await m.getByText('Mensalidade dispensada').waitFor()
  })
  await step('cobranças: gerar janeiro', async () => {
    await m.getByLabel('Próximo mês').click()
    await m.getByRole('button', { name: /Gerar \d+ cobran/ }).click()
    await m.getByText(/gerada/).first().waitFor()
  })
  await step('avulsos', async () => {
    await m.getByLabel('Mês anterior').click()
    await m.getByRole('tab', { name: 'Avulsos' }).click()
    await m.getByRole('button', { name: /Avulso do dia/ }).click()
    await m.getByRole('button', { name: 'Lançar avulso' }).click()
    await m.getByText('Avulso lançado').waitFor()
    await m.screenshot({ path: `${OUT}/m-avulsos.png`, fullPage: true })
  })
  await step('caixa + fixas', async () => {
    await m.goto(`${BASE}/dashboard/${G1}/caixa`, { waitUntil: 'networkidle' })
    await m.getByRole('button', { name: 'Lançar agora' }).waitFor({ timeout: 15000 })
    await m.getByRole('button', { name: 'Lançar agora' }).click()
    await m.getByText(/fixa.* lançada/).waitFor()
    await m.screenshot({ path: `${OUT}/m-caixa.png`, fullPage: true })
  })
  await step('grupo + novo valor', async () => {
    await m.goto(`${BASE}/dashboard/${G1}/grupo`, { waitUntil: 'networkidle' })
    await m.getByText('Desde o início').first().waitFor({ timeout: 15000 }); await m.waitForTimeout(500)
    await m.getByRole('button', { name: 'Alterar valor' }).click()
    await m.getByLabel('Novo valor (R$)').fill('90')
    await m.getByRole('button', { name: 'Salvar valor' }).click()
    await m.getByText('Agendado').first().waitFor()
    await m.screenshot({ path: `${OUT}/m-grupo.png`, fullPage: true })
  })
  await step('prestação', async () => {
    await m.goto(`${BASE}/dashboard/${G1}/prestacao`, { waitUntil: 'networkidle' })
    await m.getByText('Saldo final').first().waitFor({ timeout: 15000 })
    await m.getByRole('button', { name: /Mostrar quem está em aberto/ }).click()
    await m.screenshot({ path: `${OUT}/m-prestacao.png`, fullPage: true })
  })
  await step('link público (anônimo)', async () => {
    const c = await browser.newContext({ viewport: { width: 390, height: 844 } })
    const p = await c.newPage()
    p.on('pageerror', e => errors.push('PUB ' + e.message))
    await p.goto(`${BASE}/p/futebol-de-domingo-11111111`, { waitUntil: 'networkidle' })
    await p.getByText('Saldo final').first().waitFor({ timeout: 15000 })
    const txt = await p.textContent('body')
    if (/Felipe|Marcos|Diego/.test(txt)) throw new Error('nome de jogador no link público')
    await p.screenshot({ path: `${OUT}/m-publico.png`, fullPage: true })
  })

  const d = await ctx({ width: 1366, height: 900 })
  await step('desktop resumo + troca de grupo', async () => {
    await d.goto(`${BASE}/dashboard/${G1}`, { waitUntil: 'networkidle' })
    await d.getByText('Saldo em caixa').waitFor({ timeout: 15000 })
    await d.screenshot({ path: `${OUT}/d-resumo.png`, fullPage: true })
    await d.getByRole('button', { name: /Futebol de Domingo/ }).click()
    await d.getByRole('option', { name: /Pelada de Terça/ }).click()
    await d.waitForURL(/2222/)
    await d.getByText('Saldo em caixa').waitFor({ timeout: 15000 })
  })
  await step('desktop cobranças', async () => {
    await d.goto(`${BASE}/dashboard/${G1}/cobrancas`, { waitUntil: 'networkidle' })
    await d.getByText('Felipe Nunes').waitFor({ timeout: 15000 })
    await d.screenshot({ path: `${OUT}/d-cobrancas.png`, fullPage: true })
  })
  console.log('ERRORS', JSON.stringify([...new Set(errors)], null, 1))
  if (errors.length) process.exitCode = 1
  await browser.close()
})()
