// Cobrança automática (Stripe falsa local, dados fictícios): ligar no painel do master, assinar
// com teste grátis, confirmar na volta, avisos de renovação e falha, portal e proteções.
const { chromium } = require('playwright')
const OUT = process.env.E2E_OUT || 'test-results/e2e'
const BASE = (process.env.E2E_BASE || 'http://localhost:3100')
const MOCK = process.env.E2E_MOCK || 'http://localhost:54321'
const G1 = '11111111-1111-1111-1111-111111111111'
const session = { access_token: 'tok', refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', aud: 'authenticated', email: 'admin@exemplo.com' } }
const cookieVal = 'base64-' + Buffer.from(JSON.stringify(session)).toString('base64url')

;(async () => {
  require('fs').mkdirSync(OUT, { recursive: true })
  const browser = await browserLaunch()
  const c = await browser.newContext({ viewport: { width: 390, height: 844 } })
  await c.addCookies([{ name: 'sb-localhost-auth-token', value: cookieVal, url: BASE }])
  const m = await c.newPage()
  const errors = []
  m.on('pageerror', e => errors.push('PAGEERROR ' + e.message.slice(0, 200)))
  const step = async (name, fn) => {
    try { await fn(); console.log('OK  ', name) } catch (e) { process.exitCode = 1; console.log('FAIL', name, '-', e.message.split('\n')[0]); await m.screenshot({ path: OUT + '/fail-' + name.replace(/\W+/g, '_') + '.png' }).catch(() => {}) }
  }
  const mock = async (path, body) => (await fetch(MOCK + path, body ? { method: 'POST', body: JSON.stringify(body) } : undefined)).json()
  const hook = async type_status => {
    const { id } = await mock('/__stripe/event', type_status)
    const r = await fetch(BASE + '/api/stripe/webhook', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) })
    if (r.status !== 200) throw new Error('webhook ' + r.status + ' ' + await r.text())
  }

  await step('desligado: sem botão de assinar', async () => {
    await m.goto(`${BASE}/dashboard/${G1}/assinatura`, { waitUntil: 'networkidle' })
    await m.getByRole('heading', { name: 'Teste grátis' }).waitFor()
    if (await m.getByRole('button', { name: /Assinar com PIX ou cartão/ }).count()) throw new Error('botão apareceu desligado')
  })

  await step('master liga o pagamento automático', async () => {
    await m.goto(`${BASE}/dashboard/admin`, { waitUntil: 'networkidle' })
    await m.getByRole('button', { name: 'Ligar pagamento automático' }).click()
    await m.getByText(/Ligado em/).waitFor()
    await m.getByText('modo de teste').first().waitFor()
    const s = await mock('/__stripe/last')
    if (s.hooks !== 1 || s.portals !== 1) throw new Error('webhook/portal não cadastrados ' + JSON.stringify(s))
    await m.screenshot({ path: `${OUT}/st-admin.png`, fullPage: true })
  })

  await step('assinar com teste grátis (PIX Automático anual)', async () => {
    await m.goto(`${BASE}/dashboard/${G1}/assinatura`, { waitUntil: 'networkidle' })
    await m.getByText('A primeira cobrança só acontece em').waitFor()
    await m.screenshot({ path: `${OUT}/st-assinar.png`, fullPage: true })
    await m.getByRole('button', { name: /Assinar com PIX ou cartão · R\$ 199,00/ }).click()
    await m.getByText('Assinatura confirmada').waitFor({ timeout: 15000 })
    await m.getByRole('heading', { name: 'Pagamento automático' }).waitFor()
    if (/checkout=|session_id=/.test(m.url())) throw new Error('endereço ficou com o retorno: ' + m.url())
    const { last } = await mock('/__stripe/last')
    const want = { mode: 'subscription', 'line_items[0][price_data][currency]': 'brl', 'line_items[0][price_data][unit_amount]': '19900', 'line_items[0][price_data][recurring][interval]': 'year', 'payment_method_options[pix][mandate_options][payment_schedule]': 'annual', 'payment_method_options[pix][mandate_options][amount_type]': 'maximum', 'payment_method_options[pix][mandate_options][amount]': '29850', 'metadata[group_id]': G1, 'subscription_data[metadata][group_id]': G1 }
    for (const [k, v] of Object.entries(want)) if (last[k] !== v) throw new Error(`${k}=${last[k]} (esperado ${v})`)
    if (!last['subscription_data[trial_end]']) throw new Error('sem trial_end')
    await m.screenshot({ path: `${OUT}/st-confirmado.png`, fullPage: true })
  })

  await step('assinado: aviso de teste some do resumo', async () => {
    await m.goto(`${BASE}/dashboard/${G1}`, { waitUntil: 'networkidle' })
    await m.getByText('Saldo em caixa').first().waitFor()
    if (await m.getByRole('link', { name: /Teste grátis/ }).count()) throw new Error('aviso de teste continua')
  })

  await step('aviso de renovação paga ativa o plano', async () => {
    await hook({ type: 'customer.subscription.updated', status: 'active' })
    await m.goto(`${BASE}/dashboard/${G1}/assinatura`, { waitUntil: 'networkidle' })
    await m.getByRole('heading', { name: 'Plano anual' }).waitFor()
    await m.getByText('A renovação é automática.').waitFor()
  })

  await step('aviso de cobrança falha mostra alerta', async () => {
    await hook({ type: 'invoice.payment_failed', status: 'past_due' })
    await m.goto(`${BASE}/dashboard/${G1}/assinatura`, { waitUntil: 'networkidle' })
    await m.getByText('A última cobrança não passou').waitFor()
    await m.screenshot({ path: `${OUT}/st-falha.png`, fullPage: true })
  })

  await step('gerenciar pagamento abre o portal', async () => {
    await m.getByRole('button', { name: 'Gerenciar pagamento' }).click()
    await m.waitForURL(/portal=1/)
  })

  await step('proteções: evento falso, outro site e sem login', async () => {
    let r = await fetch(BASE + '/api/stripe/webhook', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: 'evt_falso', type: 'invoice.paid' }) })
    if (r.status !== 400) throw new Error('evento falso aceito: ' + r.status)
    r = await m.request.post(BASE + '/api/billing/checkout', { headers: { Origin: 'https://site-estranho.example' }, data: { groupId: G1, plan: 'mensal' } })
    if (r.status() !== 403) throw new Error('outro site aceito: ' + r.status())
    r = await fetch(BASE + '/api/billing/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ groupId: G1, plan: 'mensal' }) })
    if (r.status !== 401) throw new Error('sem login aceito: ' + r.status)
    r = await fetch(BASE + '/api/billing/setup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ enable: true }) })
    if (r.status !== 403) throw new Error('setup sem login aceito: ' + r.status)
  })

  console.log('ERRORS', errors)
  if (errors.length) process.exitCode = 1
  await browser.close()
})()

function browserLaunch() { return chromium.launch() }
