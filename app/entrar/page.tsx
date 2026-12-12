import type { Metadata } from 'next'
import Link from 'next/link'

import { FormularioEntrarAdmin } from '@/components/entrar-admin'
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
    <div className="grid min-h-screen bg-background text-foreground lg:grid-cols-2">
      {/* Painel esquerdo institucional BarberGold */}
      <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-border bg-surface-subtle p-10 lg:flex xl:p-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-brand-gold/[0.06] via-transparent to-black/20"
        />

        <div className="relative z-10">
          <Link href="/para-barbearias" className="inline-flex items-center">
            <img
              src="/brand/barbergold-logo-horizontal.png"
              alt="BarberGold Gestão Inteligente"
              className="h-11 w-auto object-contain"
            />
          </Link>
        </div>

        <div className="relative z-10 my-auto flex flex-col items-center gap-6 py-8">
          <div className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-brand-gold/20 bg-card shadow-md shadow-black/25">
            <img
              src="/brand/login-barbergold.jpg"
              alt="Profissional de barbearia apresentando a agenda BarberGold no tablet e no celular"
              className="aspect-[4/3] w-full object-cover object-center"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background/45 via-transparent to-transparent"
            />
          </div>

          <div className="max-w-lg space-y-2 text-center">
            <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground">
              Gestão inteligente para a rotina da sua barbearia.
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Acompanhe agenda, serviços, profissionais e atendimento em um ambiente exclusivo e
              isolado para o seu estabelecimento.
            </p>
          </div>
        </div>

        <p className="relative z-10 text-xs text-text-subtle">
          BarberGold · Gestão Inteligente
        </p>
      </aside>

      {/* Painel direito com formulário de login */}
      <main className="flex items-center justify-center px-4 py-10 sm:px-6 lg:px-10">
        <FormularioEntrarAdmin
          barbeariaInicialSlug={barbeariaValida}
          rotaCliente={rotaCliente}
          emailInicial={emailInicial}
          emailRecemConfirmado={emailConfirmado}
          abrirRecuperacao={abrirRecuperacao}
          senhaRecemRedefinida={senhaRecemRedefinida}
        />
      </main>
    </div>
  )
}
