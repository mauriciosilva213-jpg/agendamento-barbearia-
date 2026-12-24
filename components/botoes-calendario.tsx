'use client'

import { CalendarPlus, Download } from 'lucide-react'

import { useIdioma } from '@/components/provedor-idioma'
import {
  baixarArquivoIcs,
  montarLinkGoogleCalendar,
  type EventoCalendario,
} from '@/utils/calendario'

interface Props {
  evento: EventoCalendario
  compacto?: boolean
}

export function BotoesCalendario({ evento, compacto = false }: Props) {
  const { idioma } = useIdioma()
  const en = idioma === 'en'
  const linkGoogle = montarLinkGoogleCalendar(evento)

  if (compacto) {
    return (
      <>
        <a
          href={linkGoogle}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition hover:border-brand-gold/40 hover:text-brand-gold"
        >
          <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
          Google Agenda
        </a>
        <button
          type="button"
          onClick={() => baixarArquivoIcs(evento)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition hover:border-brand-gold/40 hover:text-brand-gold"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          .ics
        </button>
      </>
    )
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs font-medium text-muted-foreground">
        {en ? 'Add to your calendar' : 'Salvar na sua agenda'}
      </p>
      <div className="grid grid-cols-2 gap-2">
        <a
          href={linkGoogle}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-brand-gold/35 bg-brand-gold/10 px-3 py-2.5 text-xs font-semibold text-brand-gold transition hover:bg-brand-gold/15"
        >
          <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
          Google Agenda
        </a>
        <button
          type="button"
          onClick={() => baixarArquivoIcs(evento)}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-surface-subtle px-3 py-2.5 text-xs font-semibold text-foreground transition hover:border-brand-gold/35 hover:bg-surface-elevated"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          {en ? 'Apple / Outlook' : 'Apple / Outlook'}
        </button>
      </div>
    </div>
  )
}
