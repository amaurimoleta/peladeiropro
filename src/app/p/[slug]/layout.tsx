import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'

type Props = {
  params: Promise<{ slug: string }>
  children: React.ReactNode
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const supabase = await createClient()

  const { data: name } = await supabase.rpc('get_public_group_name', { p_slug: slug })

  if (!name) {
    return {
      title: 'Grupo não encontrado | PeladeiroPro',
    }
  }

  const group = { name: String(name).trim(), description: null as string | null }
  const title = `${group.name} | PeladeiroPro`
  const description =
    group.description ||
    `Acompanhe a prestação de contas do grupo ${group.name} no PeladeiroPro`

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'website',
      siteName: 'PeladeiroPro',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  }
}

export default function SlugLayout({ children }: Props) {
  return children
}
