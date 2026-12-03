import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { Consulta } from '@/components/consulta'
import { obterBarbeariaPublicaPorSlug } from '@/services/barbearias'

export const dynamic = 'force-dynamic'

interface Props {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const barbearia = await obterBarbeariaPublicaPorSlug(slug)
  if (!barbearia) return { title: 'Barbearia não encontrada | BarberGold' }
  return { title: `Meus horários | ${barbearia.nome}` }
}

export default async function BarbeariaConsultarPage({ params }: Props) {
  const { slug } = await params
  const barbearia = await obterBarbeariaPublicaPorSlug(slug)
  if (!barbearia) notFound()

  return <Consulta barbearia={barbearia} />
}
