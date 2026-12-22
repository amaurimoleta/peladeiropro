// Placar do mês e ranking: no app (administrador) e na página pública, com dados fictícios.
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
  for (const [tag, viewport] of [['cel', { width: 390, height: 844 }], ['pc', { width: 1366, height: 900 }]]) {
    const c = await browser.newContext({ viewport, deviceScaleFactor: 1 })
    await c.addCookies([{ name: 'sb-localhost-auth-token', value: cookieVal, url: BASE }])
    const p = await c.newPage()
    p.on('console', m => m.type() === 'error' && errors.push(m.text().slice(0, 200)))
    p.on('pageerror', e => errors.push('PAGEERROR ' + e.message.slice(0, 200)))
    const step = async (name, fn) => {
      try { await fn(); console.log('OK  ', tag, name) } catch (e) { process.exitCode = 1; console.log('FAIL', tag, name, '-', e.message.split('\n')[0]); await p.screenshot({ path: `${OUT}/fail-placar-${tag}.png`, fullPage: true }).catch(() => {}) }
    }
    const noOverflow = async () => {
      const w = await p.evaluate(() => document.documentElement.scrollWidth)
      if (w > viewport.width + 1) throw new Error('tela mais larga que o aparelho: ' + w)
    }
    await step('atalho no resumo', async () => {
      await p.goto(`${BASE}/dashboard/${G1}`, { waitUntil: 'networkidle' })
      await p.getByRole('link', { name: /Placar de/ }).click()
      await p.waitForURL(/\/placar$/)
    })
    await step('placar e ranking no app', async () => {
      await p.getByText('Adimplentes', { exact: true }).waitFor()
      await p.getByText('Lances da rodada').waitFor()
      await p.getByRole('heading', { name: 'Ranking' }).waitFor()
      await p.getByLabel('Mês anterior').first().click()
      await p.getByText('Lances da rodada').waitFor()
      await p.getByRole('tab', { name: 'Geral' }).click()
      if (tag === 'pc') {
        const [dl] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: /Imagem do placar/ }).click()])
        const file = `${OUT}/placar-imagem.png`
        await dl.saveAs(file)
        if (require('fs').statSync(file).size < 20000) throw new Error('imagem do placar muito pequena')
      }
      await noOverflow()
      await p.screenshot({ path: `${OUT}/placar-app-${tag}.png`, fullPage: true })
    })
    await step('devedor do resumo abre o lançamento', async () => {
      await p.goto(`${BASE}/dashboard/${G1}`, { waitUntil: 'networkidle' })
      const rows = p.getByRole('button', { name: /^Lançar pagamento de/ })
      await rows.first().waitFor()
      await noOverflow()
      const name = (await rows.first().getAttribute('aria-label')).replace('Lançar pagamento de ', '')
      await rows.first().scrollIntoViewIfNeeded()
      await p.screenshot({ path: `${OUT}/resumo-devedores-${tag}.png` })
      await rows.first().click()
      const dlg = p.getByRole('dialog')
      await dlg.getByLabel('Pago em').waitFor()
      if (!(await dlg.innerText()).includes(name)) throw new Error('abriu o pagamento de outro jogador')
      await p.keyboard.press('Escape')
      await dlg.waitFor({ state: 'hidden' })
    })
    await step('devedor abre o lançamento do pagamento', async () => {
      await p.goto(`${BASE}/dashboard/${G1}/placar`, { waitUntil: 'networkidle' })
      const chips = p.getByRole('button', { name: /^Lançar pagamento de/ })
      await chips.first().waitFor()
      const before = await chips.count()
      const name = (await chips.first().getAttribute('aria-label')).replace('Lançar pagamento de ', '')
      await chips.first().click()
      const dlg = p.getByRole('dialog')
      await dlg.getByLabel('Pago em').waitFor()
      if (!(await dlg.innerText()).includes(name)) throw new Error('abriu o pagamento de outro jogador')
      await p.screenshot({ path: `${OUT}/placar-pagar-${tag}.png` })
      // pela ficha: mês em aberto abre o lançamento e, ao confirmar, volta para a ficha
      await dlg.getByRole('button', { name: 'Voltar' }).click()
      await dlg.getByRole('button', { name: /Ver ficha/ }).click()
      const row = dlg.getByRole('button', { name: /^Lançar pagamento de/ })
      const rows = await row.count()
      await row.first().click()
      await dlg.getByLabel('Pago em').waitFor()
      await dlg.getByRole('button', { name: 'Confirmar' }).click()
      await dlg.getByText('Atributos').waitFor()
      if ((await row.count()) !== rows - 1) throw new Error('o mês pago continua em aberto na ficha')
      await p.screenshot({ path: `${OUT}/ficha-apos-pagar-${tag}.png` })
      await p.keyboard.press('Escape')
      await dlg.waitFor({ state: 'hidden' })
      if ((await chips.count()) >= before) throw new Error('o jogador continua na marcação')
    })
    await step('página pública', async () => {
      await p.goto(`${BASE}/p/futebol-de-domingo-11111111`, { waitUntil: 'networkidle' })
      await p.getByRole('link', { name: /Placar e ranking/ }).click()
      await p.waitForURL(/\/placar$/)
      await p.getByText('Inadimplentes', { exact: true }).waitFor()
      await p.getByRole('heading', { name: 'Ranking' }).waitFor()
      const html = await p.content()
      if (await p.getByRole('button', { name: /^Lançar pagamento/ }).count()) throw new Error('página pública permite lançar pagamento')
      if (/João Batista/.test(html)) throw new Error('isento apareceu no placar público')
      if (/41999990000|pix@exemplo/.test(html)) throw new Error('dado pessoal na página pública')
      await noOverflow()
      await p.screenshot({ path: `${OUT}/placar-publico-${tag}.png`, fullPage: true })
    })
    await c.close()
  }
  await browser.close()
  const real = errors.filter(e => !/favicon|manifest|Failed to load resource/.test(e))
  if (real.length) { process.exitCode = 1; console.log('ERROS NA TELA:', real.slice(0, 5)) }
})()
