// Supabase falso (auth + PostgREST mínimo) com dados fictícios, só para testar telas.
import http from 'node:http'

const G1 = '11111111-1111-1111-1111-111111111111'
const G2 = '22222222-2222-2222-2222-222222222222'
const USER = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
let n = 0
const id = () => `00000000-0000-0000-0000-${String(++n).padStart(12, '0')}`

const names = ['Marcos Silva', 'Eduardo Lima', 'Rafael Costa', 'Bruno Dias', 'Thiago Rocha', 'Lucas Prado', 'Felipe Nunes', 'Diego Ramos']
const db = {
  profiles: [{ id: USER, full_name: 'Admin Teste', is_master: true }],
  groups: [
    { id: G1, name: 'Futebol de Domingo', monthly_fee_amount: 85, due_day: 10, initial_balance: 500, goalkeeper_pays_fee: false, public_slug: 'futebol-de-domingo-11111111', pix_key: 'pix@exemplo.com', pix_key_type: 'email', pix_beneficiary_name: 'Tesouraria', created_by: USER, description: null },
    { id: G2, name: 'Pelada de Terça', monthly_fee_amount: 80, due_day: 10, initial_balance: 0, goalkeeper_pays_fee: false, public_slug: 'pelada-de-terca-22222222', pix_key: null, pix_key_type: null, pix_beneficiary_name: null, created_by: USER, description: null },
  ],
  group_members: [],
  monthly_fees: [],
  guest_players: [],
  expenses: [],
  revenues: [],
  group_prices: [],
  custom_expense_categories: [{ id: id(), group_id: G1, name: 'Arbitragem', color: '#6B7280' }],
  recurring_expenses: [],
  audit_logs: [],
  platform_settings: [{ id: true, monthly_price: 19.9, yearly_price: 199, trial_days: 30, grace_days: 5, pix_key: 'pix@peladeiro.exemplo', pix_key_type: 'email', pix_beneficiary_name: 'PeladeiroPro', support_whatsapp: '41999990000' }],
  subscriptions: [
    { group_id: G1, status: 'trial', plan: null, trial_ends_at: new Date(Date.now() + 12 * 86400000).toISOString(), current_period_end: null, notes: null },
    { group_id: G2, status: 'courtesy', plan: null, trial_ends_at: null, current_period_end: null, notes: 'Grupo fundador' },
  ],
  subscription_payments: [],
}
names.forEach((nm, i) => db.group_members.push({ id: id(), group_id: G1, profile_id: null, name: nm, phone: nm === 'Diego Ramos' ? '41999990000' : null, role: 'member', status: 'active', member_type: 'mensalista', position: null, joined_at: '2026-01-01T12:00:00Z' }))
db.group_members.push({ id: id(), group_id: G1, profile_id: null, name: 'João Batista', phone: null, role: 'member', status: 'active', member_type: 'isento', position: 'goleiro', joined_at: '2026-01-01T12:00:00Z' })
db.group_members.push({ id: id(), group_id: G1, profile_id: null, name: 'Pedro Alves', phone: null, role: 'member', status: 'active', member_type: 'avulso', position: null, joined_at: '2026-06-01T12:00:00Z' })
db.group_members.push({ id: id(), group_id: G2, profile_id: null, name: 'Carlos Mendes', phone: null, role: 'member', status: 'active', member_type: 'mensalista', position: null, joined_at: '2026-01-01T12:00:00Z' })
for (const g of [G1, G2]) {
  db.group_prices.push({ id: id(), group_id: g, kind: 'mensalidade', amount: g === G1 ? 70 : 80, valid_from: '2000-01' })
  db.group_prices.push({ id: id(), group_id: g, kind: 'avulso', amount: 25, valid_from: '2000-01' })
}
db.group_prices.push({ id: id(), group_id: G1, kind: 'mensalidade', amount: 85, valid_from: '2026-11' })
const mens = db.group_members.filter(m => m.group_id === G1 && m.member_type === 'mensalista')
for (const m of ['2026-10', '2026-11', '2026-12']) {
  mens.forEach((p, i) => {
    const amount = m < '2026-11' ? 70 : 85
    let status = 'paid'
    if (m === '2026-12' && i >= 4) status = 'pending'
    if (m === '2026-11' && i === 7) status = 'pending'
    if (m === '2026-12' && i === 5) status = 'dm_leave'
    db.monthly_fees.push({ id: id(), group_id: G1, member_id: p.id, reference_month: m, amount: status === 'dm_leave' ? 0 : amount, due_date: `${m}-10`, status, paid_at: status === 'paid' ? `${m}-08T12:00:00Z` : null, waiver_reason: null, notes: null, payment_method: null })
  })
  db.expenses.push({ id: id(), group_id: G1, category: 'court_rental', custom_category_id: null, description: 'Aluguel do campo', amount: 400, expense_date: `${m}-05`, notes: null })
  db.expenses.push({ id: id(), group_id: G1, category: 'goalkeeper', custom_category_id: null, description: 'Goleiro', amount: 120, expense_date: `${m}-06`, notes: null })
}
db.guest_players.push({ id: id(), group_id: G1, name: 'Pedro Alves', phone: null, match_date: '2026-12-07', amount: 25, paid: true, paid_at: '2026-12-07T12:00:00Z' })
db.recurring_expenses.push({ id: id(), group_id: G1, category: 'court_rental', custom_category_id: null, description: 'Aluguel do campo', amount: 400, day_of_month: 5, active: true, last_generated_month: '2026-11' })

function filterRows(rows, params) {
  let out = rows
  for (const [k, v] of params) {
    if (['select', 'order', 'limit', 'offset', 'on_conflict', 'columns'].includes(k)) continue
    const m = v.match(/^(eq|neq|in|lt|lte|gt|gte|is)\.(.*)$/)
    if (!m) continue
    const [, op, raw] = m
    out = out.filter(r => {
      const x = r[k]
      if (op === 'eq') return String(x) === raw
      if (op === 'neq') return String(x) !== raw
      if (op === 'in') return raw.replace(/^\(|\)$/g, '').split(',').map(s => s.replace(/^"|"$/g, '')).includes(String(x))
      if (op === 'lt') return String(x) < raw
      if (op === 'lte') return String(x) <= raw
      if (op === 'gt') return String(x) > raw
      if (op === 'gte') return String(x) >= raw
      if (op === 'is') return raw === 'null' ? x == null : true
      return true
    })
  }
  const order = params.get('order')
  if (order) {
    const keys = order.split(',').map(s => s.split('.'))
    out = [...out].sort((a, b) => {
      for (const [k, dir] of keys) {
        if (a[k] === b[k]) continue
        const c = String(a[k]) < String(b[k]) ? -1 : 1
        return dir === 'desc' ? -c : c
      }
      return 0
    })
  }
  return out
}

function report(slug) {
  const g = db.groups.find(x => x.public_slug === slug)
  if (!g) return null
  const cat = new Map(db.custom_expense_categories.map(c => [c.id, c.name]))
  return {
    group: { id: g.id, name: g.name, initial_balance: g.initial_balance, pix_key: g.pix_key, pix_key_type: g.pix_key_type, pix_beneficiary_name: g.pix_beneficiary_name, badge_url: null },
    fees: db.monthly_fees.filter(f => f.group_id === g.id).map(({ reference_month, amount, status, waiver_reason, paid_at }) => ({ reference_month, amount, status, waiver_reason, paid_at })),
    guests: db.guest_players.filter(f => f.group_id === g.id).map(({ match_date, amount, paid }) => ({ match_date, amount, paid })),
    expenses: db.expenses.filter(f => f.group_id === g.id).map(e => ({ expense_date: e.expense_date, amount: e.amount, category: e.category, custom_category: cat.get(e.custom_category_id) || null, description: e.description })),
    revenues: db.revenues.filter(f => f.group_id === g.id),
  }
}

const links = {}
const files = {}
const user = { id: USER, aud: 'authenticated', role: 'authenticated', email: 'admin@exemplo.com', app_metadata: {}, user_metadata: { full_name: 'Admin Teste' }, created_at: '2026-01-01T00:00:00Z' }

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x')
  const chunks = []
  for await (const c of req) chunks.push(c)
  const raw = Buffer.concat(chunks)
  const body = raw.toString()
  const send = (code, obj, headers = {}) => {
    res.writeHead(code, { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': 'content-range', ...headers })
    res.end(obj === undefined ? '' : JSON.stringify(obj))
  }
  if (req.method === 'OPTIONS') return send(204)
  // depósito de fotos (avatars): guarda em memória e serve pelo endereço público
  const obj = url.pathname.match(/^\/storage\/v1\/object\/(?:public\/)?avatars\/(.+)$/)
  if (obj && req.method === 'POST') {
    // o supabase-js envia Blob como multipart: pega só o arquivo
    let data = raw, type = req.headers['content-type'] || 'image/webp'
    const bd = /boundary=(.+)$/.exec(type)
    if (bd) {
      const sep = Buffer.from('--' + bd[1])
      for (let i = raw.indexOf(sep); i >= 0;) {
        const next = raw.indexOf(sep, i + sep.length); if (next < 0) break
        const part = raw.subarray(i + sep.length + 2, next - 2), h = part.indexOf('\r\n\r\n')
        const head = part.subarray(0, h).toString()
        if (/filename=|content-type:\s*image/i.test(head)) { data = part.subarray(h + 4); type = (/content-type:\s*([^\r\n]+)/i.exec(head) || [, 'image/webp'])[1] }
        i = next
      }
    }
    files[obj[1]] = { type, data }; return send(200, { Key: 'avatars/' + obj[1] })
  }
  if (obj && req.method === 'GET') { const f = files[obj[1]]; if (!f) return send(404, { message: 'not found' }); res.writeHead(200, { 'content-type': f.type, 'access-control-allow-origin': '*' }); return res.end(f.data) }
  if (url.pathname === '/storage/v1/object/avatars' && req.method === 'DELETE') return send(200, [])
  if (url.pathname === '/auth/v1/user') return send(200, user)
  if (url.pathname === '/auth/v1/logout') return send(204)
  if (url.pathname.startsWith('/auth/v1/token')) return send(200, { access_token: 'tok', token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: 'r', user })
  if (url.pathname === '/rest/v1/rpc/get_public_group_name') { const g = db.groups.find(x => x.public_slug === JSON.parse(body || '{}').p_slug); return send(200, g ? g.name : null) }
  if (url.pathname === '/rest/v1/rpc/player_link_token') {
    const mid = JSON.parse(body || '{}').p_member
    if (!links[mid]) links[mid] = 'tok' + String(Object.keys(links).length + 1).padStart(29, '0')
    return send(200, links[mid])
  }
  if (url.pathname === '/rest/v1/rpc/get_player_status' || url.pathname === '/rest/v1/rpc/set_player_phone') {
    const a = JSON.parse(body || '{}')
    const mid = Object.keys(links).find(k => links[k] === a.p_token)
    const mem = db.group_members.find(x => x.id === mid && x.status === 'active')
    if (url.pathname.endsWith('set_player_phone')) {
      const digits = String(a.p_phone || '').replace(/\D/g, '')
      if (!mem || digits.length < 10) return send(400, { message: 'inválido' })
      mem.phone = digits
      return send(200, true)
    }
    if (!mem) return send(200, null)
    const g = db.groups.find(x => x.id === mem.group_id)
    const fees = db.monthly_fees.filter(f => f.member_id === mem.id)
    return send(200, {
      name: mem.name, member_type: mem.member_type, has_phone: String(mem.phone || '').replace(/\D/g, '').length >= 10,
      group_name: g.name.trim(), crest: g.crest ?? null, pix_key: g.pix_key, pix_key_type: g.pix_key_type, pix_beneficiary_name: g.pix_beneficiary_name,
      open: fees.filter(f => ['pending', 'overdue'].includes(f.status)).sort((x, y) => x.reference_month.localeCompare(y.reference_month)).map(f => ({ month: f.reference_month, amount: f.amount, due_date: f.due_date })),
      paid: fees.filter(f => f.status === 'paid').sort((x, y) => y.reference_month.localeCompare(x.reference_month)).slice(0, 12).map(f => ({ month: f.reference_month, paid_at: f.paid_at, amount: f.amount, code: String(f.id).replace(/-/g, '').slice(0, 8).toUpperCase() })),
    })
  }
  if (url.pathname === '/rest/v1/rpc/get_public_scoreboard') {
    const g = db.groups.find(x => x.public_slug === JSON.parse(body || '{}').p_slug)
    if (!g) return send(200, null)
    const ms = db.group_members.filter(m => m.group_id === g.id && m.member_type !== 'isento')
    const key = new Map(ms.map((m, i) => [m.id, 'j' + (i + 1)]))
    return send(200, {
      group: { name: g.name.trim(), crest: g.crest || null },
      members: ms.map(m => ({ id: key.get(m.id), name: m.name.trim() })),
      fees: db.monthly_fees.filter(f => key.has(f.member_id)).map(f => ({ member_id: key.get(f.member_id), reference_month: f.reference_month, due_date: f.due_date, status: f.status, paid_at: f.paid_at, amount: f.amount })),
    })
  }
  if (url.pathname === '/rest/v1/rpc/register_subscription_payment') {
    const { p_group, p_plan, p_amount, p_note } = JSON.parse(body || '{}')
    const months = p_plan === 'anual' ? 12 : 1
    let sub = db.subscriptions.find(x => x.group_id === p_group)
    if (!sub) { sub = { group_id: p_group }; db.subscriptions.push(sub) }
    const base = Math.max(Date.now(), sub.current_period_end ? Date.parse(sub.current_period_end) : 0)
    const end = new Date(base); end.setMonth(end.getMonth() + months)
    Object.assign(sub, { status: 'active', plan: p_plan, current_period_end: end.toISOString() })
    db.subscription_payments.push({ id: id(), group_id: p_group, plan: p_plan, amount: p_amount, months, paid_at: new Date().toISOString(), period_end: end.toISOString(), note: p_note })
    return send(200, end.toISOString())
  }
  if (url.pathname === '/rest/v1/rpc/get_public_report') return send(200, report(JSON.parse(body || '{}').p_slug))
  const m = url.pathname.match(/^\/rest\/v1\/(\w+)$/)
  if (!m) return send(404, { message: 'not found ' + url.pathname })
  const table = m[1]
  const rows = (db[table] ||= [])
  const single = (req.headers.accept || '').includes('vnd.pgrst.object')
  const wantReturn = (req.headers.prefer || '').includes('return=representation')
  if (req.method === 'GET' || req.method === 'HEAD') {
    let out = filterRows(rows, url.searchParams)
    const range = req.headers.range
    if (range) {
      const [a, b] = range.split('-').map(Number)
      out = out.slice(a, b + 1)
    }
    if ((url.searchParams.get('select') || '').includes('group_members(count)')) out = out.map(r => ({ ...r, group_members: [{ count: db.group_members.filter(x => x.group_id === r.id).length }] }))
    if (single) return out.length ? send(200, out[0]) : send(406, { code: 'PGRST116', message: 'no rows' })
    return send(200, out, { 'content-range': `0-${out.length - 1}/${out.length}` })
  }
  if (req.method === 'POST') {
    const input = JSON.parse(body)
    const list = (Array.isArray(input) ? input : [input]).map(r => ({ id: id(), created_at: new Date().toISOString(), ...r }))
    // upsert: mescla pela chave de conflito (ex.: subscriptions.group_id)
    const conflict = url.searchParams.get('on_conflict') || ((req.headers.prefer || '').includes('merge-duplicates') && table === 'subscriptions' ? 'group_id' : null)
    if (conflict) {
      for (const r of list) { const hit = rows.find(x => String(x[conflict]) === String(r[conflict])); if (hit) { delete r.id; Object.assign(hit, r) } else rows.push(r) }
      return wantReturn ? send(201, single ? list[0] : list) : send(201)
    }
    rows.push(...list)
    if (!wantReturn) return send(201)
    return single ? send(201, list[0]) : send(201, list)
  }
  if (req.method === 'PATCH') {
    const patch = JSON.parse(body)
    const hit = filterRows(rows, url.searchParams)
    hit.forEach(r => Object.assign(r, patch))
    return wantReturn ? send(200, single ? hit[0] : hit) : send(204)
  }
  if (req.method === 'DELETE') {
    const hit = new Set(filterRows(rows, url.searchParams))
    db[table] = rows.filter(r => !hit.has(r))
    return send(204)
  }
  send(405, {})
}).listen(Number(process.env.MOCK_PORT || 54321), () => console.log('mock on 54321'))
