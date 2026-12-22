import Link from 'next/link'
import { ArrowRight, Check, ChevronDown, FileText, Mic, Receipt, ShieldCheck, Sparkles, Trophy, Users, Wallet } from '@/components/fin/icons'
import { Logo } from '@/components/shared/logo'
import { Crest } from '@/components/fin/crest'
import { createClient as createPublicClient } from '@supabase/supabase-js'
import { brl, DEFAULT_SETTINGS, yearlySaving, type PlatformSettings } from '@/lib/saas/subscription'

// Preços vêm do painel do master; a página é refeita a cada 10 minutos.
export const revalidate = 600

async function getPricing(): Promise<PlatformSettings> {
  try {
    const sb = createPublicClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } })
    const { data } = await sb.from('platform_settings').select('monthly_price, yearly_price, trial_days, grace_days, pix_key, pix_key_type, pix_beneficiary_name, support_whatsapp').maybeSingle()
    return data ? { ...DEFAULT_SETTINGS, ...data, monthly_price: Number(data.monthly_price), yearly_price: Number(data.yearly_price) } : DEFAULT_SETTINGS
  } catch { return DEFAULT_SETTINGS }
}

// Página pública no tema Noite de jogo. Só promete o que o app faz hoje: nada de
// números de uso, depoimentos ou funções de jogo (ver PRODUCT.md).
// Jogadores e valores das prévias são fictícios.

const steps = [
  { n: '01', t: 'Monte o grupo', d: 'Nome, valores, vencimento, brasão e PIX, uma tela por vez. Leva uns 2 minutos.' },
  { n: '02', t: 'Lance pelo copiloto', d: 'Recebeu um PIX? Escreva ou fale “Bruno pagou dezembro”. Ele monta a ficha e você confirma.' },
  { n: '03', t: 'Mande o placar no grupo', d: 'Adimplentes × inadimplentes, ranking e prestação de contas num link, sem planilha.' },
]

const features = [
  { icon: Receipt, t: 'Cobranças do mês', d: 'Valor certo para cada mensalista, avulsos do dia e link de cobrança com PIX para o WhatsApp.' },
  { icon: Wallet, t: 'Caixa e despesas', d: 'Quadra, goleiro, material. As fixas entram sozinhas e o previsto × realizado aparece mês a mês.' },
  { icon: FileText, t: 'Prestação e relatório anual', d: 'Saldo anterior, entradas, saídas, médias mensais e PDF pronto para o grupo.' },
  { icon: Trophy, t: 'Placar e ranking', d: '3 pontos para quem paga em dia, 1 para atraso de até 10 dias. A resenha cobra por você.' },
  { icon: Users, t: 'Jogador sem login', d: 'Cada um recebe um link com o que deve, o recibo do que pagou e o PIX para copiar.' },
  { icon: ShieldCheck, t: 'Um grupo por vez', d: 'Organiza mais de uma pelada? Cada grupo tem seu caixa, seus administradores e seu brasão.' },
]

const faqs = (p: PlatformSettings) => [
  { q: 'Quanto custa?', a: `${p.trial_days} dias grátis para testar, sem cartão. Depois, ${brl(p.monthly_price)} por mês ou ${brl(p.yearly_price)} por ano, por grupo, com jogadores ilimitados. O pagamento é por PIX.` },
  { q: 'E se eu não renovar?', a: 'O grupo fica só para consulta: dá para ver tudo, mas não lançar. Nada é apagado, e ao renovar tudo volta a funcionar na hora.' },
  { q: 'Preciso instalar alguma coisa?', a: 'Não. Funciona no navegador do celular ou do computador. No iPhone e no Android dá para adicionar à tela de início como um app.' },
  { q: 'Os jogadores precisam criar conta?', a: 'Não. Só quem cuida do dinheiro entra no app. O grupo recebe os links da prestação de contas e do placar, que abrem sem login.' },
  { q: 'O placar mostra quem está devendo?', a: 'Mostra, se o administrador mandar o link: é o jogo do mês, adimplentes × inadimplentes. Telefone e chave PIX dos jogadores nunca aparecem.' },
  { q: 'Posso dividir a tesouraria com outra pessoa?', a: 'Sim. Um grupo pode ter mais de um administrador ou tesoureiro, e cada um vê só os grupos em que está.' },
  { q: 'Meus dados estão seguros?', a: 'Os dados ficam no Supabase, com regras de acesso por grupo: ninguém de fora mexe no caixa do seu grupo.' },
]

export default async function LandingPage() {
  const pricing = await getPricing()
  const saving = yearlySaving(pricing)
  return (
    <div className="noite-page flex min-h-dvh flex-col bg-[#0D0F26] text-[#EDEEF7]">
      {/* Brilho de refletor no topo */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[42rem] bg-[radial-gradient(60rem_28rem_at_75%_-10%,rgba(0,200,83,0.22),transparent_60%),radial-gradient(40rem_24rem_at_10%_0%,rgba(61,72,190,0.35),transparent_65%)]" />

      <header className="relative">
        <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Logo size="sm" variant="white" />
          <div className="flex items-center gap-1 sm:gap-2">
            <a href="#precos" className="hidden h-11 items-center rounded-xl px-3 text-base font-semibold text-white/85 hover:bg-white/10 hover:text-white sm:inline-flex">Preços</a>
            <Link href="/login" className="inline-flex h-11 items-center rounded-xl px-3 text-base font-semibold text-white/85 hover:bg-white/10 hover:text-white">Entrar</Link>
            <Link href="/register" className="inline-flex h-11 items-center rounded-xl bg-brand-green px-4 text-base font-bold text-brand-navy hover:bg-brand-green-light">Criar conta</Link>
          </div>
        </nav>

        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-20 pt-8 sm:px-6 md:grid-cols-[1.05fr_0.95fr] md:pb-28 md:pt-14">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[0.75rem] font-bold uppercase tracking-[0.14em] text-[#3DFF8E]">
              <span className="size-1.5 rounded-full bg-[#3DFF8E]" /> Tesouraria de pelada · {pricing.trial_days} dias grátis
            </p>
            <h1 className="mt-5 text-balance font-heading text-[3.5rem] font-extrabold uppercase leading-[0.92]">
              O caixa da pelada <span className="text-brand-green">no placar.</span>
            </h1>
            <p className="mt-5 max-w-xl text-[1.0625rem] leading-relaxed text-[#A3A8CC]">
              Mensalidades, avulsos e despesas num lugar só. Recebeu um PIX, fala com o copiloto. No fim do mês, o placar de quem pagou e a prestação de contas vão direto para o WhatsApp.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/register" className="inline-flex h-12 items-center gap-2 rounded-xl bg-brand-green px-6 text-base font-bold text-brand-navy shadow-[0_10px_30px_-10px_rgba(0,200,83,0.8)] hover:bg-brand-green-light">
                Criar meu grupo <ArrowRight className="size-5" />
              </Link>
              <Link href="/login" className="inline-flex h-12 items-center rounded-xl border border-white/20 px-6 text-base font-semibold hover:bg-white/10">Já tenho conta</Link>
            </div>
            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[0.9375rem] text-[#A3A8CC]">
              {['Sem cartão', 'Jogador não precisa de conta', 'Funciona no celular'].map(t => (
                <li key={t} className="flex items-center gap-1.5"><Check className="size-4 text-brand-green" />{t}</li>
              ))}
            </ul>
          </div>

          <Scoreboard />
        </div>
      </header>

      <main className="relative flex-1">
        {/* Como funciona */}
        <section className="border-y border-white/10 bg-[#11143A]/60">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
            <SectionTitle kicker="Como funciona" title="Três lances e o caixa está em dia." />
            <ol className="mt-10 grid gap-4 md:grid-cols-3">
              {steps.map(s => (
                <li key={s.n} className="relative overflow-hidden rounded-[1.25rem] border border-white/10 bg-[#161A3D] p-6">
                  <span aria-hidden className="absolute right-4 top-3 font-heading text-[3.5rem] font-extrabold leading-none text-white/[0.05]">{s.n}</span>
                  <span className="font-heading text-[1.375rem] font-extrabold text-brand-green">{s.n}</span>
                  <h3 className="mt-2 font-heading text-[1.375rem] font-extrabold uppercase">{s.t}</h3>
                  <p className="mt-2 text-[0.9375rem] leading-relaxed text-[#A3A8CC]">{s.d}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Copiloto + ranking */}
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 sm:px-6 md:grid-cols-2 md:py-28">
          <div>
            <SectionTitle kicker="Copiloto" title="Fale como fala no grupo." />
            <p className="mt-4 max-w-[34rem] text-[1.0625rem] leading-relaxed text-[#A3A8CC]">
              “Gastei 350 com o aluguel do campo”, “Eduardo está no DM em dezembro”, “mensalidade passa para 90 em janeiro”. Por texto ou por voz: ele monta a ficha, você confere e confirma. Errou? Desfaz.
            </p>
            <div className="mt-6 grid gap-2.5">
              {['Gastei 350 com o aluguel do campo', 'Pedro jogou de avulso hoje e pagou 30', 'Mensalidade passa para 90 em janeiro'].map((m, i) => (
                <p key={m} className={`w-fit max-w-full rounded-2xl rounded-br-md border border-white/10 bg-[#1B1F4B] px-4 py-2.5 text-[0.9375rem] ${i === 1 ? 'sm:ml-10' : ''}`}>{m}</p>
              ))}
            </div>
          </div>
          <CopilotCard />
        </section>

        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-20 sm:px-6 md:grid-cols-2 md:pb-28">
          <div className="md:order-2">
            <SectionTitle kicker="Placar e ranking" title="Quem paga em dia sobe na tabela." />
            <p className="mt-4 max-w-[34rem] text-[1.0625rem] leading-relaxed text-[#A3A8CC]">
              Cada mês é um jogo: adimplentes × inadimplentes. Pagou até o vencimento, 3 pontos. Até 10 dias de atraso, 1 ponto. Depois disso, zero. O ranking do ano fica no link do grupo e a resenha faz o resto.
            </p>
          </div>
          <RankingCard />
        </section>

        {/* Tudo o que vem no app */}
        <section className="border-y border-white/10 bg-[#11143A]/60">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
            <SectionTitle kicker="Escalação completa" title="Feito para o jeito que a pelada funciona." />
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {features.map(({ icon: I, t, d }) => (
                <div key={t} className="rounded-[1.25rem] border border-white/10 bg-[#161A3D] p-5">
                  <span className="grid size-11 place-items-center rounded-xl bg-brand-green/15 text-[#3DFF8E]"><I className="size-5" /></span>
                  <h3 className="mt-4 font-heading text-[1.25rem] font-extrabold">{t}</h3>
                  <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-[#A3A8CC]">{d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Preços */}
        <section id="precos" className="mx-auto max-w-6xl scroll-mt-8 px-4 pt-20 sm:px-6">
          <SectionTitle kicker="Preços" title="Um preço por grupo. Jogadores ilimitados." />
          <p className="mt-3 max-w-2xl text-[1.0625rem] text-[#A3A8CC]">Comece com {pricing.trial_days} dias grátis, sem cartão. Se não renovar, o grupo fica só para consulta e nada é apagado.</p>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {[
              { t: 'Anual', v: pricing.yearly_price, per: 'por ano', sub: `${brl(pricing.yearly_price / 12)} por mês`, tag: saving.months > 0 ? `${saving.months} meses grátis` : null, hi: true },
              { t: 'Mensal', v: pricing.monthly_price, per: 'por mês', sub: 'Cancele quando quiser', tag: null, hi: false },
            ].map(p => (
              <div key={p.t} className={`relative rounded-[1.25rem] border p-6 ${p.hi ? 'border-brand-green/60 bg-[#14203A] shadow-[0_0_0_1px_rgba(0,200,83,0.25)]' : 'border-white/10 bg-[#161A3D]'}`}>
                {p.tag && <span className="absolute right-5 top-5 rounded-full bg-brand-green px-2.5 py-1 text-[0.75rem] font-bold text-brand-navy">{p.tag}</span>}
                <p className="text-[0.75rem] font-bold uppercase tracking-[0.16em] text-[#3DFF8E]">{p.t}</p>
                <p className="mt-3 font-heading text-[2.75rem] font-extrabold leading-none">{brl(p.v)}</p>
                <p className="mt-1 text-[0.9375rem] text-[#A3A8CC]">{p.per} · {p.sub}</p>
                <ul className="mt-5 grid gap-2 text-[0.9375rem]">
                  {['Copiloto por texto e voz', 'Cobrança com link e PIX no WhatsApp', 'Placar, ranking e prestação de contas', 'Relatório anual em PDF'].map(x => (
                    <li key={x} className="flex items-start gap-2"><Check className="mt-0.5 size-5 shrink-0 text-[#3DFF8E]" />{x}</li>
                  ))}
                </ul>
                <Link href="/register" className={`mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl text-base font-bold ${p.hi ? 'bg-brand-green text-brand-navy hover:bg-brand-green-light' : 'border border-white/20 text-white hover:bg-white/10'}`}>
                  Testar {pricing.trial_days} dias grátis <ArrowRight className="size-5" />
                </Link>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
          <SectionTitle kicker="Dúvidas" title="Perguntas frequentes" />
          <div className="mt-8 divide-y divide-white/10 rounded-[1.25rem] border border-white/10 bg-[#161A3D]">
            {faqs(pricing).map(f => (
              <details key={f.q} className="group px-5 py-1">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 text-[1.0625rem] font-semibold [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <ChevronDown className="size-5 shrink-0 text-[#A3A8CC] transition-transform group-open:rotate-180" aria-hidden />
                </summary>
                <p className="pb-4 text-[0.9375rem] leading-relaxed text-[#A3A8CC]">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="px-4 pb-20 sm:px-6">
          <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[1.5rem] bg-[linear-gradient(120deg,#1B1F4B,#2D3278)] p-8 md:p-12">
            <div aria-hidden className="absolute -right-10 -top-10 size-64 rounded-full bg-brand-green/25 blur-3xl" />
            <div className="relative flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="font-heading text-[2.5rem] font-extrabold uppercase leading-none">Bora organizar o caixa?</h2>
                <p className="mt-3 text-[1.0625rem] text-white/80">Crie o grupo e lance o primeiro pagamento em poucos minutos. {pricing.trial_days} dias grátis.</p>
              </div>
              <Link href="/register" className="inline-flex h-12 shrink-0 items-center gap-2 rounded-xl bg-brand-green px-6 text-base font-bold text-brand-navy hover:bg-brand-green-light">
                Criar meu grupo <ArrowRight className="size-5" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-[0.9375rem] text-[#A3A8CC] sm:px-6">
          <Logo size="sm" variant="white" />
          <nav aria-label="Rodapé" className="flex flex-wrap items-center gap-x-1">
            <a href="#precos" className="inline-flex min-h-11 items-center px-2 hover:text-white">Preços</a>
            <Link href="/termos" className="inline-flex min-h-11 items-center px-2 hover:text-white">Termos de uso</Link>
            <Link href="/privacidade" className="inline-flex min-h-11 items-center px-2 hover:text-white">Privacidade</Link>
          </nav>
        </div>
      </footer>
    </div>
  )
}

function SectionTitle({ kicker, title }: { kicker: string; title: string }) {
  return (
    <div>
      <p className="text-[0.75rem] font-bold uppercase tracking-[0.16em] text-[#3DFF8E]">{kicker}</p>
      <h2 className="mt-2 max-w-2xl text-balance font-heading text-[2rem] font-extrabold uppercase leading-[1.02] sm:text-[2.5rem]">{title}</h2>
    </div>
  )
}

// Prévias do app, com jogadores fictícios.

function Scoreboard() {
  return (
    <div className="relative mx-auto w-full max-w-md" aria-label="Exemplo do placar do mês">
      <div className="rounded-[1.5rem] border border-white/10 bg-[#0A0C20] p-5 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.8),0_0_0_1px_rgba(0,200,83,0.08)]">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2.5">
            <Crest name="Pelada de Quinta" crest={{ style: 'coroa', palette: 'ametista' }} size={36} />
            <span>
              <b className="block font-heading text-[1.0625rem] font-extrabold uppercase leading-none">Pelada de Quinta</b>
              <span className="text-[0.75rem] text-[#A3A8CC]">Dezembro · 2º tempo</span>
            </span>
          </span>
          <span className="flex items-center gap-1.5 rounded-full bg-[#FF0039]/15 px-2.5 py-1 text-[0.75rem] font-bold text-[#FF5A7A]"><span className="size-1.5 animate-pulse rounded-full bg-[#FF0039]" />Ao vivo</span>
        </div>

        <div className="mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-2xl bg-[radial-gradient(ellipse_at_center,rgba(0,200,83,0.12),transparent_70%)] py-4 text-center">
          <div>
            <p className="font-heading text-[3.5rem] font-extrabold leading-none text-[#3DFF8E] tabular-nums">17</p>
            <p className="mt-1 text-[0.75rem] font-bold uppercase tracking-wider text-[#A3A8CC]">Adimplentes</p>
          </div>
          <span className="font-heading text-[2rem] font-extrabold text-white/30">×</span>
          <div>
            <p className="font-heading text-[3.5rem] font-extrabold leading-none text-[#FF5A7A] tabular-nums">5</p>
            <p className="mt-1 text-[0.75rem] font-bold uppercase tracking-wider text-[#A3A8CC]">Inadimplentes</p>
          </div>
        </div>

        <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-white/10">
          <span className="w-[71%] bg-brand-green" /><span className="w-[8%] bg-white/30" /><span className="flex-1 bg-[#FF0039]" />
        </div>
        <div className="mt-2 flex justify-between text-[0.75rem] text-[#A3A8CC]">
          <span>R$ 1.445 recebido</span><span>R$ 425 em aberto</span>
        </div>

        <ul className="mt-4 grid gap-2">
          {[
            { n: 'Bruno Dias', s: 'Pagou dia 08 · +3', c: 'text-[#3DFF8E]' },
            { n: 'Felipe Nunes', s: 'Pagou dia 12 · +1', c: 'text-[#FFC24D]' },
            { n: 'Diego Ramos', s: '11 dias de atraso', c: 'text-[#FF5A7A]' },
          ].map(r => (
            <li key={r.n} className="flex items-center justify-between rounded-xl bg-white/[0.04] px-3 py-2.5">
              <span className="flex items-center gap-2.5">
                <span className="grid size-8 place-items-center rounded-full bg-white/10 font-heading text-[0.9375rem] font-extrabold">{r.n.split(' ').map(p => p[0]).join('')}</span>
                <span className="text-[0.9375rem] font-semibold">{r.n}</span>
              </span>
              <span className={`text-[0.75rem] font-bold ${r.c}`}>{r.s}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

function CopilotCard() {
  return (
    <div className="mx-auto w-full max-w-sm rounded-[1.5rem] border border-white/10 bg-[#161A3D] p-4 shadow-[0_30px_60px_-24px_rgba(0,0,0,0.7)]" aria-label="Exemplo do copiloto">
      <div className="flex items-center gap-2 border-b border-white/10 pb-3">
        <span className="grid size-9 place-items-center rounded-full bg-brand-green/15 text-[#3DFF8E]"><Sparkles className="size-5" /></span>
        <p className="font-heading text-[1.25rem] font-extrabold">Copiloto</p>
      </div>
      <p className="ml-auto mt-4 w-fit max-w-[85%] rounded-2xl rounded-br-md bg-[#2D3278] px-4 py-2.5 text-[0.9375rem]">Bruno pagou dezembro dia 8</p>
      <div className="mt-3 rounded-2xl border border-white/10 bg-[#0D0F26] p-4">
        <p className="text-[0.75rem] font-bold uppercase tracking-wider text-[#A3A8CC]">Confere?</p>
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[0.9375rem]">
          <dt className="text-[#A3A8CC]">Jogador</dt><dd className="text-right font-semibold">Bruno Dias</dd>
          <dt className="text-[#A3A8CC]">Mês</dt><dd className="text-right font-semibold">Dezembro</dd>
          <dt className="text-[#A3A8CC]">Pago em</dt><dd className="text-right font-semibold">08/12</dd>
          <dt className="text-[#A3A8CC]">Valor</dt><dd className="text-right font-bold tabular-nums text-[#3DFF8E]">R$&nbsp;85,00</dd>
        </dl>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <span className="grid h-11 place-items-center rounded-xl border border-white/15 text-[0.9375rem] font-semibold">Corrigir</span>
          <span className="grid h-11 place-items-center rounded-xl bg-brand-green text-[0.9375rem] font-bold text-brand-navy">Confirmar</span>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2.5 text-[0.9375rem] text-[#A3A8CC]">
        <span className="flex-1">Escreva ou fale…</span>
        <span className="grid size-8 place-items-center rounded-full bg-brand-green text-brand-navy"><Mic className="size-4" aria-hidden /></span>
      </div>
    </div>
  )
}

function RankingCard() {
  const rows = [
    { n: 'Bruno Dias', p: 36, m: '#FFC24D' },
    { n: 'Felipe Nunes', p: 33, m: '#C9CEDB' },
    { n: 'Marcos Silva', p: 31, m: '#D98A4E' },
    { n: 'Rafael Costa', p: 27 },
    { n: 'Diego Ramos', p: 14 },
  ]
  return (
    <div className="mx-auto w-full max-w-sm rounded-[1.5rem] border border-white/10 bg-[#161A3D] p-5 md:order-1" aria-label="Exemplo do ranking dos pagadores">
      <div className="flex items-center justify-between">
        <p className="flex items-center gap-2 font-heading text-[1.25rem] font-extrabold"><Trophy className="size-5 text-[#FFC24D]" /> Ranking 2026</p>
        <span className="text-[0.75rem] font-bold uppercase tracking-wider text-[#A3A8CC]">Pontos</span>
      </div>
      <ol className="mt-4 grid gap-2">
        {rows.map((r, i) => (
          <li key={r.n} className="flex items-center gap-3 rounded-xl bg-white/[0.04] px-3 py-2.5">
            <span className="grid size-7 place-items-center rounded-full font-heading text-[0.9375rem] font-extrabold" style={r.m ? { background: r.m, color: '#0D0F26' } : { background: 'rgba(255,255,255,0.08)' }}>{i + 1}</span>
            <span className="flex-1 text-[0.9375rem] font-semibold">{r.n}</span>
            <span className="font-heading text-[1.25rem] font-extrabold tabular-nums">{r.p}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}
