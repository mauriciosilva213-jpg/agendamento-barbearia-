import { NextRequest, NextResponse } from 'next/server'

import { processarLembretesAutomaticos } from '@/services/lembretes'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const segredo = process.env.CRON_SECRET
  if (segredo) {
    const authHeader = request.headers.get('authorization')
    if (authHeader !== `Bearer ${segredo}`) {
      return NextResponse.json({ ok: false, erro: 'Não autorizado.' }, { status: 401 })
    }
  }

  try {
    const resumo = await processarLembretesAutomaticos()
    return NextResponse.json({ ok: true, ...resumo })
  } catch (erro) {
    return NextResponse.json(
      {
        ok: false,
        erro: erro instanceof Error ? erro.message : 'Erro ao processar lembretes.',
      },
      { status: 500 },
    )
  }
}
