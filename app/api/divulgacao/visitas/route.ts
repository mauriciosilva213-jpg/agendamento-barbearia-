import { NextResponse } from 'next/server'

import { lerVisitasServidor } from '@/lib/divulgacao-store'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const barbeariaId = searchParams.get('barbeariaId')?.trim()
  if (!barbeariaId) {
    return NextResponse.json({ ok: false, mensagem: 'barbeariaId obrigatório' }, { status: 400 })
  }
  try {
    const visitas = await lerVisitasServidor(barbeariaId)
    return NextResponse.json({ ok: true, visitas })
  } catch {
    return NextResponse.json({ ok: false, mensagem: 'Falha ao ler visitas' }, { status: 500 })
  }
}
