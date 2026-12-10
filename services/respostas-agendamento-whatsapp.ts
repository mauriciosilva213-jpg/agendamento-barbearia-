import { registrarConfirmacaoWhatsapp } from '@/lib/whatsapp-confirmacoes-store'
import { obterRepositorio } from '@/storage'
import { apenasDigitos } from '@/utils/telefone'
import { dataLocal } from '@/utils/tempo'

export type IntencaoAgendamentoWhatsapp = 'confirmar' | 'cancelar' | 'remarcar'

function detectarIntencao(texto: string): IntencaoAgendamentoWhatsapp | null {
  const limpo = texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toUpperCase()
  if (!limpo) return null
  // Não usar 1/2 aqui: esses códigos já respondem aos convites de retorno.
  if (/^(CONFIRMO|CONFIRMAR|SIM|OK)\b/.test(limpo)) return 'confirmar'
  if (/^(CANCELAR|CANCELO|DESMARCAR|NAO)\b/.test(limpo)) return 'cancelar'
  if (/^(REMARCAR|REMARCO|OUTRO HORARIO)\b/.test(limpo)) return 'remarcar'
  return null
}

export async function processarRespostaAgendamentoWhatsapp(entrada: {
  telefone: string
  texto: string
}): Promise<{
  ok: boolean
  reconhecido: boolean
  intencao?: IntencaoAgendamentoWhatsapp
  mensagem?: string
  reply?: string
  barbeariaId?: string
  agendamentoId?: string
}> {
  const intencao = detectarIntencao(entrada.texto)
  if (!intencao) {
    return { ok: true, reconhecido: false, mensagem: 'Intenção de agendamento não reconhecida.' }
  }

  const telefone = apenasDigitos(entrada.telefone)
  if (telefone.length < 10) {
    return { ok: false, reconhecido: false, mensagem: 'Telefone inválido.' }
  }

  const repositorio = obterRepositorio()
  const hoje = dataLocal()
  const barbearias = await repositorio.listarBarbearias()

  let encontrado: {
    barbeariaId: string
    nomeBarbearia: string
    agendamentoId: string
    clienteNome: string
    data: string
    horario: string
  } | null = null

  for (const barbearia of barbearias) {
    if (!barbearia.ativa) continue
    const lista = await repositorio.listarAgendamentosPorTelefone(barbearia.id, telefone)
    const proximos = lista
      .filter((item) => item.status === 'Agendado' && item.data >= hoje)
      .sort((a, b) => `${a.data}T${a.horario}`.localeCompare(`${b.data}T${b.horario}`))
    const alvo = proximos[0]
    if (!alvo) continue
    encontrado = {
      barbeariaId: barbearia.id,
      nomeBarbearia: barbearia.nome,
      agendamentoId: alvo.id,
      clienteNome: alvo.clienteNome,
      data: alvo.data,
      horario: alvo.horario,
    }
    break
  }

  if (!encontrado) {
    return {
      ok: true,
      reconhecido: true,
      intencao,
      mensagem: 'Nenhum horário futuro encontrado para este telefone.',
      reply:
        'Não encontramos um horário futuro com este número. Se precisar, fale com a barbearia pelo WhatsApp ou pelo link de agendamento.',
    }
  }

  if (intencao === 'cancelar') {
    try {
      await repositorio.atualizarStatus(
        encontrado.barbeariaId,
        encontrado.agendamentoId,
        'Cancelado',
      )
    } catch (erro) {
      return {
        ok: false,
        reconhecido: true,
        intencao,
        mensagem: erro instanceof Error ? erro.message : 'Falha ao cancelar.',
      }
    }
    await registrarConfirmacaoWhatsapp({
      agendamentoId: encontrado.agendamentoId,
      barbeariaId: encontrado.barbeariaId,
      telefone,
      clienteNome: encontrado.clienteNome,
      status: 'cancelado_pedido',
      origem: 'whatsapp',
      criadoEm: new Date().toISOString(),
      dataAgendamento: encontrado.data,
      horario: encontrado.horario,
    })
    return {
      ok: true,
      reconhecido: true,
      intencao,
      barbeariaId: encontrado.barbeariaId,
      agendamentoId: encontrado.agendamentoId,
      reply: `Pronto, ${encontrado.clienteNome}. Seu horário em ${encontrado.data} às ${encontrado.horario} foi cancelado. Quando quiser, é só remarcar.`,
    }
  }

  await registrarConfirmacaoWhatsapp({
    agendamentoId: encontrado.agendamentoId,
    barbeariaId: encontrado.barbeariaId,
    telefone,
    clienteNome: encontrado.clienteNome,
    status: intencao === 'confirmar' ? 'confirmado' : 'remarcar',
    origem: 'whatsapp',
    criadoEm: new Date().toISOString(),
    dataAgendamento: encontrado.data,
    horario: encontrado.horario,
  })

  if (intencao === 'confirmar') {
    return {
      ok: true,
      reconhecido: true,
      intencao,
      barbeariaId: encontrado.barbeariaId,
      agendamentoId: encontrado.agendamentoId,
      reply: `Confirmado! Te esperamos em ${encontrado.data} às ${encontrado.horario} na ${encontrado.nomeBarbearia}.`,
    }
  }

  return {
    ok: true,
    reconhecido: true,
    intencao,
    barbeariaId: encontrado.barbeariaId,
    agendamentoId: encontrado.agendamentoId,
    reply: `Combinado. A ${encontrado.nomeBarbearia} vai entrar em contato para remarcar o horário de ${encontrado.data} às ${encontrado.horario}.`,
  }
}
