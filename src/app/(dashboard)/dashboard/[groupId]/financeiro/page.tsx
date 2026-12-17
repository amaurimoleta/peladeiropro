import { redirect } from 'next/navigation'

// Endereço antigo: leva para a tela nova.
export default async function Page({ params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params
  redirect(`/dashboard/${groupId}/cobrancas`)
}
