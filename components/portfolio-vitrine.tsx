'use client'

import { Images } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'

import { listarPortfolioVitrine } from '@/app/acoes'
import { useIdioma } from '@/components/provedor-idioma'
import type { FotoPortfolio } from '@/services/portfolio'

interface Props {
  barbeariaSlug: string
  rotaAgendar: string
}

export function PortfolioVitrine({ barbeariaSlug, rotaAgendar }: Props) {
  const { vitrine } = useIdioma()
  const t = vitrine.inicio
  const [fotos, setFotos] = useState<FotoPortfolio[]>([])

  useEffect(() => {
    let ativo = true
    void listarPortfolioVitrine(barbeariaSlug).then((lista) => {
      if (ativo) setFotos(lista)
    })
    return () => {
      ativo = false
    }
  }, [barbeariaSlug])

  if (fotos.length === 0) return null

  return (
    <section aria-label={t.portfolioTitulo} className="mt-4 w-full">
      <div className="rounded-2xl border border-border bg-surface-subtle p-5 shadow-sm">
        <div className="flex flex-col items-center text-center">
          <span className="mb-2 inline-flex size-9 items-center justify-center rounded-full border border-brand-gold/30 bg-brand-gold/10 text-brand-gold">
            <Images className="h-4 w-4" aria-hidden="true" />
          </span>
          <h2 className="font-heading text-base leading-tight font-extrabold tracking-wide text-foreground uppercase">
            {t.portfolioTitulo}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{t.portfolioDesc}</p>
        </div>

        <ul className="mt-4 grid grid-cols-2 gap-2.5">
          {fotos.map((foto) => {
            const href = foto.servicoId
              ? `${rotaAgendar}?servico=${encodeURIComponent(foto.servicoId)}`
              : rotaAgendar
            return (
              <li key={foto.id}>
                <Link
                  href={href}
                  className="group block overflow-hidden rounded-xl border border-border bg-card transition hover:border-brand-gold/45"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={foto.url}
                    alt={foto.titulo || foto.servicoNome || t.portfolioTitulo}
                    loading="lazy"
                    className="aspect-square w-full object-cover transition group-hover:scale-[1.03]"
                  />
                  <div className="p-2 text-left">
                    {foto.titulo ? (
                      <p className="truncate text-xs font-semibold text-foreground">{foto.titulo}</p>
                    ) : null}
                    <p className="truncate text-[11px] font-medium text-brand-gold">
                      {t.agendarEsseCorte}
                    </p>
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
