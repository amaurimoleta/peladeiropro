// Copiloto: transforma uma frase em português num lançamento para o admin confirmar.
// Função pura: não grava nada. Quem grava é o componente, depois do "Confirmar".

import {
  type Month,
  type PriceEntry,
  type PriceKind,
  type WaiverReason,
  WAIVER_LABELS,
  EXPENSE_CATEGORY_LABELS,
  MEMBER_TYPE_LABELS,
  addMonths,
  formatDateBR,
  money,
  monthName,
  priceAt,
  toMonth,
} from '../finance/core.ts'

export interface CopilotMember {
  id: string
  name: string
  member_type: string // mensalista | avulso | isento
  joined_at?: string | null
}

export interface CopilotFee {
  id: string
  member_id: string
  reference_month: Month
  status: string
  paid_at?: string | null
}

export interface CopilotContext {
  today: string // 'YYYY-MM-DD'
  groupName: string
  members: CopilotMember[] // só ativos
  fees: CopilotFee[]
  prices: PriceEntry[]
  customCategories?: { id: string; name: string }[]
}

export type Row = { k: string; v: string }

export type Intent =
  | { type: 'fee_payment'; memberId: string; name: string; month: Month; feeId: string | null; date: string; amount: number }
  | { type: 'fee_batch'; date: string; items: { memberId: string; name: string; month: Month; feeId: string | null; amount: number }[] }
  | { type: 'waive'; memberId: string; name: string; months: Month[]; reason: WaiverReason; feeIds: (string | null)[] }
  | { type: 'guest'; memberId: string | null; name: string; date: string; amount: number; paid: boolean }
  | { type: 'expense'; date: string; description: string; amount: number; category: string; customCategoryId: string | null }
  | { type: 'price'; kind: PriceKind; amount: number; from: Month; previous: number | null }
  | { type: 'add_member'; name: string; memberType: 'mensalista' | 'avulso' | 'isento'; start: Month; phone: string | null }
  | { type: 'convert'; memberId: string; name: string; start: Month }

export type ParseResult = { ok: true; intent: Intent; rows: Row[] } | { ok: false; error: string }

const MESES = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
const ABREV = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
const MES_RE = '(' + MESES.join('|') + '|' + ABREV.join('|') + ')'

export function norm(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}


// Números por extenso, como saem do ditado: "duzentos e cinquenta" → "250", "dia vinte e cinco" → "dia 25".
// "um"/"uma" sozinhos ficam como estão (são artigo na maioria das frases).
const NUM_WORDS: Record<string, number> = {
  um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10,
  onze: 11, doze: 12, treze: 13, quatorze: 14, catorze: 14, quinze: 15, dezesseis: 16, dezessete: 17, dezoito: 18, dezenove: 19,
  vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90,
  cem: 100, cento: 100, duzentos: 200, duzentas: 200, trezentos: 300, trezentas: 300, quatrocentos: 400, quinhentos: 500,
  seiscentos: 600, setecentos: 700, oitocentos: 800, novecentos: 900, mil: 1000,
}
export function numerosPorExtenso(t: string): string {
  const toks = t.split(' ')
  const out: string[] = []
  const isNum = (w: string | undefined) => !!w && w in NUM_WORDS
  for (let i = 0; i < toks.length; ) {
    const w = toks[i]
    const lone = (w === 'um' || w === 'uma') && toks[i + 1] !== 'mil' && !(toks[i + 1] === 'e' && isNum(toks[i + 2]))
    if (!isNum(w) || lone) { out.push(w); i++; continue }
    let total = 0, cur = 0, j = i
    while (j < toks.length && isNum(toks[j])) {
      const v = NUM_WORDS[toks[j]]
      if (v === 1000) { total += (cur || 1) * 1000; cur = 0 } else cur += v
      j++
      if (toks[j] === 'e' && isNum(toks[j + 1])) j++
    }
    out.push(String(total + cur))
    i = j
  }
  return out.join(' ')
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const word = (w: string) => new RegExp('(^|[^a-z0-9])' + esc(w) + '(?=$|[^a-z0-9])')

function mesIdx(w: string): number | null {
  let i = MESES.indexOf(w)
  if (i < 0) i = ABREV.indexOf(w)
  return i < 0 ? null : i + 1
}

/** Meses citados no texto, na ordem, como número 1–12 (com o ano opcional). */
function mesesNoTexto(t: string): { mo: number; year: number | null }[] {
  const re = new RegExp('\\b' + MES_RE + '\\b(?:\\s*(?:de\\s+)?(\\d{4}))?', 'g')
  const out: { mo: number; year: number | null }[] = []
  let m: RegExpExecArray | null
  while ((m = re.exec(t))) {
    const mo = mesIdx(m[1])
    if (mo) out.push({ mo, year: m[2] ? Number(m[2]) : null })
  }
  return out
}

const pad = (n: number) => String(n).padStart(2, '0')

/** Mês sem ano: o mais próximo de hoje (ou o próximo a partir de hoje, com preferFuture). */
function resolveMonth(mo: number, year: number | null, today: Month, preferFuture = false): Month {
  if (year) return `${year}-${pad(mo)}`
  const y = Number(today.slice(0, 4))
  const cand = `${y}-${pad(mo)}`
  if (preferFuture) return cand < today ? `${y + 1}-${pad(mo)}` : cand
  const idx = (m: Month) => Number(m.slice(0, 4)) * 12 + Number(m.slice(5, 7))
  const options = [`${y - 1}-${pad(mo)}`, cand, `${y + 1}-${pad(mo)}`]
  return options.reduce((best, m) => (Math.abs(idx(m) - idx(today)) < Math.abs(idx(best) - idx(today)) ? m : best))
}

function shiftDate(iso: string, days: number): string {
  const d = new Date(iso + 'T12:00:00')
  d.setDate(d.getDate() + days)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function validDate(y: number, m: number, d: number): boolean {
  if (m < 1 || m > 12 || d < 1) return false
  return d <= new Date(y, m, 0).getDate()
}

/** Acha jogadores citados: nome completo primeiro, depois primeiro ou último nome. */
export function findMembers(t: string, list: CopilotMember[]): CopilotMember[] {
  const full = list.filter(p => word(norm(p.name).trim()).test(t))
  if (full.length) {
    // "Marcos Paulo" e "Marcos" citados: fica o nome mais longo
    const longest = Math.max(...full.map(p => p.name.length))
    return full.filter(p => p.name.length === longest || !full.some(q => q !== p && norm(q.name).includes(norm(p.name))))
  }
  return list.filter(p => {
    const parts = norm(p.name).trim().split(/\s+/).filter(x => x.length > 2)
    if (!parts.length) return false
    return word(parts[0]).test(t) || (parts.length > 1 && word(parts[parts.length - 1]).test(t))
  })
}

function stripName(t: string, name: string): string {
  let out = t
  for (const p of norm(name).split(/\s+/).filter(Boolean)) out = out.replace(new RegExp(word(p).source, 'g'), '$1 ')
  return out
}

function guessCategory(t: string, custom: { id: string; name: string }[]): { category: string; customId: string | null; label: string } {
  const c = custom.find(c => word(norm(c.name)).test(t))
  if (c) return { category: 'other', customId: c.id, label: c.name }
  const map: [RegExp, string][] = [
    [/\bgoleiro/, 'goalkeeper'],
    [/\b(aluguel|campo|quadra|society)\b/, 'court_rental'],
    [/\b(bola|bolas|colete|coletes|material|uniforme|uniformes|rede|apito|bomba)\b/, 'equipment'],
    [/\b(agua|gelo|bebida|bebidas|cerveja|refri|refrigerante|churrasco|carne|confraternizacao|resenha)\b/, 'drinks'],
  ]
  const hit = map.find(([re]) => re.test(t))
  const category = hit ? hit[1] : 'other'
  return { category, customId: null, label: EXPENSE_CATEGORY_LABELS[category] }
}

function describeExpense(t: string, category: string): string {
  if (category === 'court_rental') return /\bquadra\b/.test(t) ? 'Aluguel da quadra' : 'Aluguel do campo'
  if (category === 'goalkeeper') return 'Goleiro'
  if (/\bbola/.test(t)) return 'Bolas'
  if (/\bcolete/.test(t)) return 'Coletes'
  if (/\b(agua|gelo)\b/.test(t)) return 'Água e gelo'
  if (/\bchurrasco\b/.test(t)) return 'Churrasco'
  if (/\b(arbitro|juiz)\b/.test(t)) return 'Arbitragem'
  return 'Despesa'
}

export function parseCommand(text: string, ctx: CopilotContext): ParseResult {
  const today = ctx.today
  const thisMonth = today.slice(0, 7)
  const t0 = ' ' + numerosPorExtenso(norm(text).replace(/[!?;]/g, ' ').replace(/[.,](?!\d)/g, ' ').replace(/\s+/g, ' ').trim()) + ' '
  let t = t0
  const err = (error: string): ParseResult => ({ ok: false, error })
  const G = { k: 'Grupo', v: ctx.groupName }
  const active = ctx.members

  if (!t0.trim()) return err('Escreva o que aconteceu. Ex.: “Marcos pagou novembro dia 25/12”.')

  // ── Novo valor de mensalidade ou avulso ──
  if (/\b(mensalidade|avulso)\b/.test(t0) && /\b(passa|passara|vai|sobe|subir|muda|mudar|aumenta|aumentar|fica|ficara|reajuste|reajusta|cai|baixa|novo valor)\b/.test(t0) && /\d/.test(t0)) {
    const kind: PriceKind = /\bmensalidade\b/.test(t0) ? 'mensalidade' : 'avulso'
    const nv = t0.replace(/\b\d{4}\b/g, ' ').match(/(\d+(?:[.,]\d{1,2})?)/)
    if (!nv) return err('Qual o novo valor? Ex.: “mensalidade passa para 90 a partir de janeiro”.')
    const amount = parseFloat(nv[1].replace(',', '.'))
    const ms = mesesNoTexto(t0)
    const from = ms.length ? resolveMonth(ms[0].mo, ms[0].year, thisMonth, true) : addMonths(thisMonth, 1)
    const previous = priceAt(ctx.prices, kind, from)
    return {
      ok: true,
      intent: { type: 'price', kind, amount, from, previous },
      rows: [
        { k: 'Ação', v: kind === 'mensalidade' ? 'Novo valor da mensalidade' : 'Novo valor do avulso' },
        { k: 'De', v: previous === null ? '—' : money(previous) },
        { k: 'Para', v: money(amount) },
        { k: 'A partir de', v: monthName(from, { capital: true }) },
        G,
      ],
    }
  }

  // ── Novo jogador ──
  if (/\b(adiciona|adicionar|adicione|cadastra|cadastrar|cadastre|inclui|incluir|inclua)\b/.test(t0)) {
    const nm = text.match(/(?:adiciona|adicionar|adicione|cadastra|cadastrar|cadastre|inclui|incluir|inclua)\s+(?:o\s+|a\s+)?(.+?)(?=\s+como\b|\s+no grupo|\s+tel|\s+\(|\s+\d|\s+a partir|\s+desde|$)/i)
    const name = nm ? nm[1].trim().replace(/\s+/g, ' ') : ''
    if (!name || name.split(' ').length < 2) return err('Qual o nome e sobrenome? Ex.: “adiciona Lucas Prado como mensalista”.')
    if (active.some(p => norm(p.name).trim() === norm(name))) return err(`${name} já está no grupo.`)
    const memberType = /\bavulso\b/.test(t0) ? 'avulso' : /\b(goleiro|isento)\b/.test(t0) ? 'isento' : 'mensalista'
    const phone = text.replace(/\D+/g, ' ').match(/\b\d{10,11}\b/)?.[0] || null
    const ms = mesesNoTexto(stripName(t0, name))
    const start = ms.length ? resolveMonth(ms[0].mo, ms[0].year, thisMonth) : addMonths(thisMonth, 1)
    const rows: Row[] = [{ k: 'Ação', v: 'Novo jogador' }, { k: 'Nome', v: name }, { k: 'Tipo', v: MEMBER_TYPE_LABELS[memberType] }]
    if (memberType === 'mensalista') rows.push({ k: 'Primeira mensalidade', v: monthName(start, { capital: true }) + (ms.length ? '' : ' (próximo mês)') })
    if (phone) rows.push({ k: 'Telefone', v: phone })
    rows.push(G)
    return { ok: true, intent: { type: 'add_member', name, memberType, start, phone }, rows }
  }

  // ── Avulso vira mensalista ──
  if (/\b(passou a|passa a|virou|vira|agora e|tornou|torna)\s+(se\s+)?mensalista\b/.test(t0)) {
    const l = findMembers(t0, active.filter(p => p.member_type === 'avulso'))
    if (l.length !== 1) return err(l.length ? 'Achei mais de um avulso com esse nome. Escreva nome e sobrenome.' : 'Não achei esse avulso no grupo.')
    const ms = mesesNoTexto(stripName(t0, l[0].name))
    const start = ms.length ? resolveMonth(ms[0].mo, ms[0].year, thisMonth) : addMonths(thisMonth, 1)
    return {
      ok: true,
      intent: { type: 'convert', memberId: l[0].id, name: l[0].name, start },
      rows: [{ k: 'Ação', v: 'Avulso vira mensalista' }, { k: 'Jogador', v: l[0].name }, { k: 'Primeira mensalidade', v: monthName(start, { capital: true }) }, G],
    }
  }

  // ── Dispensa no mês ──
  if (/\b(dispensa|dispensar|dispensado|dispensada|dispense|afastado|afastada|dm|departamento medico|lesionado|lesionada|machucado|machucada|contundido|viagem|viajando|viajou|nao vai pagar)\b/.test(t0)) {
    const l = findMembers(t0, active)
    if (l.length !== 1) return err(l.length ? `Achei mais de um: ${l.map(p => p.name).join(', ')}. Qual deles?` : 'Não achei esse jogador no grupo.')
    const p = l[0]
    if (p.member_type !== 'mensalista') return err(`${p.name} não é mensalista, não há mensalidade para dispensar.`)
    const reason: WaiverReason = /\b(dm|departamento medico|lesionado|lesionada|machucado|machucada|contundido)\b/.test(t0)
      ? 'DM'
      : /\b(afastado|afastada)\b/.test(t0) ? 'Afastado' : /\b(viagem|viajando|viajou)\b/.test(t0) ? 'Viagem' : 'Outro'
    const found = mesesNoTexto(stripName(t0, p.name)).map(x => resolveMonth(x.mo, x.year, thisMonth))
    const months = [...new Set(found.length ? found : [thisMonth])].sort()
    const fees = months.map(m => ctx.fees.find(f => f.member_id === p.id && f.reference_month === m) || null)
    const paid = months.filter((_, i) => fees[i]?.status === 'paid')
    if (paid.length) return err(`${p.name} já pagou ${paid.map(m => monthName(m, { year: false })).join(' e ')}. Desfaça o pagamento antes de dispensar.`)
    return {
      ok: true,
      intent: { type: 'waive', memberId: p.id, name: p.name, months, reason, feeIds: fees.map(f => f?.id || null) },
      rows: [
        { k: 'Ação', v: 'Dispensar mensalidade' },
        { k: 'Jogador', v: p.name },
        { k: months.length > 1 ? 'Meses' : 'Mês', v: months.map(m => monthName(m, { capital: true })).join(', ') },
        { k: 'Motivo', v: WAIVER_LABELS[reason] },
        G,
      ],
    }
  }

  // ── Data ──
  let date: string | null = null
  const ty = Number(today.slice(0, 4))
  const mkDate = (d: number, mo: number, y: number | null): string | null => {
    let year = y ?? ty
    if (year < 100) year += 2000
    if (!validDate(year, mo, d)) return null
    let iso = `${year}-${pad(mo)}-${pad(d)}`
    if (y === null && iso > shiftDate(today, 31)) iso = `${year - 1}-${pad(mo)}-${pad(d)}`
    return iso
  }
  let dm = t.match(new RegExp('\\b(?:dia|em|no dia)?\\s*(\\d{1,2})\\s+de\\s+' + MES_RE + '\\b(?:\\s+de\\s+(\\d{4}))?'))
  if (dm && Number(dm[1]) > 31) dm = null // "85 de novembro" é valor, não data
  if (dm) {
    date = mkDate(Number(dm[1]), mesIdx(dm[2])!, dm[3] ? Number(dm[3]) : null)
    if (!date) return err('Não entendi a data. Use, por exemplo, “dia 25/12”.')
    t = t.replace(dm[0], ' ')
  } else if ((dm = t.match(/\b(\d{1,2})\s*\/\s*(\d{1,2})(?:\s*\/\s*(\d{2,4}))?\b/))) {
    date = mkDate(Number(dm[1]), Number(dm[2]), dm[3] ? Number(dm[3]) : null)
    if (!date) return err('Não entendi a data. Use, por exemplo, “dia 25/12”.')
    t = t.replace(dm[0], ' ')
  } else if ((dm = t.match(/\b(?:dia|no dia)\s+(\d{1,2})\b/))) {
    const d = Number(dm[1])
    let iso = `${thisMonth}-${pad(d)}`
    if (iso > today) iso = `${addMonths(thisMonth, -1)}-${pad(d)}`
    const [yy, mm] = iso.split('-').map(Number)
    if (!validDate(yy, mm, d)) return err('Não entendi a data. Use, por exemplo, “dia 25/12”.')
    date = iso
    t = t.replace(dm[0], ' ')
  } else if (/\banteontem\b/.test(t)) date = shiftDate(today, -2)
  else if (/\bontem\b/.test(t)) date = shiftDate(today, -1)
  if (!date) date = today
  // ── Valor ──
  let amount: number | null = null
  const vm =
    t.match(/r\$\s*(\d+(?:[.,]\d{1,2})?)/) ||
    t.match(/\b(\d+(?:[.,]\d{1,2})?)\s*(?:reais|conto|contos|pila|pilas)\b/) ||
    t.match(/\b(?:gastei|gastamos|paguei|pagamos|pagou|foi|deu|custou|valor|de)\s+(?:o\s+|ao\s+|a\s+)?(\d{2,5}(?:[.,]\d{1,2})?)\b(?!\s*\/)/) ||
    t.match(/\b(\d{2,5}(?:[.,]\d{1,2})?)\s+(?:ao|pro|para o|pelo|pela|de|do|da|no|na|em)\b(?!\s*\d)/)
  if (vm) {
    amount = parseFloat(vm[1].replace(',', '.'))
    t = t.replace(vm[0], ' ')
  }

  const dateRow = formatDateBR(date)

  // ── Avulso do dia ──
  if (/\bavulso\b/.test(t0)) {
    const paid = /\b(pagou|pago|paga|pix|acertou)\b/.test(t0) && !/\b(nao pagou|nao pago|deve|devendo|fiado|pendente)\b/.test(t0)
    const value = amount ?? priceAt(ctx.prices, 'avulso', date.slice(0, 7)) ?? 0
    const l = findMembers(t, active)
    if (l.length > 1) return err(`Achei mais de um: ${l.map(p => p.name).join(', ')}. Qual deles?`)
    let memberId: string | null = null
    let name: string
    if (l.length === 1) {
      if (l[0].member_type !== 'avulso') return err(`${l[0].name} é ${MEMBER_TYPE_LABELS[l[0].member_type]?.toLowerCase() || 'mensalista'}, não avulso.`)
      memberId = l[0].id
      name = l[0].name
    } else {
      const nm = text.match(/^\s*(?:o\s+|a\s+)?(.+?)\s+(?:jogou|veio|participou|foi)\b/i)
      if (!nm) return err('Quem jogou de avulso? Ex.: “Pedro jogou de avulso hoje e pagou 30”.')
      name = nm[1].trim().replace(/\s+/g, ' ')
    }
    return {
      ok: true,
      intent: { type: 'guest', memberId, name, date, amount: value, paid },
      rows: [
        { k: 'Ação', v: 'Avulso do dia' + (memberId ? '' : ' (novo cadastro)') },
        { k: 'Jogador', v: name },
        { k: 'Jogo em', v: dateRow },
        { k: 'Valor', v: money(value) },
        { k: 'Situação', v: paid ? 'Pago' : 'Em aberto' },
        G,
      ],
    }
  }

  // ── Despesa ──
  const custom = ctx.customCategories || []
  const isExpense =
    /\b(gastei|gastamos|paguei|pagamos|despesa|comprei|compramos|aluguel|campo|quadra|bola|bolas|colete|coletes|agua|gelo|arbitro|juiz|churrasco|goleiro)\b/.test(t) ||
    custom.some(c => word(norm(c.name)).test(t))
  const hits = findMembers(t, active)
  if (!hits.length && isExpense) {
    if (amount === null) return err('Qual foi o valor dessa despesa? Ex.: “paguei 200 ao goleiro”.')
    const cat = guessCategory(t, custom)
    const description = cat.customId ? cat.label : describeExpense(t, cat.category)
    return {
      ok: true,
      intent: { type: 'expense', date, description, amount, category: cat.category, customCategoryId: cat.customId },
      rows: [
        { k: 'Tipo', v: 'Despesa (saída do caixa)' },
        { k: 'Descrição', v: description },
        { k: 'Categoria', v: cat.label },
        { k: 'Valor', v: money(amount) },
        { k: 'Data', v: dateRow },
        G,
      ],
    }
  }

  // ── Vários pagamentos numa frase: "Bruno, Diego e Rafael pagaram dezembro" ──
  if (hits.length > 1 && /(,|\se\s)/.test(t)) {
    const segs = t.split(/,|\se\s/).map(x => ' ' + x + ' ')
    const people: CopilotMember[] = []
    // As vírgulas já saíram na normalização: em cada trecho, tira primeiro os nomes completos
    // e depois procura nome ou sobrenome em cada palavra que sobrou.
    for (const seg of segs) {
      let rest = seg
      for (const p of active.filter(p => word(norm(p.name).trim()).test(seg))) {
        if (!people.includes(p)) people.push(p)
        rest = stripName(rest, p.name)
      }
      for (const w of rest.trim().split(/\s+/).filter(x => x.length > 2)) {
        const f = findMembers(' ' + w + ' ', active)
        if (f.length > 1) return err(`Achei mais de um: ${f.map(p => p.name).join(', ')}. Escreva nome e sobrenome.`)
        if (f.length === 1 && !people.includes(f[0])) people.push(f[0])
      }
    }
    if (people.length > 1) {
      const pos = (p: CopilotMember) => { const i = t.indexOf(norm(p.name).trim()); return i >= 0 ? i : t.indexOf(norm(p.name).split(/\s+/)[0]) }
      people.sort((a, b) => pos(a) - pos(b))
      let rest = t
      for (const p of people) rest = stripName(rest, p.name)
      const ms = mesesNoTexto(rest)
      const problems: string[] = []
      const items = people.map(p => {
        if (p.member_type !== 'mensalista') { problems.push(`${p.name} é ${MEMBER_TYPE_LABELS[p.member_type]?.toLowerCase() || p.member_type}`); return null }
        const mine = ctx.fees.filter(f => f.member_id === p.id)
        let month: Month
        if (ms.length) month = resolveMonth(ms[0].mo, ms[0].year, thisMonth)
        else {
          const open = mine.filter(f => f.status === 'pending' || f.status === 'overdue').sort((a, b) => (a.reference_month < b.reference_month ? -1 : 1))
          if (!open.length) { problems.push(`${p.name} não tem mensalidade em aberto`); return null }
          month = open[0].reference_month
        }
        const fee = mine.find(f => f.reference_month === month) || null
        if (fee?.status === 'paid') { problems.push(`${p.name} já pagou ${monthName(month, { year: false })}`); return null }
        if (fee && (fee.status === 'waived' || fee.status === 'dm_leave')) { problems.push(`${p.name} está dispensado em ${monthName(month, { year: false })}`); return null }
        return { memberId: p.id, name: p.name, month, feeId: fee?.id || null, amount: amount ?? priceAt(ctx.prices, 'mensalidade', month) ?? 0 }
      })
      if (problems.length) return err(problems.join('; ') + '. Tire esses da frase e tente de novo.')
      const list = items.filter((x): x is NonNullable<typeof x> => !!x)
      const total = list.reduce((s, x) => s + x.amount, 0)
      return {
        ok: true,
        intent: { type: 'fee_batch', date, items: list },
        rows: [
          { k: 'Ação', v: `${list.length} mensalidades pagas` },
          ...list.map(x => ({ k: x.name, v: `${monthName(x.month, { capital: true })} · ${money(x.amount)}` })),
          { k: 'Pago em', v: dateRow },
          { k: 'Total', v: money(total) },
          G,
        ],
      }
    }
  }

  // ── Pagamento de mensalidade ──
  if (!hits.length) return err('Não achei esse jogador no grupo. Confira o nome ou troque o grupo no topo.')
  if (hits.length > 1) return err(`Achei mais de um: ${hits.map(p => p.name).join(', ')}. Qual deles? Escreva nome e sobrenome.`)
  const p = hits[0]
  if (p.member_type === 'isento') return err(`${p.name} é isento da mensalidade. Nada a lançar.`)
  if (p.member_type === 'avulso') return err(`${p.name} é avulso. Para lançar o jogo: “${p.name.split(' ')[0]} jogou de avulso hoje e pagou ${priceAt(ctx.prices, 'avulso', thisMonth) ?? 30}”.`)

  const mine = ctx.fees.filter(f => f.member_id === p.id)
  const ms = mesesNoTexto(stripName(t, p.name))
  let month: Month
  let note = ''
  if (ms.length) {
    month = resolveMonth(ms[0].mo, ms[0].year, thisMonth)
  } else {
    const open = mine.filter(f => f.status === 'pending' || f.status === 'overdue').sort((a, b) => (a.reference_month < b.reference_month ? -1 : 1))
    if (!open.length) return err(`${p.name} não tem mensalidade em aberto. Diga o mês, ex.: “${p.name.split(' ')[0]} pagou ${monthName(addMonths(thisMonth, 1), { year: false })}”.`)
    month = open[0].reference_month
    note = ' (mais antiga em aberto)'
  }
  const start = p.joined_at ? toMonth(new Date(p.joined_at)) : null
  // Vários meses do mesmo jogador: "Marcos pagou novembro e dezembro" (o valor dito é dividido entre os meses)
  const months = [...new Set(ms.map(x => resolveMonth(x.mo, x.year, thisMonth)))].sort()
  if (months.length > 1) {
    const problems: string[] = []
    const items = months.map(m => {
      const f = mine.find(x => x.reference_month === m) || null
      if (!f && start && m < start) { problems.push(`${p.name} só começa a pagar em ${monthName(start)}`); return null }
      if (f?.status === 'paid') { problems.push(`${monthName(m, { year: false })} já consta pago`); return null }
      if (f && (f.status === 'waived' || f.status === 'dm_leave')) { problems.push(`${monthName(m, { year: false })} está dispensado`); return null }
      const each = amount != null ? Math.round((amount / months.length) * 100) / 100 : priceAt(ctx.prices, 'mensalidade', m) ?? 0
      return { memberId: p.id, name: p.name, month: m, feeId: f?.id || null, amount: each }
    })
    if (problems.length) return err(problems.join('; ') + '.')
    const list = items.filter((x): x is NonNullable<typeof x> => !!x)
    const total = list.reduce((s, x) => s + x.amount, 0)
    return {
      ok: true,
      intent: { type: 'fee_batch', date, items: list },
      rows: [
        { k: 'Jogador', v: p.name },
        ...list.map(x => ({ k: monthName(x.month, { capital: true }), v: money(x.amount) })),
        { k: 'Pago em', v: dateRow },
        { k: 'Total', v: money(total) },
        G,
      ],
    }
  }
  const fee = mine.find(f => f.reference_month === month) || null
  if (!fee && start && month < start) return err(`${p.name} só começa a pagar em ${monthName(start)}.`)
  if (fee?.status === 'paid') return err(`A mensalidade de ${monthName(month, { year: false })} do ${p.name} já consta paga${fee.paid_at ? ` em ${formatDateBR(fee.paid_at)}` : ''}.`)
  if (fee && (fee.status === 'waived' || fee.status === 'dm_leave')) return err(`${p.name} está dispensado em ${monthName(month, { year: false })}. Volte a cobrar na aba Cobranças antes de lançar.`)
  const value = amount ?? priceAt(ctx.prices, 'mensalidade', month) ?? 0
  return {
    ok: true,
    intent: { type: 'fee_payment', memberId: p.id, name: p.name, month, feeId: fee?.id || null, date, amount: value },
    rows: [
      { k: 'Jogador', v: p.name },
      { k: 'Mensalidade', v: monthName(month, { capital: true }) + note },
      { k: 'Pago em', v: dateRow },
      { k: 'Valor', v: money(value) },
      G,
    ],
  }
}
