import { NextResponse } from 'next/server'

import {
  definirAgendaAtivaServidor,
  lerAgendaAtivaServidor,
} from '@/lib/divulgacao-store'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const barbeariaId = searchParams.get('barbeariaId')?.trim()
  if (!barbeariaId) {
    return NextResponse.json({ ok: false, mensagem: 'barbeariaId obrigatório' }, { status: 400 })
  }
  try {
    const ativa = await lerAgendaAtivaServidor(barbeariaId)
    return NextResponse.json({ ok: true, ativa })
  } catch {
    return NextResponse.json({ ok: false, mensagem: 'Falha ao ler status' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const corpo = (await request.json()) as { barbeariaId?: string; ativa?: boolean }
    const barbeariaId = corpo.barbeariaId?.trim()
    if (!barbeariaId || typeof corpo.ativa !== 'boolean') {
      return NextResponse.json(
        { ok: false, mensagem: 'barbeariaId e ativa são obrigatórios' },
        { status: 400 },
      )
    }
    await definirAgendaAtivaServidor(barbeariaId, corpo.ativa)
    return NextResponse.json({ ok: true, ativa: corpo.ativa })
  } catch {
    return NextResponse.json({ ok: false, mensagem: 'Falha ao salvar status' }, { status: 500 })
  }
}
