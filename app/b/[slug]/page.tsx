import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { PaginaInicial } from '@/components/pagina-inicial'
import { obterBarbeariaPublicaPorSlug } from '@/services/barbearias'

export const dynamic = 'force-dynamic'

interface Props {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const barbearia = await obterBarbeariaPublicaPorSlug(slug)
  if (!barbearia) return { title: 'Barbearia não encontrada | BarberGold' }
  return {
    title: `${barbearia.nome} | Agendamento`,
    description: `Agende seu atendimento na ${barbearia.nome} pela plataforma BarberGold.`,
  }
}

export default async function BarbeariaPage({ params }: Props) {
  const { slug } = await params
  const barbearia = await obterBarbeariaPublicaPorSlug(slug)
  if (!barbearia) notFound()

  return <PaginaInicial barbearia={barbearia} />
}
