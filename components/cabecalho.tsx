'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { cn } from '@/lib/utils'

const LINKS = [
  { href: '/', rotulo: 'Início' },
  { href: '/agendar', rotulo: 'Agendar' },
  { href: '/consultar', rotulo: 'Meus horários' },
  { href: '/admin', rotulo: 'Administração' },
]

export function Cabecalho() {
  const caminho = usePathname()

  if (caminho === '/' || caminho === '/agendar' || caminho === '/consultar') {
    return null
  }

  return (
    <header className="border-b border-white/10 bg-[#23202a]">
      <div className="mx-auto flex max-w-3xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
        <Link href="/" className="text-lg font-semibold tracking-tight text-[#e69b38]">
          João Guilherme Barbearia
        </Link>
        <nav className="flex flex-wrap gap-1" aria-label="Seções">
          {LINKS.map((link) => {
            const ativo = caminho === link.href
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  'rounded-lg px-3 py-2 text-sm transition',
                  ativo
                    ? 'bg-[#e69b38] font-medium text-[#1b1922]'
                    : 'text-white/70 hover:bg-white/10 hover:text-white',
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
