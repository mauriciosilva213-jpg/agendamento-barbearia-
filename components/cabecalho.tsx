'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { BARBEARIA_PADRAO_ID } from '@/constants/barbearia'
import { rotasDaBarbearia } from '@/lib/tenant'

function extrairSlugDaRota(caminho: string): string {
  const match = caminho.match(/^\/b\/([a-z0-9-]+)(?:\/|$)/)
  return match?.[1] ?? BARBEARIA_PADRAO_ID
}

function ehRotaCliente(caminho: string): boolean {
  if (
    caminho === '/' ||
    caminho === '/agendar' ||
    caminho === '/consultar' ||
    caminho === '/para-barbearias' ||
    caminho === '/entrar' ||
    caminho === '/cadastro'
  ) {
    return true
  }
  return /^\/b\/[a-z0-9-]+(\/agendar|\/consultar)?$/.test(caminho)
}

function ehRotaPlataforma(caminho: string): boolean {
  return caminho === '/plataforma' || caminho.startsWith('/plataforma/')
}

function ehRotaAdmin(caminho: string): boolean {
  return caminho === '/admin' || /^\/b\/[a-z0-9-]+\/admin$/.test(caminho)
}

export function Cabecalho() {
  const caminho = usePathname()

  if (ehRotaCliente(caminho) || ehRotaAdmin(caminho)) {
    return null
  }

  // Área da plataforma: cabeçalho próprio com logotipo horizontal BarberGold.
  if (ehRotaPlataforma(caminho)) {
    return (
      <header className="border-b border-border bg-background/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3.5">
          <Link href="/para-barbearias" className="flex items-center gap-3">
            <img
              src="/brand/barbergold-logo-horizontal.png"
              alt="BarberGold"
              className="h-10 w-auto object-contain"
            />
            <span className="font-heading rounded-full border border-brand-gold/25 bg-card px-2.5 py-0.5 text-xs font-semibold tracking-wide text-brand-gold">
              Plataforma
            </span>
          </Link>
        </div>
      </header>
    )
  }

  const slug = extrairSlugDaRota(caminho)
  const rotas = rotasDaBarbearia(slug)

  return (
    <header className="border-b border-border bg-background/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-3xl items-center justify-center gap-3 px-4 py-3.5">
        <Link href={rotas.inicio} className="flex items-center gap-3">
          <img
            src="/brand/barbergold-logo-horizontal.png"
            alt="BarberGold"
            className="h-9 w-auto object-contain"
          />
        </Link>
      </div>
    </header>
  )
}
