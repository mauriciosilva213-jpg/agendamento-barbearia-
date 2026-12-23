import type { Metadata } from 'next'

import { PaginaCadastroBarberGold } from '@/components/pagina-cadastro-barbergold'

export const metadata: Metadata = {
  title: 'Cadastro de Barbearias | BarberGold Gestão Inteligente',
  description:
    'Solicite o cadastro da sua barbearia na plataforma BarberGold. Aprovação controlada e ambiente isolado.',
}

export default function PaginaCadastro() {
  return <PaginaCadastroBarberGold />
}
