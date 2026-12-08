import type { Resultado } from '@/models/tipos'
import { obterRepositorio } from '@/storage'
import { ErroAvaliacaoDuplicada } from '@/storage/repositorio'
import type { AvaliacaoCliente } from '@/utils/avaliacoes'
import { apenasDigitos, telefoneValido } from '@/utils/telefone'

function notaValida(valor: number): boolean {
  return Number.isFinite(valor) && Math.round(valor) >= 1 && Math.round(valor) <= 5
}

export async function registrarAvaliacaoAtendimento(
  barbeariaId: string,
  telefoneSessao: string,
  entrada: {
    agendamentoId: string
    nota: number
    comentario?: string
  },
): Promise<Resultado<AvaliacaoCliente>> {
  const telefone = apenasDigitos(telefoneSessao)
  if (!telefoneValido(telefone)) {
    return { ok: false, mensagem: 'Sessão de consulta inválida. Busque seus horários novamente.' }
  }

  const nota = Math.round(Number(entrada.nota))
  if (!notaValida(nota)) {
    return { ok: false, mensagem: 'Escolha uma nota de 1 a 5 estrelas.' }
  }

  const comentario = (entrada.comentario ?? '').trim().slice(0, 500)
  const repositorio = obterRepositorio()
  const agendamento = await repositorio.obterAgendamentoPorId(barbeariaId, entrada.agendamentoId)

  if (!agendamento || agendamento.barbeariaId !== barbeariaId) {
    return { ok: false, mensagem: 'Atendimento não encontrado.' }
  }
  if (apenasDigitos(agendamento.telefone) !== telefone) {
    return { ok: false, mensagem: 'Este atendimento não pertence ao telefone da consulta.' }
  }
  if (agendamento.status !== 'Concluído') {
    return {
      ok: false,
      mensagem: 'Só é possível avaliar depois que o atendimento for concluído na barbearia.',
    }
  }

  const existente = await repositorio.obterAvaliacaoPorAgendamento(
    barbeariaId,
    agendamento.id,
  )
  if (existente) {
    return { ok: false, mensagem: 'Você já avaliou este atendimento.' }
  }

  const profissional = await repositorio.obterProfissional(
    barbeariaId,
    agendamento.profissionalId,
  )

  const avaliacao: AvaliacaoCliente = {
    id: `aval-${agendamento.id}`,
    agendamentoId: agendamento.id,
    clienteNome: agendamento.clienteNome,
    telefone,
    profissionalId: agendamento.profissionalId,
    profissionalNome: profissional?.nome ?? 'Profissional',
    nota,
    comentario,
    dataAtendimento: agendamento.data,
    criadoEm: new Date().toISOString(),
  }

  try {
    const gravada = await repositorio.inserirAvaliacao(barbeariaId, avaliacao)
    return { ok: true, valor: gravada }
  } catch (erro) {
    if (erro instanceof ErroAvaliacaoDuplicada) {
      return { ok: false, mensagem: erro.message }
    }
    return {
      ok: false,
      mensagem: erro instanceof Error ? erro.message : 'Não foi possível salvar a avaliação.',
    }
  }
}

export async function listarAvaliacoesBarbearia(
  barbeariaId: string,
): Promise<AvaliacaoCliente[]> {
  try {
    return await obterRepositorio().listarAvaliacoes(barbeariaId)
  } catch {
    return []
  }
}

export async function listarAgendamentosJaAvaliados(
  barbeariaId: string,
  telefone: string,
): Promise<string[]> {
  const digitos = apenasDigitos(telefone)
  if (!telefoneValido(digitos)) return []
  try {
    return await obterRepositorio().listarIdsAgendamentosAvaliados(barbeariaId, digitos)
  } catch {
    return []
  }
}
