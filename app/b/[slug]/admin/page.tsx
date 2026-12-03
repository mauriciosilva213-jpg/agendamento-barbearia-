import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { PainelAdmin } from '@/components/painel-admin'
import { obterBarbeariaPublicaPorSlug } from '@/services/barbearias'

export const dynamic = 'force-dynamic'

interface Props {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const barbearia = await obterBarbeariaPublicaPorSlug(slug)
  if (!barbearia) return { title: 'Barbearia não encontrada | BarberGold' }
  return { title: `Administração | ${barbearia.nome}` }
}

export default async function BarbeariaAdminPage({ params }: Props) {
  const { slug } = await params
  const barbearia = await obterBarbeariaPublicaPorSlug(slug)
  if (!barbearia) notFound()

  return <PainelAdmin barbearia={barbearia} />
}
