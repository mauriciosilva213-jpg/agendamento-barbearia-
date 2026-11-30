import type { Agendamento, AgendamentoDetalhado, Resultado } from '@/models/tipos'
import { gerarHorarios, intervalosOcupados } from '@/services/disponibilidade'
import { obterRepositorio } from '@/storage'
import { criarId } from '@/utils/id'
import { agoraLocalIso, diaDaSemana, horarioJaPassou } from '@/utils/tempo'
import { apenasDigitos, telefoneValido } from '@/utils/telefone'

export interface NovaReserva {
  servicoId: string
  profissionalId: string
  data: string
  horario: string
  clienteNome: string
  telefone: string
  observacoes?: string
}

function detalhar(agendamento: Agendamento): AgendamentoDetalhado {
  const repositorio = obterRepositorio()
  const servico = repositorio.lerServicos().find((item) => item.id === agendamento.servicoId)
  const profissional = repositorio
    .lerProfissionais()
    .find((item) => item.id === agendamento.profissionalId)

  return {
    ...agendamento,
    servicoNome: servico?.nome ?? 'Serviço',
    profissionalNome: profissional?.nome ?? 'Profissional',
    duracaoMinutos: servico?.duracaoMinutos ?? 0,
    preco: servico?.preco ?? 0,
  }
}

export function horariosDisponiveis(
  servicoId: string,
  profissionalId: string,
  data: string,
  agora = new Date(),
): string[] {
  const repositorio = obterRepositorio()
  const servico = repositorio.lerServicos().find((item) => item.id === servicoId && item.ativo)
  const profissional = repositorio
    .lerProfissionais()
    .find((item) => item.id === profissionalId && item.ativo)
  if (!servico || !profissional) return []

  const configuracao = repositorio.lerConfiguracao()
  const expediente = configuracao.expediente[diaDaSemana(data)]

  return gerarHorarios({
    expediente,
    intervaloMinutos: configuracao.intervaloMinutos,
    duracaoMinutos: servico.duracaoMinutos,
    data,
    agora,
    ocupados: intervalosOcupados(
      repositorio.lerAgendamentos(),
      repositorio.lerServicos(),
      profissionalId,
      data,
    ),
  })
}

export function confirmarAgendamento(
  entrada: NovaReserva,
  agora = new Date(),
): Resultado<AgendamentoDetalhado> {
  const clienteNome = entrada.clienteNome.trim()
  const telefone = apenasDigitos(entrada.telefone)

  if (!clienteNome) return { ok: false, mensagem: 'Informe o nome.' }
  if (!telefoneValido(telefone)) {
    return { ok: false, mensagem: 'Informe o telefone com DDD. Exemplo: (24) 99817-9981.' }
  }

  const livres = horariosDisponiveis(entrada.servicoId, entrada.profissionalId, entrada.data, agora)
  if (!livres.includes(entrada.horario)) {
    return { ok: false, mensagem: 'Esse horário não está disponível.' }
  }

  const agendamento: Agendamento = {
    id: criarId(),
    clienteNome,
    telefone,
    servicoId: entrada.servicoId,
    profissionalId: entrada.profissionalId,
    data: entrada.data,
    horario: entrada.horario,
    observacoes: entrada.observacoes?.trim() ?? '',
    status: 'Agendado',
    criadoEm: agoraLocalIso(agora),
  }

  const repositorio = obterRepositorio()
  repositorio.gravarAgendamentos([...repositorio.lerAgendamentos(), agendamento])
  return { ok: true, valor: detalhar(agendamento) }
}

export function listarAgenda(): AgendamentoDetalhado[] {
  return obterRepositorio()
    .lerAgendamentos()
    .map(detalhar)
    .sort((a, b) => `${a.data}T${a.horario}`.localeCompare(`${b.data}T${b.horario}`))
}

export function buscarPorTelefone(telefoneInformado: string): AgendamentoDetalhado[] {
  const telefone = apenasDigitos(telefoneInformado)
  if (!telefone) return []

  return listarAgenda()
    .filter((agendamento) => agendamento.telefone === telefone)
    .sort((a, b) => `${b.data}T${b.horario}`.localeCompare(`${a.data}T${a.horario}`))
}

export function cancelarAgendamento(id: string, agora = new Date()): Resultado<AgendamentoDetalhado> {
  const repositorio = obterRepositorio()
  const lista = repositorio.lerAgendamentos()
  const atual = lista.find((agendamento) => agendamento.id === id)

  if (!atual) return { ok: false, mensagem: 'Agendamento não encontrado.' }
  if (atual.status !== 'Agendado') {
    return { ok: false, mensagem: 'Só um horário agendado pode ser cancelado.' }
  }
  if (horarioJaPassou(atual.data, atual.horario, agora)) {
    return { ok: false, mensagem: 'Não é possível cancelar um horário que já passou.' }
  }

  const cancelado: Agendamento = { ...atual, status: 'Cancelado' }
  repositorio.gravarAgendamentos(lista.map((item) => (item.id === id ? cancelado : item)))
  return { ok: true, valor: detalhar(cancelado) }
}

export function concluirAgendamento(id: string): Resultado<AgendamentoDetalhado> {
  const repositorio = obterRepositorio()
  const lista = repositorio.lerAgendamentos()
  const atual = lista.find((agendamento) => agendamento.id === id)

  if (!atual) return { ok: false, mensagem: 'Agendamento não encontrado.' }
  if (atual.status !== 'Agendado') {
    return { ok: false, mensagem: 'Só um horário agendado pode ser concluído.' }
  }

  const concluido: Agendamento = { ...atual, status: 'Concluído' }
  repositorio.gravarAgendamentos(lista.map((item) => (item.id === id ? concluido : item)))
  return { ok: true, valor: detalhar(concluido) }
}
