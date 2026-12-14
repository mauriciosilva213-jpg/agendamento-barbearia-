import type { Metadata } from 'next'

import { PaginaComercialBarberGold } from '@/components/pagina-comercial-barbergold'

export const metadata: Metadata = {
  title: 'BarberGold para Barbearias | Gestão Inteligente',
  description:
    'Gold Start R$ 29,90 (1 barbeiro), Gold Pro R$ 79,90 e Gold Premium R$ 99,90. Gestão que acompanha o ritmo da sua barbearia.',
}

export default function PaginaParaBarbearias() {
  return <PaginaComercialBarberGold />
}
