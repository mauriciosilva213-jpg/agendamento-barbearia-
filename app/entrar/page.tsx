import type { Metadata } from 'next'

import { PaginaEntrarBarberGold } from '@/components/pagina-entrar-barbergold'
import { ROTA_CLIENTE_DEMO } from '@/constants/barbearia'
import { rotasDaBarbearia, slugValido } from '@/lib/tenant'

export const metadata: Metadata = {
  title: 'Entrar | BarberGold Gestão Inteligente',
  description: 'Acesse o painel administrativo da sua barbearia na plataforma BarberGold.',
}

export default async function PaginaEntrar({
  searchParams,
}: {
  searchParams: Promise<{
    barbearia?: string
    emailConfirmado?: string
    email?: string
    recuperar?: string
    senhaRedefinida?: string
  }>
}) {
  const params = await searchParams
  const slugBruto = params.barbearia?.trim().toLowerCase()
  const barbeariaValida = slugBruto && slugValido(slugBruto) ? slugBruto : undefined
  const rotaCliente = barbeariaValida ? rotasDaBarbearia(barbeariaValida).inicio : ROTA_CLIENTE_DEMO
  const emailConfirmado = params.emailConfirmado === '1'
  const emailInicial = params.email?.trim().toLowerCase() || undefined
  const abrirRecuperacao = params.recuperar === '1'
  const senhaRecemRedefinida = params.senhaRedefinida === '1'

  return (
    <PaginaEntrarBarberGold
      barbeariaInicialSlug={barbeariaValida}
      rotaCliente={rotaCliente}
      emailInicial={emailInicial}
      emailRecemConfirmado={emailConfirmado}
      abrirRecuperacao={abrirRecuperacao}
      senhaRecemRedefinida={senhaRecemRedefinida}
    />
  )
}
