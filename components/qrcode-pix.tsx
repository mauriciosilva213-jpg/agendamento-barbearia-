'use client'

import { Check, Copy, Download, QrCode } from 'lucide-react'
import QRCode from 'qrcode'
import { useEffect, useMemo, useState } from 'react'

import { gerarPayloadPix } from '@/utils/pix'

interface PropsQrCodePix {
  chave: string
  titular?: string
  cidade?: string
  valor?: number
  txid?: string
  compacto?: boolean
}

export function QrCodePix({
  chave,
  titular = 'BarberGold',
  cidade = 'BRASIL',
  valor,
  txid,
  compacto = false,
}: PropsQrCodePix) {
  const [imagemUrl, setImagemUrl] = useState<string>('')
  const [copiado, setCopiado] = useState(false)

  const payload = useMemo(
    () =>
      gerarPayloadPix({
        chave,
        titular,
        cidade,
        valor,
        txid,
      }),
    [chave, titular, cidade, valor, txid],
  )

  useEffect(() => {
    let cancelado = false
    if (!payload) {
      setImagemUrl('')
      return
    }
    QRCode.toDataURL(payload, {
      width: compacto ? 200 : 240,
      margin: 2,
      color: {
        dark: '#25232B',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (!cancelado) setImagemUrl(url)
      })
      .catch(() => {
        if (!cancelado) setImagemUrl('')
      })
    return () => {
      cancelado = true
    }
  }, [payload, compacto])

  if (!payload) return null

  function copiarCodigo() {
    void navigator.clipboard?.writeText(payload)
    setCopiado(true)
    setTimeout(() => setCopiado(false), 2500)
  }

  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-brand-gold/30 bg-card p-4 text-xs">
      <div className="flex w-full items-center justify-between gap-2">
        <span className="font-heading inline-flex items-center gap-1.5 font-semibold text-brand-gold">
          <QrCode className="h-4 w-4" />
          QR Code Pix
        </span>
        {typeof valor === 'number' && valor > 0 ? (
          <span className="font-heading rounded-full border border-brand-gold/40 bg-brand-gold/15 px-2.5 py-0.5 font-bold text-brand-gold">
            R$ {valor.toFixed(2).replace('.', ',')}
          </span>
        ) : null}
      </div>

      {imagemUrl ? (
        <div className="rounded-xl bg-white p-2 shadow-md">
          <img
            src={imagemUrl}
            alt="QR Code Pix BarberGold"
            className={compacto ? 'h-44 w-44' : 'h-52 w-52'}
          />
        </div>
      ) : (
        <div className="flex h-44 w-44 items-center justify-center rounded-xl border border-border bg-background text-muted-foreground">
          Gerando QR Code…
        </div>
      )}

      <div className="w-full space-y-1 text-center text-[11px] text-muted-foreground">
        <p>
          Recebedor: <strong className="text-foreground">{titular}</strong>
        </p>
        {txid ? (
          <p className="font-mono">
            Identificador: <strong className="text-foreground">{txid}</strong>
          </p>
        ) : null}
      </div>

      <div className="flex w-full flex-wrap gap-2">
        <button
          type="button"
          onClick={copiarCodigo}
          className="font-heading inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#EBA33C] to-[#C58A2B] px-3 py-2 text-xs font-bold text-[#25232B] transition hover:brightness-105"
        >
          {copiado ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copiado ? 'Pix copiado!' : 'Copiar Pix Copia e Cola'}</span>
        </button>

        {imagemUrl ? (
          <a
            href={imagemUrl}
            download={`pix-barbergold-${txid || 'cobranca'}.png`}
            className="font-heading inline-flex items-center justify-center gap-1.5 rounded-xl border border-brand-gold/40 bg-background px-3 py-2 text-xs font-semibold text-brand-gold transition hover:bg-brand-gold/10"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Baixar PNG</span>
          </a>
        ) : null}
      </div>
    </div>
  )
}
