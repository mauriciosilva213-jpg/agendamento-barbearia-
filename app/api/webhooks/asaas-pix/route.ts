import { NextRequest, NextResponse } from 'next/server'

import { processarWebhookTransferenciaAsaas } from '@/services/pix-asaas'

export async function POST(request: NextRequest) {
  const tokenEsperado = process.env.ASAAS_WEBHOOK_TOKEN?.trim()
  if (!tokenEsperado) {
    return NextResponse.json(
      { ok: false, mensagem: 'Webhook Asaas não configurado.' },
      { status: 503 },
    )
  }

  const tokenRecebido = request.headers.get('asaas-access-token')?.trim() ?? ''
  if (tokenRecebido !== tokenEsperado) {
    return NextResponse.json({ ok: false, mensagem: 'Token inválido.' }, { status: 401 })
  }

  const corpo = (await request.json().catch(() => null)) as {
    event?: string
    transfer?: {
      id?: string
      status?: string
      transactionReceiptUrl?: string
      failReason?: string
    }
  } | null

  if (!corpo) {
    return NextResponse.json({ ok: false, mensagem: 'Payload inválido.' }, { status: 400 })
  }

  const resultado = await processarWebhookTransferenciaAsaas(corpo)
  return NextResponse.json(resultado, { status: resultado.ok ? 200 : 500 })
}
