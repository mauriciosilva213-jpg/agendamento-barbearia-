import type {
  Agendamento,
  AgendamentoDetalhado,
  Profissional,
  Resultado,
  Servico,
} from '@/models/tipos'
import { gerarHorarios, intervalosOcupados } from '@/services/disponibilidade'
import { obterRepositorio } from '@/storage'
import { ErroConflitoHorario, ErroIntegridadeTenant } from '@/storage/repositorio'
import { criarId } from '@/utils/id'
import { agoraDeDataHora, diaDaSemana, horarioJaPassou } from '@/utils/tempo'
import { apenasDigitos, telefoneValido } from '@/utils/telefone'

const REGEX_DATA = /^\d{4}-\d{2}-\d{2}$/
const REGEX_HORA = /^\d{2}:\d{2}$/

export interface NovaReserva {
  servicoId: string
  profissionalId: string
  data: string
  horario: string
  clienteNome: string
  telefone: string
  observacoes?: string
}

function detalhar(
  agendamento: Agendamento,
  servicos: Servico[],
  profissionais: Profissional[],
): AgendamentoDetalhado {
  const servico = servicos.find((item) => item.id === agendamento.servicoId)
  const profissional = profissionais.find((item) => item.id === agendamento.profissionalId)

  return {
    ...agendamento,
    servicoNome: servico?.nome ?? 'Serviço',
    profissionalNome: profissional?.nome ?? 'Profissional',
    duracaoMinutos:
      agendamento.duracaoMinutos > 0
        ? agendamento.duracaoMinutos
        : (servico?.duracaoMinutos ?? 0),
    preco: servico?.preco ?? 0,
  }
}

export interface DataDisponivel {
  data: string
  dataFormatada: string
  diaSemana: string
}

const ROTULO_SEMANA_EXTENSO: Record<string, string> = {
  segunda: 'segunda-feira',
  terca: 'terça-feira',
  quarta: 'quarta-feira',
  quinta: 'quinta-feira',
  sexta: 'sexta-feira',
  sabado: 'sábado',
  domingo: 'domingo',
}

function formatarDataIso(data: Date): string {
  const ano = data.getFullYear()
  const mes = String(data.getMonth() + 1).padStart(2, '0')
  const dia = String(data.getDate()).padStart(2, '0')
  return `${ano}-${mes}-${dia}`
}

export async function datasDisponiveis(
  barbeariaId: string,
  servicoId: string,
  profissionalId: string,
  agora: Date,
  quantidadeDias = 14,
): Promise<DataDisponivel[]> {
  const repositorio = obterRepositorio()
  const base = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate())
  const fimPeriodo = new Date(base)
  fimPeriodo.setDate(base.getDate() + Math.max(0, quantidadeDias - 1))

  const [servico, profissional, servicos, expediente, configuracao, agendamentos] =
    await Promise.all([
      repositorio.obterServico(barbeariaId, servicoId),
      repositorio.obterProfissional(barbeariaId, profissionalId),
      repositorio.listarServicos(barbeariaId),
      repositorio.listarExpediente(barbeariaId),
      repositorio.obterConfiguracao(barbeariaId),
      repositorio.listarAgendamentosPorPeriodo(barbeariaId, {
        profissionalId,
        dataInicio: formatarDataIso(base),
        dataFim: formatarDataIso(fimPeriodo),
        apenasAgendados: true,
      }),
    ])

  if (!servico || !servico.ativo || !profissional || !profissional.ativo) return []

  const resultado: DataDisponivel[] = []

  for (let offset = 0; offset < quantidadeDias; offset += 1) {
    const atual = new Date(base)
    atual.setDate(base.getDate() + offset)
    const ano = atual.getFullYear()
    const mes = String(atual.getMonth() + 1).padStart(2, '0')
    const dia = String(atual.getDate()).padStart(2, '0')
    const dataIso = `${ano}-${mes}-${dia}`
    const chaveDia = diaDaSemana(dataIso)

    const livres = gerarHorarios({
      expediente: expediente[chaveDia],
      intervaloMinutos: configuracao.intervaloMinutos,
      duracaoMinutos: servico.duracaoMinutos,
      data: dataIso,
      agora,
      ocupados: intervalosOcupados(agendamentos, servicos, profissionalId, dataIso),
    })

    if (livres.length > 0) {
      resultado.push({
        data: dataIso,
        dataFormatada: `${dia}/${mes}/${ano}`,
        diaSemana: ROTULO_SEMANA_EXTENSO[chaveDia] ?? chaveDia,
      })
    }
  }

  return resultado
}

export async function horariosDisponiveis(
  barbeariaId: string,
  servicoId: string,
  profissionalId: string,
  data: string,
  agora: Date,
): Promise<string[]> {
  if (!REGEX_DATA.test(data)) return []

  const repositorio = obterRepositorio()
  const [servico, profissional, servicos, expediente, configuracao, agendamentos] =
    await Promise.all([
      repositorio.obterServico(barbeariaId, servicoId),
      repositorio.obterProfissional(barbeariaId, profissionalId),
      repositorio.listarServicos(barbeariaId),
      repositorio.listarExpediente(barbeariaId),
      repositorio.obterConfiguracao(barbeariaId),
      repositorio.listarAgendamentosPorPeriodo(barbeariaId, {
        profissionalId,
        dataInicio: data,
        dataFim: data,
        apenasAgendados: true,
      }),
    ])

  if (!servico || !servico.ativo || !profissional || !profissional.ativo) return []

  return gerarHorarios({
    expediente: expediente[diaDaSemana(data)],
    intervaloMinutos: configuracao.intervaloMinutos,
    duracaoMinutos: servico.duracaoMinutos,
    data,
    agora,
    ocupados: intervalosOcupados(agendamentos, servicos, profissionalId, data),
  })
}

export async function confirmarAgendamento(
  barbeariaId: string,
  entrada: NovaReserva,
  dataAtual: string,
  horaAtual: string,
): Promise<Resultado<AgendamentoDetalhado>> {
  const clienteNome = entrada.clienteNome.trim()
  const telefone = apenasDigitos(entrada.telefone)

  if (!clienteNome) return { ok: false, mensagem: 'Informe o nome.' }
  if (!telefoneValido(telefone)) {
    return { ok: false, mensagem: 'Informe o telefone com DDD. Exemplo: (24) 99817-9981.' }
  }
  if (!REGEX_DATA.test(entrada.data) || !REGEX_HORA.test(entrada.horario)) {
    return { ok: false, mensagem: 'Data ou horário inválido.' }
  }

  const agora = agoraDoCliente(dataAtual, horaAtual)
  if (!agora) return { ok: false, mensagem: 'Não foi possível confirmar a data e a hora.' }

  const livres = await horariosDisponiveis(
    barbeariaId,
    entrada.servicoId,
    entrada.profissionalId,
    entrada.data,
    agora,
  )
  if (!livres.includes(entrada.horario)) {
    return { ok: false, mensagem: 'Esse horário não está disponível.' }
  }

  const repositorio = obterRepositorio()
  const [servico, profissional] = await Promise.all([
    repositorio.obterServico(barbeariaId, entrada.servicoId),
    repositorio.obterProfissional(barbeariaId, entrada.profissionalId),
  ])
  if (!servico || !servico.ativo) return { ok: false, mensagem: 'Serviço não encontrado.' }
  if (!profissional || !profissional.ativo) {
    return { ok: false, mensagem: 'Profissional não encontrado.' }
  }

  const agendamento: Agendamento = {
    id: criarId(),
    barbeariaId,
    clienteNome,
    telefone,
    servicoId: entrada.servicoId,
    profissionalId: entrada.profissionalId,
    data: entrada.data,
    horario: entrada.horario,
    duracaoMinutos: servico.duracaoMinutos,
    observacoes: entrada.observacoes?.trim() ?? '',
    status: 'Agendado',
    criadoEm: '',
  }

  try {
    await repositorio.inserirAgendamento(barbeariaId, agendamento)
  } catch (erro) {
    if (erro instanceof ErroConflitoHorario) {
      return { ok: false, mensagem: 'Esse horário acabou de ser reservado. Escolha outro.' }
    }
    if (erro instanceof ErroIntegridadeTenant) {
      return { ok: false, mensagem: erro.message }
    }
    throw erro
  }

  return { ok: true, valor: detalhar(agendamento, [servico], [profissional]) }
}

export async function listarAgenda(barbeariaId: string): Promise<AgendamentoDetalhado[]> {
  const repositorio = obterRepositorio()
  const [agendamentos, servicos, profissionais] = await Promise.all([
    repositorio.listarAgendamentos(barbeariaId),
    repositorio.listarServicos(barbeariaId),
    repositorio.listarProfissionais(barbeariaId),
  ])
  return agendamentos
    .map((item) => detalhar(item, servicos, profissionais))
    .sort((a, b) => `${a.data}T${a.horario}`.localeCompare(`${b.data}T${b.horario}`))
}

export async function buscarPorTelefone(
  barbeariaId: string,
  telefoneInformado: string,
): Promise<AgendamentoDetalhado[]> {
  const telefone = apenasDigitos(telefoneInformado)
  if (!telefoneValido(telefone)) return []

  const repositorio = obterRepositorio()
  const [agendamentos, servicos, profissionais] = await Promise.all([
    repositorio.listarAgendamentosPorTelefone(barbeariaId, telefone),
    repositorio.listarServicos(barbeariaId),
    repositorio.listarProfissionais(barbeariaId),
  ])

  return agendamentos
    .map((item) => detalhar(item, servicos, profissionais))
    .sort((a, b) => `${b.data}T${b.horario}`.localeCompare(`${a.data}T${a.horario}`))
}

export async function cancelarAgendamento(
  barbeariaId: string,
  id: string,
  telefoneAutorizado: string,
  dataAtual: string,
  horaAtual: string,
): Promise<Resultado<AgendamentoDetalhado>> {
  const telefone = apenasDigitos(telefoneAutorizado)
  if (!telefoneValido(telefone)) {
    return { ok: false, mensagem: 'Consulte seus horários com seu telefone antes de cancelar.' }
  }

  const agora = agoraDoCliente(dataAtual, horaAtual)
  if (!agora) return { ok: false, mensagem: 'Não foi possível confirmar a data e a hora.' }

  const repositorio = obterRepositorio()
  const atual = await repositorio.obterAgendamentoPorId(barbeariaId, id)

  if (!atual || atual.barbeariaId !== barbeariaId) {
    return { ok: false, mensagem: 'Agendamento não encontrado.' }
  }
  if (atual.telefone !== telefone) {
    return { ok: false, mensagem: 'Você não tem autorização para cancelar este agendamento.' }
  }
  if (atual.status !== 'Agendado') {
    return { ok: false, mensagem: 'Só um horário agendado pode ser cancelado.' }
  }
  if (horarioJaPassou(atual.data, atual.horario, agora)) {
    return { ok: false, mensagem: 'Não é possível cancelar um horário que já passou.' }
  }

  return mudarStatus(barbeariaId, id, 'Cancelado')
}

export async function concluirAgendamento(
  barbeariaId: string,
  id: string,
): Promise<Resultado<AgendamentoDetalhado>> {
  const repositorio = obterRepositorio()
  const atual = await repositorio.obterAgendamentoPorId(barbeariaId, id)

  if (!atual || atual.barbeariaId !== barbeariaId) {
    return { ok: false, mensagem: 'Agendamento não encontrado.' }
  }
  if (atual.status !== 'Agendado') {
    return { ok: false, mensagem: 'Só um horário agendado pode ser concluído.' }
  }

  return mudarStatus(barbeariaId, id, 'Concluído')
}

async function mudarStatus(
  barbeariaId: string,
  id: string,
  status: 'Cancelado' | 'Concluído',
): Promise<Resultado<AgendamentoDetalhado>> {
  const repositorio = obterRepositorio()
  try {
    await repositorio.atualizarStatus(barbeariaId, id, status)
  } catch (erro) {
    return { ok: false, mensagem: erro instanceof Error ? erro.message : 'Não foi possível atualizar.' }
  }

  const atualizado = await repositorio.obterAgendamentoPorId(barbeariaId, id)
  if (!atualizado) return { ok: false, mensagem: 'Agendamento não encontrado.' }

  const [servico, profissional] = await Promise.all([
    repositorio.obterServico(barbeariaId, atualizado.servicoId),
    repositorio.obterProfissional(barbeariaId, atualizado.profissionalId),
  ])

  return {
    ok: true,
    valor: detalhar(atualizado, servico ? [servico] : [], profissional ? [profissional] : []),
  }
}

function agoraDoCliente(dataAtual: string, horaAtual: string): Date | null {
  if (!REGEX_DATA.test(dataAtual) || !REGEX_HORA.test(horaAtual)) return null
  return agoraDeDataHora(dataAtual, horaAtual)
}
