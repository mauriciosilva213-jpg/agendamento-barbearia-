import { NextResponse } from 'next/server'

import {
  responderAssistente,
  type MensagemAssistente,
  type ModoAssistente,
} from '@/services/assistente'

export const runtime = 'nodejs'

type Corpo = {
  mensagem?: string
  barbeariaSlug?: string
  modo?: ModoAssistente
  historico?: MensagemAssistente[]
}

export async function POST(requisicao: Request) {
  let corpo: Corpo
  try {
    corpo = (await requisicao.json()) as Corpo
  } catch {
    return NextResponse.json({ ok: false, mensagem: 'JSON inválido.' }, { status: 400 })
  }

  const mensagem = typeof corpo.mensagem === 'string' ? corpo.mensagem.trim() : ''
  if (!mensagem) {
    return NextResponse.json({ ok: false, mensagem: 'Informe a mensagem.' }, { status: 400 })
  }

  const modo: ModoAssistente = corpo.modo === 'barbearia' ? 'barbearia' : 'plataforma'
  const historico = Array.isArray(corpo.historico)
    ? corpo.historico
        .filter(
          (item): item is MensagemAssistente =>
            !!item &&
            (item.papel === 'usuario' || item.papel === 'assistente') &&
            typeof item.texto === 'string',
        )
        .map((item) => ({
          papel: item.papel,
          texto: item.texto.trim().slice(0, 800),
        }))
        .slice(-8)
    : []

  try {
    const resposta = await responderAssistente({
      modo,
      barbeariaSlug: typeof corpo.barbeariaSlug === 'string' ? corpo.barbeariaSlug : null,
      mensagem,
      historico,
    })
    return NextResponse.json({
      ok: true,
      texto: resposta.texto,
      nomeExibicao: resposta.nomeExibicao,
    })
  } catch (erro) {
    console.error('[api/assistente]', erro)
    return NextResponse.json(
      {
        ok: false,
        mensagem:
          'Não foi possível gerar a resposta agora. Tente de novo ou fale com a equipe BarberGold.',
      },
      { status: 500 },
    )
  }
}
