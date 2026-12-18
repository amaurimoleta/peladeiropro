import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Minha situação | PeladeiroPro',
  robots: { index: false, follow: false },
}

export default function PlayerLayout({ children }: { children: React.ReactNode }) {
  return children
}
