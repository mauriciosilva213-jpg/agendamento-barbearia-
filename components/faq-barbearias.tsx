'use client'

import { ChevronDown } from 'lucide-react'

import { useIdioma } from '@/components/provedor-idioma'
import { FAQ_BARBEARIAS } from '@/constants/faq-barbearias'
import { DIAS_TESTE } from '@/utils/assinatura-teste'

export function FaqBarbearias() {
  const { t } = useIdioma()

  return (
    <section id="faq" aria-labelledby="titulo-faq" className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <p className="text-xs font-semibold tracking-wider text-brand-gold uppercase">
          {t.faq.eyebrow}
        </p>
        <h2
          id="titulo-faq"
          className="font-heading text-[clamp(1.5rem,2.6vw,2.125rem)] leading-tight font-bold text-foreground"
        >
          {t.faq.titulo}
        </h2>
        <p className="max-w-3xl text-[clamp(0.95rem,1.3vw,1.0625rem)] leading-relaxed text-muted-foreground">
          {t.faq.descricao}
        </p>
      </div>

      <div className="flex flex-col gap-3">
        {FAQ_BARBEARIAS.map((item) => {
          const traduzido = t.faq.itens[item.id]
          const pergunta = traduzido?.pergunta ?? item.pergunta
          const resposta = (traduzido?.resposta ?? item.resposta).replaceAll(
            '{dias}',
            String(DIAS_TESTE),
          )
          return (
            <details
              key={item.id}
              className="group rounded-2xl border border-border bg-card open:border-brand-gold/25"
            >
              <summary className="font-heading flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-left text-[15px] font-bold text-foreground marker:content-none [&::-webkit-details-marker]:hidden">
                <span>{pergunta}</span>
                <ChevronDown
                  className="h-4 w-4 shrink-0 text-brand-gold transition-transform duration-200 group-open:-rotate-180"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              </summary>
              <div className="border-t border-border px-5 pt-3 pb-4">
                <p className="text-[15px] leading-relaxed text-muted-foreground">{resposta}</p>
              </div>
            </details>
          )
        })}
      </div>
    </section>
  )
}
