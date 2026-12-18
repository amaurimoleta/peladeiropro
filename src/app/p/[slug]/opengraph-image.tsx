import { ImageResponse } from 'next/og'
import { createClient } from '@supabase/supabase-js'
import { type LedgerData, balanceUntil, monthName, money, toMonth } from '@/lib/finance/core'

// Prévia do link quando colado no WhatsApp: grupo, mês e saldo (os mesmos dados da página pública, sem nomes).
export const alt = 'Prestação de contas do grupo no PeladeiroPro'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'
export const revalidate = 3600

type PublicReport = Omit<LedgerData, 'initial_balance'> & { group: { name: string; initial_balance: number | null } }

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)
  const { data } = await supabase.rpc('get_public_report', { p_slug: slug })
  const r = data as PublicReport | null
  const month = toMonth(new Date())
  const name = r?.group?.name?.trim() || 'Grupo'
  const saldo = r
    ? balanceUntil({ initial_balance: Number(r.group.initial_balance) || 0, fees: r.fees || [], guests: r.guests || [], expenses: r.expenses || [], revenues: r.revenues || [] }, month)
    : null

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 72, background: 'linear-gradient(135deg, #1B1F4B 0%, #2D3278 100%)', color: 'white', fontFamily: 'sans-serif' }}>
        <div style={{ display: 'flex', fontSize: 34, fontWeight: 800, letterSpacing: -0.5 }}>
          <span>Peladeiro</span><span style={{ color: '#00E676' }}>Pro</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', fontSize: 30, color: 'rgba(255,255,255,0.75)' }}>{`Prestação de contas · ${monthName(month, { capital: true })}`}</div>
          <div style={{ display: 'flex', fontSize: 76, fontWeight: 800, lineHeight: 1.05, marginTop: 12 }}>{name}</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ fontSize: 28, color: 'rgba(255,255,255,0.75)' }}>Saldo em caixa</div>
            <div style={{ display: 'flex', fontSize: 88, fontWeight: 800, color: saldo !== null && saldo < 0 ? '#FF8FA3' : 'white' }}>
              {saldo === null ? '—' : (saldo < 0 ? '− ' : '') + money(Math.abs(saldo)).replace('\u00A0', ' ')}
            </div>
          </div>
          <div style={{ display: 'flex', fontSize: 28, color: '#00E676', fontWeight: 700 }}>Toque para ver o detalhe</div>
        </div>
      </div>
    ),
    size,
  )
}
