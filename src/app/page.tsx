import Link from 'next/link'
import { ArrowRight, Check, ChevronDown, Mic, Sparkles } from 'lucide-react'
import { Logo } from '@/components/shared/logo'

// Página pública. Só promete o que o app faz hoje: nada de números de uso,
// depoimentos ou funções de jogo (ver PRODUCT.md).

const extras = [
  { t: 'Valor com histórico', d: 'A mensalidade subiu de 70 para 80 em março? Cada mês é cobrado pelo valor que valia nele.' },
  { t: 'Dispensa com motivo', d: 'DM, afastado ou viajando: o jogador sai da cobrança só naquele mês, e o motivo fica registrado.' },
  { t: 'Goleiro isento', d: 'Quem não paga fica no grupo sem gerar cobrança nem aparecer como devedor.' },
  { t: 'Avulsos do dia', d: 'Quem jogou uma vez paga o avulso. Se virar mensalista, é um toque.' },
  { t: 'Despesas por categoria', d: 'Quadra, goleiro, material, confraternização. As fixas entram sozinhas todo mês.' },
  { t: 'Um grupo por vez', d: 'Organiza mais de uma pelada? Troque de grupo no topo; cada um tem seu caixa.' },
]

const faqs = [
  { q: 'Quanto custa?', a: 'Nada. O PeladeiroPro é gratuito, sem cartão de crédito.' },
  { q: 'Preciso instalar alguma coisa?', a: 'Não. Funciona no navegador do celular ou do computador. Se quiser, dá para adicionar à tela inicial como um app.' },
  { q: 'Os jogadores precisam criar conta?', a: 'Não. Só quem cuida do dinheiro entra no app. O grupo recebe o link da prestação de contas, que abre sem login.' },
  { q: 'O link público mostra quem está devendo?', a: 'Não. Ele mostra entradas, saídas, saldo e quantos pagaram, sem nomes. Os nomes ficam só para quem administra.' },
  { q: 'Posso dividir a tesouraria com outra pessoa?', a: 'Sim. Um grupo pode ter mais de um administrador ou tesoureiro, e cada um vê só os grupos em que está.' },
  { q: 'Meus dados estão seguros?', a: 'Os dados ficam no Supabase, com regras de acesso por grupo: ninguém de fora vê o caixa do seu grupo.' },
]

export default function LandingPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <header className="gradient-brand text-white">
        <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Logo size="sm" variant="white" />
          <div className="flex items-center gap-1 sm:gap-2">
            <Link href="/login" className="inline-flex h-11 items-center rounded-xl px-3 text-base font-semibold text-white/90 hover:bg-white/10 hover:text-white">
              Entrar
            </Link>
            <Link href="/register" className="inline-flex h-11 items-center rounded-xl bg-brand-green px-4 text-base font-bold text-brand-navy hover:bg-brand-green-light">
              Criar conta
            </Link>
          </div>
        </nav>

        {/* Hero: a promessa e o app funcionando */}
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-20 pt-10 sm:px-6 md:grid-cols-[1.1fr_0.9fr] md:pb-28 md:pt-16">
          <div>
            <h1 className="text-balance font-heading text-[2.5rem] font-extrabold leading-[1.05] tracking-tight sm:text-[2.75rem]">
              A tesouraria da pelada, sem planilha e sem climão.
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/80">
              Mensalidades, avulsos e despesas do grupo num lugar só. Recebeu um PIX? Escreva “Bruno pagou dezembro” e pronto. No fim do mês, a prestação de contas vai para o WhatsApp.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/register" className="inline-flex h-12 items-center gap-2 rounded-xl bg-brand-green px-6 text-base font-bold text-brand-navy shadow-[0_8px_24px_-8px_rgba(0,200,83,0.6)] hover:bg-brand-green-light">
                Criar meu grupo <ArrowRight className="size-5" />
              </Link>
              <Link href="/login" className="inline-flex h-12 items-center rounded-xl border border-white/25 px-6 text-base font-semibold hover:bg-white/10">
                Já tenho conta
              </Link>
            </div>
            <p className="mt-4 text-sm text-white/70">Grátis. Sem cartão. Jogador não precisa de conta.</p>
          </div>

          <CopilotPreview />
        </div>
      </header>

      <main className="flex-1">
        {/* O que o app faz, em três movimentos */}
        <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 md:py-28">
          <h2 className="max-w-2xl text-balance font-heading text-[1.75rem] font-extrabold leading-tight tracking-tight text-brand-navy dark:text-white sm:text-[2.5rem]">
            Do PIX recebido ao saldo do mês, sem conta de cabeça.
          </h2>

          <div className="mt-14 grid gap-16 md:gap-24">
            <Row
              title="Quem pagou, quem deve, num relance"
              text="As cobranças do mês saem com o valor certo para cada mensalista. Pagou, marcou. Atrasou, fica em vermelho. Dá para marcar vários de uma vez depois do jogo."
              visual={<FeesPreview />}
            />
            <Row
              flip
              title="Fale com o copiloto como fala no grupo"
              text="“Gastei 350 com o aluguel do campo”, “Eduardo está no DM em dezembro”, “mensalidade passa para 90 em janeiro”. O copiloto monta a ficha, você confere e confirma. Errou? Desfaz."
              visual={<CopilotChips />}
            />
            <Row
              title="Prestação de contas que ninguém contesta"
              text="Saldo anterior, entradas, saídas por categoria e saldo final, com as médias dos últimos meses. Um link público, sem nomes de quem deve, pronto para o grupo."
              visual={<ReportPreview />}
            />
          </div>
        </section>

        {/* Detalhes que fazem diferença no dia a dia */}
        <section className="border-y bg-muted/40">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <h2 className="font-heading text-[1.75rem] font-extrabold tracking-tight text-brand-navy dark:text-white">Feito para o jeito que a pelada funciona</h2>
            <dl className="mt-10 grid gap-x-12 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {extras.map(e => (
                <div key={e.t} className="flex gap-3">
                  <Check className="mt-1 size-5 shrink-0 text-brand-green" aria-hidden />
                  <div>
                    <dt className="text-lg font-bold text-brand-navy dark:text-white">{e.t}</dt>
                    <dd className="mt-1 text-base leading-relaxed text-muted-foreground">{e.d}</dd>
                  </div>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
          <h2 className="font-heading text-[1.75rem] font-extrabold tracking-tight text-brand-navy dark:text-white">Perguntas frequentes</h2>
          <div className="mt-8 divide-y rounded-2xl border bg-card">
            {faqs.map(f => (
              <details key={f.q} className="group px-5 py-1">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 text-base font-semibold [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <ChevronDown className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
                </summary>
                <p className="pb-4 text-base leading-relaxed text-muted-foreground">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="gradient-brand text-white">
          <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-4 py-16 sm:px-6 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="font-heading text-[1.75rem] font-extrabold tracking-tight">Bora organizar o caixa?</h2>
              <p className="mt-2 text-lg text-white/80">Crie o grupo, cadastre os mensalistas e lance o primeiro pagamento em poucos minutos.</p>
            </div>
            <Link href="/register" className="inline-flex h-12 shrink-0 items-center gap-2 rounded-xl bg-brand-green px-6 text-base font-bold text-brand-navy hover:bg-brand-green-light">
              Criar meu grupo <ArrowRight className="size-5" />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-sm text-muted-foreground sm:px-6">
          <Logo size="sm" />
          <p>PeladeiroPro · tesouraria de pelada, gratuita.</p>
        </div>
      </footer>
    </div>
  )
}

function Row({ title, text, visual, flip }: { title: string; text: string; visual: React.ReactNode; flip?: boolean }) {
  return (
    <div className="grid items-center gap-8 md:grid-cols-2 md:gap-16">
      <div className={flip ? 'md:order-2' : ''}>
        <h3 className="text-balance font-heading text-2xl font-extrabold tracking-tight text-brand-navy dark:text-white">{title}</h3>
        <p className="mt-3 max-w-[34rem] text-lg leading-relaxed text-muted-foreground">{text}</p>
      </div>
      <div className={flip ? 'md:order-1' : ''}>{visual}</div>
    </div>
  )
}

// Prévias do app com jogadores fictícios.

function CopilotPreview() {
  return (
    <div className="mx-auto w-full max-w-sm rounded-[1.75rem] bg-white p-4 text-foreground shadow-[0_30px_60px_-20px_rgba(0,0,0,0.5)] dark:bg-card" aria-label="Exemplo do copiloto">
      <div className="flex items-center gap-2 border-b pb-3">
        <span className="grid size-9 place-items-center rounded-full bg-brand-green/15 text-brand-green"><Sparkles className="size-5" /></span>
        <p className="text-base font-bold text-brand-navy dark:text-white">Copiloto</p>
      </div>
      <p className="ml-auto mt-4 w-fit max-w-[85%] rounded-2xl rounded-br-md bg-brand-navy px-4 py-2.5 text-base text-white">Bruno pagou dezembro dia 8</p>
      <div className="mt-3 rounded-2xl border bg-muted/40 p-4">
        <p className="text-sm font-semibold text-muted-foreground">Confere?</p>
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-base">
          <dt className="text-muted-foreground">Jogador</dt><dd className="text-right font-semibold">Bruno Dias</dd>
          <dt className="text-muted-foreground">Mês</dt><dd className="text-right font-semibold">Dezembro</dd>
          <dt className="text-muted-foreground">Pago em</dt><dd className="text-right font-semibold">08/12</dd>
          <dt className="text-muted-foreground">Valor</dt><dd className="text-right font-bold tabular-nums txt-gramado">R$&nbsp;85,00</dd>
        </dl>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <span className="grid h-11 place-items-center rounded-xl border text-base font-semibold">Corrigir</span>
          <span className="grid h-11 place-items-center rounded-xl bg-brand-green text-base font-bold text-brand-navy">Confirmar</span>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2 rounded-xl border px-3 py-2 text-base text-muted-foreground">
        <span className="flex-1">Escreva ou fale…</span>
        <Mic className="size-5" aria-hidden />
      </div>
    </div>
  )
}

function FeesPreview() {
  const rows = [
    { n: 'Bruno Dias', s: 'Pago em 08/12', v: '85,00', c: 'pago', l: 'Pago' },
    { n: 'Diego Ramos', s: 'Venceu 10/12', v: '85,00', c: 'aberto', l: 'Atrasado' },
    { n: 'Eduardo Lima', s: 'Departamento médico', v: '—', c: 'disp', l: 'DM' },
    { n: 'Felipe Nunes', s: 'Pago em 09/12', v: '85,00', c: 'pago', l: 'Pago' },
  ]
  return (
    <div className="card-modern overflow-hidden p-0">
      <div className="border-b p-4">
        <div className="flex items-baseline justify-between">
          <p className="text-base font-bold text-brand-navy dark:text-white">Dezembro</p>
          <p className="text-sm text-muted-foreground"><span className="font-heading text-xl font-extrabold text-brand-navy dark:text-white">2</span> de 3 pagas</p>
        </div>
        <div className="mt-2 h-2.5 rounded-full bg-[#FFE5EA] dark:bg-debito/20"><div className="h-2.5 w-2/3 rounded-full bg-brand-green" /></div>
      </div>
      <ul className="divide-y">
        {rows.map(r => (
          <li key={r.n} className="flex items-center gap-3 px-4 py-3">
            <span className="min-w-0 flex-1">
              <span className="block text-base font-medium">{r.n}</span>
              <span className="block text-sm text-muted-foreground">{r.s}</span>
            </span>
            <span className="flex flex-col items-end gap-1">
              <span className="whitespace-nowrap text-base font-semibold tabular-nums">{r.v === '—' ? '—' : <>R$&nbsp;{r.v}</>}</span>
              <span className={`chip chip-${r.c}`}>{r.l}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function CopilotChips() {
  const msgs = ['Gastei 350 com o aluguel do campo', 'Eduardo está no DM em dezembro', 'Pedro jogou de avulso hoje e pagou 30', 'Mensalidade passa para 90 em janeiro']
  return (
    <div className="grid gap-3">
      {msgs.map((m, i) => (
        <p key={m} className={`w-fit max-w-full rounded-2xl rounded-br-md bg-brand-navy px-4 py-3 text-base text-white shadow-sm ${i % 2 ? 'sm:ml-12' : ''}`}>{m}</p>
      ))}
    </div>
  )
}

function ReportPreview() {
  return (
    <div className="gradient-brand rounded-2xl p-6 text-white shadow-lg">
      <p className="text-sm font-medium text-white/75">Dezembro de 2026</p>
      <dl className="mt-3 grid gap-2 text-base">
        <div className="flex justify-between gap-3"><dt className="text-white/80">Saldo anterior</dt><dd className="tabular-nums">R$&nbsp;615,00</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-white/80">Entradas</dt><dd className="font-semibold tabular-nums text-brand-green-light">+&nbsp;R$&nbsp;365,00</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-white/80">Saídas</dt><dd className="font-semibold tabular-nums text-[#FF8FA3]">−&nbsp;R$&nbsp;520,00</dd></div>
      </dl>
      <div className="mt-4 border-t border-white/15 pt-4">
        <p className="text-base font-semibold">Saldo final</p>
        <p className="font-heading text-[2.5rem] font-extrabold leading-none tabular-nums">R$&nbsp;460,00</p>
      </div>
    </div>
  )
}
