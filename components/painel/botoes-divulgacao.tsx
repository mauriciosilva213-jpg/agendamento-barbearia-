'use client'

import { Check, Copy, Share2 } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  compartilharTexto,
  copiarTexto,
  linkWhatsAppComTexto,
  textoDivulgacaoVitrine,
} from '@/utils/divulgacao'

export function BotoesDivulgacao({
  link,
  nomeNegocio,
  textoCustom,
  tamanho = 'default',
}: {
  link: string
  nomeNegocio?: string
  textoCustom?: string
  tamanho?: 'default' | 'sm'
}) {
  const [status, setStatus] = useState('')
  const texto = textoCustom?.trim() || textoDivulgacaoVitrine(nomeNegocio ?? '', link)
  const whatsapp = linkWhatsAppComTexto(texto)

  async function aoCopiar() {
    const ok = await copiarTexto(texto)
    setStatus(ok ? 'Texto copiado.' : 'Não foi possível copiar.')
    window.setTimeout(() => setStatus(''), 2500)
  }

  async function aoCompartilhar() {
    const resultado = await compartilharTexto({
      titulo: nomeNegocio?.trim() || 'BarberGold',
      texto,
      url: link,
    })
    if (resultado === 'compartilhado') setStatus('Compartilhado.')
    else if (resultado === 'copiado') setStatus('Texto copiado para compartilhar.')
    else setStatus('Não foi possível compartilhar.')
    window.setTimeout(() => setStatus(''), 2500)
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size={tamanho} variant="outline" onClick={aoCopiar}>
          <Copy className="h-4 w-4" />
          Copiar
        </Button>
        <Button type="button" size={tamanho} variant="outline" onClick={aoCompartilhar}>
          <Share2 className="h-4 w-4" />
          Compartilhar
        </Button>
        <a
          href={whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          className={
            tamanho === 'sm'
              ? 'inline-flex h-7 items-center justify-center gap-1 rounded-lg bg-gradient-to-r from-brand-gold to-brand-gold-metallic px-2.5 text-[0.8rem] font-semibold text-primary-foreground shadow-sm hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
              : 'inline-flex h-8 items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-brand-gold to-brand-gold-metallic px-3 text-sm font-semibold text-primary-foreground shadow-sm hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
          }
        >
          WhatsApp
        </a>
      </div>
      {status ? (
        <p role="status" className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <Check className="h-3 w-3 text-brand-gold" aria-hidden="true" />
          {status}
        </p>
      ) : null}
    </div>
  )
}
