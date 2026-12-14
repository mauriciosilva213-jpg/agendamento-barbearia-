'use client'

import { useIdioma } from '@/components/provedor-idioma'
import type { Idioma } from '@/constants/i18n'
import { cn } from '@/lib/utils'

const OPCOES: Idioma[] = ['pt-BR', 'en']

export function SeletorIdioma({ className }: { className?: string }) {
  const { idioma, setIdioma, t } = useIdioma()

  return (
    <div
      role="group"
      aria-label={t.seletor.aria}
      className={cn(
        'inline-flex items-center rounded-full border border-border bg-surface-subtle p-0.5',
        className,
      )}
    >
      {OPCOES.map((opcao) => {
        const ativo = idioma === opcao
        const rotulo = opcao === 'en' ? t.seletor.en : t.seletor.pt
        return (
          <button
            key={opcao}
            type="button"
            onClick={() => setIdioma(opcao)}
            aria-pressed={ativo}
            className={cn(
              'font-heading min-w-9 rounded-full px-2.5 py-1.5 text-[11px] font-bold tracking-wide transition',
              ativo
                ? 'bg-brand-gold text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {rotulo}
          </button>
        )
      })}
    </div>
  )
}
