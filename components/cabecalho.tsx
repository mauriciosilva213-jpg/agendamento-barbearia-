'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { BARBEARIA_PADRAO, BARBEARIA_PADRAO_ID } from '@/constants/barbearia'
import { rotasDaBarbearia } from '@/lib/tenant'
import { cn } from '@/lib/utils'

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

export function Cabecalho() {
  const caminho = usePathname()

  if (ehRotaCliente(caminho)) {
    return null
  }

  // Área da plataforma: cabeçalho próprio com logotipo horizontal BarberGold.
  if (ehRotaPlataforma(caminho)) {
    return (
      <header className="border-b border-border bg-background/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3.5">
          <Link href="/plataforma" className="flex items-center gap-3">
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
  const tituloContexto = slug === BARBEARIA_PADRAO_ID ? BARBEARIA_PADRAO.nome : 'Administração'

  const links = [
    { href: rotas.inicio, rotulo: 'Início' },
    { href: rotas.agendar, rotulo: 'Agendar' },
    { href: rotas.consultar, rotulo: 'Meus horários' },
    { href: rotas.admin, rotulo: 'Administração' },
  ]

  return (
    <header className="border-b border-border bg-background/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-3xl flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <Link href={rotas.inicio} className="flex items-center gap-3">
          <img
            src="/brand/barbergold-logo-horizontal.png"
            alt="BarberGold"
            className="h-9 w-auto object-contain"
          />
          <span className="font-heading border-l border-border pl-3 text-sm font-semibold tracking-tight text-foreground/90">
            {tituloContexto}
          </span>
        </Link>
        <nav className="flex flex-wrap gap-1.5" aria-label="Seções">
          {links.map((link) => {
            const ativo = caminho === link.href
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  'font-heading rounded-lg px-3 py-2 text-sm transition',
                  ativo
                    ? 'bg-primary font-semibold text-primary-foreground'
                    : 'text-muted-foreground hover:bg-card hover:text-foreground',
                )}
                aria-current={ativo ? 'page' : undefined}
              >
                {link.rotulo}
              </Link>
            )
          })}
        </nav>
      </div>
    </header>
  )
}
