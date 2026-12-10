import { NextResponse } from 'next/server'

import { registrarVisitaServidor } from '@/lib/divulgacao-store'
import { dataLocal } from '@/utils/tempo'

export async function POST(request: Request) {
  try {
    const corpo = (await request.json()) as { barbeariaId?: string; origem?: string }
    const barbeariaId = corpo.barbeariaId?.trim()
    if (!barbeariaId) {
      return NextResponse.json({ ok: false, mensagem: 'barbeariaId obrigatório' }, { status: 400 })
    }
    const agora = new Date()
    await registrarVisitaServidor(barbeariaId, {
      data: dataLocal(agora),
      criadoEm: agora.toISOString(),
      origem: corpo.origem?.trim() || undefined,
    })
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ ok: false, mensagem: 'Falha ao registrar visita' }, { status: 500 })
  }
}
