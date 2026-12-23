'use client'

import Link from 'next/link'

import { FormularioEntrarAdmin } from '@/components/entrar-admin'
import { useIdioma } from '@/components/provedor-idioma'
import { SeletorIdioma } from '@/components/seletor-idioma'

export function PaginaEntrarBarberGold({
  barbeariaInicialSlug,
  rotaCliente,
  emailInicial,
  emailRecemConfirmado,
  abrirRecuperacao,
  senhaRecemRedefinida,
}: {
  barbeariaInicialSlug?: string
  rotaCliente: string
  emailInicial?: string
  emailRecemConfirmado?: boolean
  abrirRecuperacao?: boolean
  senhaRecemRedefinida?: boolean
}) {
  const { auth } = useIdioma()

  return (
    <div className="grid min-h-screen bg-background text-foreground lg:grid-cols-2">
      <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-border bg-surface-subtle p-10 lg:flex xl:p-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-brand-gold/[0.06] via-transparent to-black/20"
        />

        <div className="relative z-10 flex items-start justify-between gap-3">
          <Link href="/para-barbearias" className="inline-flex items-center">
            <img
              src="/brand/barbergold-logo-horizontal.png"
              alt={auth.comum.altLogo}
              className="h-11 w-auto object-contain"
            />
          </Link>
          <SeletorIdioma />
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
              {auth.entrar.asideTitulo}
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">{auth.entrar.asideDescricao}</p>
          </div>
        </div>

        <p className="relative z-10 text-xs text-text-subtle">{auth.comum.marca}</p>
      </aside>

      <main className="relative flex items-center justify-center px-4 py-10 sm:px-6 lg:px-10">
        <div className="absolute top-4 right-4 z-10 lg:hidden">
          <SeletorIdioma />
        </div>
        <FormularioEntrarAdmin
          barbeariaInicialSlug={barbeariaInicialSlug}
          rotaCliente={rotaCliente}
          emailInicial={emailInicial}
          emailRecemConfirmado={emailRecemConfirmado}
          abrirRecuperacao={abrirRecuperacao}
          senhaRecemRedefinida={senhaRecemRedefinida}
        />
      </main>
    </div>
  )
}
