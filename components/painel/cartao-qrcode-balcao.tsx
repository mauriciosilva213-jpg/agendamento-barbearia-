'use client'

import { Download, Printer, QrCode } from 'lucide-react'
import QRCode from 'qrcode'
import { useEffect, useState } from 'react'

import { Button } from '@/components/ui/button'

interface Props {
  nomeNegocio: string
  linkAgendar: string
}

function escaparHtml(valor: string): string {
  return valor
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function CartaoQrcodeBalcao({ nomeNegocio, linkAgendar }: Props) {
  const [dataUrl, setDataUrl] = useState('')

  useEffect(() => {
    if (!linkAgendar) return
    let ativo = true
    QRCode.toDataURL(linkAgendar, {
      width: 512,
      margin: 2,
      color: { dark: '#111111', light: '#FFFFFF' },
    })
      .then((url) => {
        if (ativo) setDataUrl(url)
      })
      .catch(() => {
        if (ativo) setDataUrl('')
      })
    return () => {
      ativo = false
    }
  }, [linkAgendar])

  function baixarPng() {
    if (!dataUrl) return
    const link = document.createElement('a')
    link.href = dataUrl
    link.download = `qrcode-${nomeNegocio.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  function imprimirCartao() {
    if (!dataUrl) return
    const janela = window.open('', '_blank', 'width=680,height=860')
    if (!janela) return
    const nomeSeguro = escaparHtml(nomeNegocio)
    const linkSeguro = escaparHtml(linkAgendar)
    janela.document.write(`<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>QR Code de Balcão — ${nomeSeguro}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #f5f5f5;
      font-family: Arial, Helvetica, sans-serif;
    }
    .cartao {
      width: 148mm;
      padding: 16mm 14mm;
      background: #141414;
      color: #ffffff;
      border: 3px solid #d4a017;
      border-radius: 18px;
      text-align: center;
    }
    .selo {
      display: inline-block;
      font-size: 11px;
      letter-spacing: 2px;
      text-transform: uppercase;
      color: #d4a017;
      border: 1px solid rgba(212,160,23,0.45);
      border-radius: 999px;
      padding: 5px 14px;
      margin-bottom: 12px;
      font-weight: bold;
    }
    h1 {
      margin: 0 0 8px;
      font-size: 26px;
      color: #ffffff;
    }
    .sub {
      margin: 0 0 18px;
      font-size: 15px;
      color: #d6d3cd;
    }
    .qr-box {
      display: inline-block;
      background: #ffffff;
      padding: 14px;
      border-radius: 16px;
      margin-bottom: 16px;
    }
    .qr-box img {
      display: block;
      width: 240px;
      height: 240px;
    }
    .instrucao {
      margin: 0 0 10px;
      font-size: 14px;
      color: #f3c64f;
      font-weight: bold;
    }
    .url {
      margin: 0;
      font-size: 11px;
      color: #a8a29e;
      word-break: break-all;
    }
    @media print {
      body { background: #ffffff; }
      .cartao { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    }
  </style>
</head>
<body>
  <div class="cartao">
    <div class="selo">Agendamento online 24h</div>
    <h1>${nomeSeguro}</h1>
    <p class="sub">Agende seu próximo corte direto pelo celular</p>
    <div class="qr-box">
      <img src="${dataUrl}" alt="QR Code de agendamento" />
    </div>
    <p class="instrucao">Aponte a câmera do celular para o QR Code</p>
    <p class="url">${linkSeguro}</p>
  </div>
  <script>
    window.onload = function () { window.print(); };
  </script>
</body>
</html>`)
    janela.document.close()
  }

  return (
    <section className="flex flex-col justify-between gap-4 rounded-xl border border-brand-gold/30 bg-card p-4 sm:flex-row sm:items-center">
      <div className="flex items-start gap-3">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-white p-1.5">
          {dataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={dataUrl} alt="QR Code de agendamento" className="h-full w-full" />
          ) : (
            <QrCode className="h-8 w-8 text-muted-foreground" />
          )}
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-heading text-sm font-semibold text-foreground">
              QR Code de balcão pronto para imprimir
            </h3>
            <span className="rounded-full bg-brand-gold/15 px-2 py-0.5 text-[10px] font-bold tracking-wide text-brand-gold uppercase">
              Novo
            </span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Coloque no espelho ou no caixa para o cliente apontar a câmera e já agendar o próximo
            horário sem baixar aplicativo.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" onClick={imprimirCartao} disabled={!dataUrl}>
          <Printer className="mr-1.5 h-4 w-4" />
          Imprimir cartão
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={baixarPng} disabled={!dataUrl}>
          <Download className="mr-1.5 h-4 w-4" />
          Baixar PNG
        </Button>
      </div>
    </section>
  )
}
