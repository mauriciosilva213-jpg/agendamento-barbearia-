'use client'

import Link from 'next/link'

import { FormularioCadastroBarbearia } from '@/components/cadastro-barbearia'
import { useIdioma } from '@/components/provedor-idioma'
import { SeletorIdioma } from '@/components/seletor-idioma'

export function PaginaCadastroBarberGold() {
  const { auth } = useIdioma()

  return (
    <div className="grid min-h-dvh bg-background text-foreground lg:grid-cols-2">
      <aside className="relative hidden flex-col justify-between border-r border-border bg-surface-subtle p-8 lg:flex xl:p-10">
        <img
          src="/brand/login-barbergold.jpg"
          alt="Profissional de barbearia apresentando a agenda BarberGold no tablet e no celular"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-background/85 via-background/35 to-background/90"
        />

        <div className="relative z-10 flex items-start justify-between gap-3">
          <Link href="/para-barbearias" className="inline-flex items-center">
            <img
              src="/brand/barbergold-logo-horizontal.png"
              alt={auth.comum.altLogo}
              className="h-10 w-auto object-contain drop-shadow"
            />
          </Link>
          <SeletorIdioma />
        </div>

        <div className="relative z-10 max-w-md space-y-2">
          <h2 className="font-heading text-xl font-bold tracking-tight text-foreground xl:text-2xl">
            {auth.cadastro.asideTitulo}
          </h2>
          <p className="text-xs leading-relaxed text-foreground/85 xl:text-sm">
            {auth.cadastro.asideDescricao}
          </p>
          <p className="pt-1 text-[11px] text-brand-gold/90">{auth.comum.marca}</p>
        </div>
      </aside>

      <main className="relative flex items-center justify-center px-4 py-6 sm:px-6 lg:px-8 lg:py-4">
        <div className="absolute top-4 right-4 z-10 lg:hidden">
          <SeletorIdioma />
        </div>
        <FormularioCadastroBarbearia />
      </main>
    </div>
  )
}
