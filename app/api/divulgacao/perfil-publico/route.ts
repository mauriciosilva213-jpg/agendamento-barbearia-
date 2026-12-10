import { NextResponse } from 'next/server'

import {
  gravarPerfilPublicoServidor,
  lerPerfilPublicoServidor,
  type PerfilPublicoDivulgacao,
} from '@/lib/divulgacao-store'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const barbeariaId = searchParams.get('barbeariaId')?.trim()
  if (!barbeariaId) {
    return NextResponse.json({ ok: false, mensagem: 'barbeariaId obrigatório' }, { status: 400 })
  }
  try {
    const perfil = await lerPerfilPublicoServidor(barbeariaId)
    return NextResponse.json({ ok: true, perfil })
  } catch {
    return NextResponse.json({ ok: false, mensagem: 'Falha ao ler perfil' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const corpo = (await request.json()) as {
      barbeariaId?: string
      perfil?: PerfilPublicoDivulgacao
    }
    const barbeariaId = corpo.barbeariaId?.trim()
    if (!barbeariaId || !corpo.perfil) {
      return NextResponse.json(
        { ok: false, mensagem: 'barbeariaId e perfil são obrigatórios' },
        { status: 400 },
      )
    }
    const perfil: PerfilPublicoDivulgacao = {
      nome: String(corpo.perfil.nome ?? '').trim(),
      redes: Array.isArray(corpo.perfil.redes) ? corpo.perfil.redes : [],
      atualizadoEm: new Date().toISOString(),
    }
    await gravarPerfilPublicoServidor(barbeariaId, perfil)
    return NextResponse.json({ ok: true, perfil })
  } catch {
    return NextResponse.json({ ok: false, mensagem: 'Falha ao salvar perfil' }, { status: 500 })
  }
}
