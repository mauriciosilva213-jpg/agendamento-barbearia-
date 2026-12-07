import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

/** Receptor local para testar envios automáticos sem Meta/Evolution. */
export async function POST(request: NextRequest) {
  let body: unknown = null
  try {
    body = await request.json()
  } catch {
    body = null
  }

  console.info('[whatsapp-mock] mensagem recebida', body)
  return NextResponse.json({ ok: true, mock: true, recebido: body })
}
