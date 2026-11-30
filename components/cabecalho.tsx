'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { cn } from '@/lib/utils'

const LINKS = [
  { href: '/', rotulo: 'Agendar' },
  { href: '/consultar', rotulo: 'Meus horários' },
  { href: '/admin', rotulo: 'Administração' },
]

export function Cabecalho() {
  const caminho = usePathname()

  return (
    <header className="border-b border-border">
      <div className="mx-auto flex max-w-3xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          Barbearia
        </Link>
        <nav className="flex flex-wrap gap-1" aria-label="Seções">
          {LINKS.map((link) => {
            const ativo = caminho === link.href
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  'rounded-lg px-3 py-2 text-sm',
                  ativo
                    ? 'bg-foreground text-background'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground',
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
