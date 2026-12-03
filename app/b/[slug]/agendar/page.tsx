import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { Reserva } from '@/components/reserva'
import { obterBarbeariaPublicaPorSlug } from '@/services/barbearias'

export const dynamic = 'force-dynamic'

interface Props {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const barbearia = await obterBarbeariaPublicaPorSlug(slug)
  if (!barbearia) return { title: 'Barbearia não encontrada | BarberGold' }
  return { title: `Agendar | ${barbearia.nome}` }
}

export default async function BarbeariaAgendarPage({ params }: Props) {
  const { slug } = await params
  const barbearia = await obterBarbeariaPublicaPorSlug(slug)
  if (!barbearia) notFound()

  return <Reserva barbearia={barbearia} />
}
