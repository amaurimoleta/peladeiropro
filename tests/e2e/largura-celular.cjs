// Varredura de larguras de celular: falha se alguma tela ficar mais larga que o aparelho.
const { chromium } = require('playwright')
const OUT = process.env.E2E_OUT || 'test-results/e2e'
const BASE=(process.env.E2E_BASE || 'http://localhost:3100'), G1='11111111-1111-1111-1111-111111111111'
const s={access_token:'tok',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user:{id:'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'}}
const pages=['', '/cobrancas', '/caixa', '/grupo', '/prestacao']
;(async()=>{require('fs').mkdirSync(OUT,{recursive:true});const b=await chromium.launch()
for (const w of [360,375,390]) {
 const c=await b.newContext({viewport:{width:w,height:800},deviceScaleFactor:1});await c.addCookies([{name:'sb-localhost-auth-token',value:'base64-'+Buffer.from(JSON.stringify(s)).toString('base64url'),url:BASE}])
 const p=await c.newPage()
 for (const pg of pages) {
  await p.goto(`${BASE}/dashboard/${G1}${pg}`,{waitUntil:'networkidle'}); await p.waitForTimeout(1200)
  const r=await p.evaluate(()=>{
   const out={docOverflow: document.documentElement.scrollWidth - innerWidth, items:[]}
   const els=[...document.querySelectorAll('main *')]
   for (const el of els) {
     const cs=getComputedStyle(el); if (cs.display==='none'||!el.offsetParent&&cs.position!=='fixed') continue
     // texto que estoura o contêiner
     if (el.scrollWidth>el.clientWidth+1 && cs.overflowX!=='auto' && cs.overflowX!=='scroll' && el.clientWidth>0) out.items.push({k:'overflow',t:el.textContent.trim().slice(0,50),w:el.clientWidth,sw:el.scrollWidth})
     // valores monetários quebrados em 2+ linhas
     if (el.children.length===0 && /R\$/.test(el.textContent)) { const rects=el.getClientRects(); const lh=parseFloat(cs.lineHeight)||parseFloat(cs.fontSize)*1.3; if (el.getBoundingClientRect().height>lh*1.6) out.items.push({k:'valor-quebrado',t:el.textContent.trim().slice(0,50)}) }
     // rótulos curtos (<=3 palavras) quebrados
     if (el.children.length===0 && el.textContent.trim().split(/\s+/).length<=4 && el.textContent.trim().length>3) { const lh=parseFloat(cs.lineHeight)||parseFloat(cs.fontSize)*1.3; if (el.getBoundingClientRect().height>lh*1.6) out.items.push({k:'rotulo-quebrado',t:el.textContent.trim().slice(0,50),w:Math.round(el.getBoundingClientRect().width)}) }
   }
   return out})
  const name=(pg||'/resumo').slice(1)
  await p.screenshot({path:`${OUT}/w${w}-${name}.png`,fullPage:true})
  const uniq=[...new Map(r.items.map(i=>[i.k+i.t,i])).values()]
  if (r.docOverflow > 0) { process.exitCode = 1; console.log('FAIL página mais larga que a tela') }
  console.log(`\n== ${w}px ${name} docOverflow=${r.docOverflow}`); uniq.slice(0,25).forEach(i=>console.log('  ',i.k,'|',i.t,i.w?`(${i.w}${i.sw?'→'+i.sw:''}px)`:''))
 }
 await c.close()
}
await b.close()})()
