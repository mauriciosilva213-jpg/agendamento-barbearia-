import { timingSafeEqual } from 'node:crypto'

import { NextRequest, NextResponse } from 'next/server'

import { processarConvitesRetornoAutomaticos } from '@/services/convites-retorno'

export const dynamic = 'force-dynamic'

function cabecalhoAutorizado(authHeader: string | null, segredo: string): boolean {
  if (!authHeader) return false
  const esperado = Buffer.from(`Bearer ${segredo}`)
  const recebido = Buffer.from(authHeader)
  return esperado.length === recebido.length && timingSafeEqual(esperado, recebido)
}

export async function GET(request: NextRequest) {
  const segredo = process.env.CRON_SECRET?.trim()
  if (!segredo) {
    return NextResponse.json(
      { ok: false, erro: 'Execução bloqueada: CRON_SECRET obrigatório não configurado.' },
      { status: 500 },
    )
  }

  if (!cabecalhoAutorizado(request.headers.get('authorization'), segredo)) {
    return NextResponse.json({ ok: false, erro: 'Não autorizado.' }, { status: 401 })
  }

  try {
    const resumo = await processarConvitesRetornoAutomaticos()
    return NextResponse.json({ ok: true, ...resumo })
  } catch (erro) {
    return NextResponse.json(
      {
        ok: false,
        erro: erro instanceof Error ? erro.message : 'Erro ao processar convites de retorno.',
      },
      { status: 500 },
    )
  }
}
