import { timingSafeEqual } from 'node:crypto'

import { NextRequest, NextResponse } from 'next/server'

import { processarRespostaConviteRetorno } from '@/services/convites-retorno'
import { registrarDescadastroPorWhatsappServico } from '@/services/comunicados'
import { processarRespostaAgendamentoWhatsapp } from '@/services/respostas-agendamento-whatsapp'
import { enviarMensagemWhatsapp } from '@/services/whatsapp'
import { apenasDigitos } from '@/utils/telefone'

export const dynamic = 'force-dynamic'

function tokenAutorizado(recebido: string | null, esperado: string): boolean {
  if (!recebido) return false
  const a = Buffer.from(recebido)
  const b = Buffer.from(esperado)
  return a.length === b.length && timingSafeEqual(a, b)
}

function extrairTextoMeta(body: unknown): { telefone: string; texto: string } | null {
  if (!body || typeof body !== 'object') return null
  const entry = (body as { entry?: unknown[] }).entry
  if (!Array.isArray(entry) || entry.length === 0) return null
  const changes = (entry[0] as { changes?: unknown[] }).changes
  if (!Array.isArray(changes) || changes.length === 0) return null
  const value = (changes[0] as { value?: { messages?: Array<{ from?: string; text?: { body?: string } }> } })
    .value
  const mensagem = value?.messages?.[0]
  if (!mensagem?.from || !mensagem.text?.body) return null
  return { telefone: mensagem.from, texto: mensagem.text.body }
}

function extrairTextoSimples(body: unknown): { telefone: string; texto: string } | null {
  if (!body || typeof body !== 'object') return null
  const dados = body as Record<string, unknown>
  const telefone = String(dados.telefone ?? dados.from ?? dados.numero ?? '')
  const texto = String(dados.mensagem ?? dados.texto ?? dados.text ?? dados.body ?? '')
  if (!apenasDigitos(telefone) || !texto.trim()) return null
  return { telefone, texto }
}

/** Verificação do webhook da Meta Cloud API. */
export async function GET(request: NextRequest) {
  const modo = request.nextUrl.searchParams.get('hub.mode')
  const token = request.nextUrl.searchParams.get('hub.verify_token')
  const desafio = request.nextUrl.searchParams.get('hub.challenge')
  const esperado = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN?.trim()

  if (modo === 'subscribe' && esperado && tokenAutorizado(token, esperado) && desafio) {
    return new NextResponse(desafio, { status: 200 })
  }
  return NextResponse.json({ ok: false, erro: 'Verificação inválida.' }, { status: 403 })
}

/** Recebe respostas 1/2 dos convites de retorno. */
export async function POST(request: NextRequest) {
  const segredo = process.env.WHATSAPP_WEBHOOK_TOKEN?.trim()
  if (segredo) {
    const auth = request.headers.get('authorization')
    const bearer = auth?.startsWith('Bearer ') ? auth.slice(7) : null
    const headerToken = request.headers.get('x-webhook-token')
    if (!tokenAutorizado(bearer, segredo) && !tokenAutorizado(headerToken, segredo)) {
      return NextResponse.json({ ok: false, erro: 'Não autorizado.' }, { status: 401 })
    }
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ ok: false, erro: 'JSON inválido.' }, { status: 400 })
  }

  const extraido = extrairTextoSimples(body) ?? extrairTextoMeta(body)
  if (!extraido) {
    return NextResponse.json({ ok: true, ignorado: true })
  }

  // "SAIR" tem prioridade: remove o contato da prospecção antes de qualquer outra regra.
  const saiu = await registrarDescadastroPorWhatsappServico(extraido.telefone, extraido.texto).catch(
    (erro) => {
      console.error('[whatsapp] Falha ao registrar descadastro:', erro)
      return false
    },
  )
  if (saiu) {
    await enviarMensagemWhatsapp({
      telefone: extraido.telefone,
      mensagem:
        'Pronto, você não vai mais receber comunicados da BarberGold. Mensagens sobre seus agendamentos continuam normalmente.',
    })
    return NextResponse.json({ ok: true, tipo: 'descadastro' })
  }

  const agenda = await processarRespostaAgendamentoWhatsapp(extraido)
  if (agenda.reconhecido && agenda.reply) {
    await enviarMensagemWhatsapp({
      telefone: extraido.telefone,
      mensagem: agenda.reply,
    })
    return NextResponse.json({
      ok: true,
      tipo: 'agendamento',
      intencao: agenda.intencao,
      barbeariaId: agenda.barbeariaId,
      agendamentoId: agenda.agendamentoId,
    })
  }

  const resultado = await processarRespostaConviteRetorno(extraido)
  if (!resultado.ok || !resultado.resposta) {
    return NextResponse.json({
      ok: true,
      reconhecido: false,
      mensagem: resultado.mensagem ?? agenda.mensagem,
      resposta: resultado.resposta,
    })
  }

  const confirma = resultado.resposta === '1'
  const reply = confirma
    ? 'Perfeito! Confirmamos o seu interesse. Em breve a barbearia entra em contato para agendar o próximo corte.'
    : 'Tudo bem! Não vamos insistir neste convite por enquanto. Quando quiser, é só chamar.'

  await enviarMensagemWhatsapp({
    telefone: extraido.telefone,
    mensagem: reply,
  })

  return NextResponse.json({
    ok: true,
    tipo: 'convite-retorno',
    resposta: resultado.resposta,
    barbeariaId: resultado.convite?.barbeariaId,
  })
}
