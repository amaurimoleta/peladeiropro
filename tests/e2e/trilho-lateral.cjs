// Trilho de navegação à direita (iPhone Duo fechado/aberto, iPad, celular deitado) e barra inferior nos celulares comuns.
const { chromium } = require('playwright')
const BASE = process.env.E2E_BASE || 'http://localhost:3100', G1 = '11111111-1111-1111-1111-111111111111'
const s = { access_token: 'tok', refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' } }
const casos = [
  { nome: 'celular comum', w: 393, h: 852, trilho: false },
  { nome: 'Duo fechado', w: 466, h: 678, trilho: true },
  { nome: 'Duo aberto', w: 626, h: 890, trilho: true },
  { nome: 'celular deitado', w: 852, h: 393, trilho: true },
  { nome: 'computador', w: 1280, h: 800, trilho: false },
]
let falhas = 0
;(async () => {
  const b = await chromium.launch()
  for (const c of casos) {
    const ctx = await b.newContext({ viewport: { width: c.w, height: c.h }, hasTouch: c.w < 1024 })
    await ctx.addCookies([{ name: 'sb-localhost-auth-token', value: 'base64-' + Buffer.from(JSON.stringify(s)).toString('base64url'), url: BASE }])
    const p = await ctx.newPage()
    try {
      await p.goto(`${BASE}/dashboard/${G1}`, { waitUntil: 'networkidle' })
      const r = await p.evaluate(() => {
        const navs = [...document.querySelectorAll('nav[aria-label="Principal"]')].filter(n => getComputedStyle(n).display !== 'none')
        const rail = navs.find(n => n.getBoundingClientRect().right >= innerWidth - 1 && n.getBoundingClientRect().height > n.getBoundingClientRect().width)
        const main = document.querySelector('main').getBoundingClientRect()
        return { rail: !!rail, railLeft: rail ? rail.getBoundingClientRect().left : null, mainRight: main.right, overflow: document.documentElement.scrollWidth - innerWidth }
      })
      const ok = r.rail === c.trilho && r.overflow <= 0 && (!r.rail || r.mainRight <= r.railLeft)
      if (!ok) falhas++
      console.log(`${ok ? 'ok  ' : 'FAIL'} ${c.nome}: trilho=${r.rail} sobra=${r.overflow}`)
      if (c.trilho) {
        await p.getByLabel('Abrir o copiloto').filter({ visible: true }).click()
        await p.getByRole('textbox').first().waitFor({ timeout: 5000 })
        await p.keyboard.press('Escape')
        await p.locator('nav[aria-label="Principal"]').filter({ visible: true }).getByRole('link', { name: /Cobranças/ }).click()
        await p.waitForURL(/cobrancas/)
      }
    } catch (e) { falhas++; console.log(`FAIL ${c.nome} - ${e.message.split('\n')[0]}`) }
    await ctx.close()
  }
  await b.close()
  process.exit(falhas ? 1 : 0)
})()
