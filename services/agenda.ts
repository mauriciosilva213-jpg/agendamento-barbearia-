import type {
  Agendamento,
  AgendamentoDetalhado,
  Profissional,
  Resultado,
  Servico,
} from '@/models/tipos'
import { gerarHorarios, intervalosOcupados } from '@/services/disponibilidade'
import { obterRepositorio } from '@/storage'
import { ErroConflitoHorario } from '@/storage/repositorio'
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
    duracaoMinutos: servico?.duracaoMinutos ?? 0,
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

export async function datasDisponiveis(
  servicoId: string,
  profissionalId: string,
  agora: Date,
  quantidadeDias = 14,
): Promise<DataDisponivel[]> {
  const repositorio = obterRepositorio()
  const [servicos, profissionais, expediente, configuracao, agendamentos] = await Promise.all([
    repositorio.listarServicos(),
    repositorio.listarProfissionais(),
    repositorio.listarExpediente(),
    repositorio.obterConfiguracao(),
    repositorio.listarAgendamentos(),
  ])

  const servico = servicos.find((item) => item.id === servicoId && item.ativo)
  const profissional = profissionais.find((item) => item.id === profissionalId && item.ativo)
  if (!servico || !profissional) return []

  const resultado: DataDisponivel[] = []
  const base = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate())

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
  servicoId: string,
  profissionalId: string,
  data: string,
  agora: Date,
): Promise<string[]> {
  if (!REGEX_DATA.test(data)) return []

  const repositorio = obterRepositorio()
  const [servicos, profissionais, expediente, configuracao, agendamentos] = await Promise.all([
    repositorio.listarServicos(),
    repositorio.listarProfissionais(),
    repositorio.listarExpediente(),
    repositorio.obterConfiguracao(),
    repositorio.listarAgendamentos(),
  ])

  const servico = servicos.find((item) => item.id === servicoId && item.ativo)
  const profissional = profissionais.find((item) => item.id === profissionalId && item.ativo)
  if (!servico || !profissional) return []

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
    entrada.servicoId,
    entrada.profissionalId,
    entrada.data,
    agora,
  )
  if (!livres.includes(entrada.horario)) {
    return { ok: false, mensagem: 'Esse horário não está disponível.' }
  }

  const repositorio = obterRepositorio()
  const [servicos, profissionais] = await Promise.all([
    repositorio.listarServicos(),
    repositorio.listarProfissionais(),
  ])
  const servico = servicos.find((item) => item.id === entrada.servicoId)
  if (!servico) return { ok: false, mensagem: 'Serviço não encontrado.' }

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
    criadoEm: '',
  }

  try {
    await repositorio.inserirAgendamento(agendamento, servico.duracaoMinutos)
  } catch (erro) {
    if (erro instanceof ErroConflitoHorario) {
      return { ok: false, mensagem: 'Esse horário acabou de ser reservado. Escolha outro.' }
    }
    throw erro
  }

  return { ok: true, valor: detalhar(agendamento, servicos, profissionais) }
}

export async function listarAgenda(): Promise<AgendamentoDetalhado[]> {
  const repositorio = obterRepositorio()
  const [agendamentos, servicos, profissionais] = await Promise.all([
    repositorio.listarAgendamentos(),
    repositorio.listarServicos(),
    repositorio.listarProfissionais(),
  ])
  return agendamentos
    .map((item) => detalhar(item, servicos, profissionais))
    .sort((a, b) => `${a.data}T${a.horario}`.localeCompare(`${b.data}T${b.horario}`))
}

export async function buscarPorTelefone(telefoneInformado: string): Promise<AgendamentoDetalhado[]> {
  const telefone = apenasDigitos(telefoneInformado)
  if (!telefone) return []

  return (await listarAgenda())
    .filter((agendamento) => agendamento.telefone === telefone)
    .sort((a, b) => `${b.data}T${b.horario}`.localeCompare(`${a.data}T${a.horario}`))
}

export async function cancelarAgendamento(
  id: string,
  dataAtual: string,
  horaAtual: string,
): Promise<Resultado<AgendamentoDetalhado>> {
  const agora = agoraDoCliente(dataAtual, horaAtual)
  if (!agora) return { ok: false, mensagem: 'Não foi possível confirmar a data e a hora.' }

  const repositorio = obterRepositorio()
  const atual = (await repositorio.listarAgendamentos()).find((item) => item.id === id)

  if (!atual) return { ok: false, mensagem: 'Agendamento não encontrado.' }
  if (atual.status !== 'Agendado') {
    return { ok: false, mensagem: 'Só um horário agendado pode ser cancelado.' }
  }
  if (horarioJaPassou(atual.data, atual.horario, agora)) {
    return { ok: false, mensagem: 'Não é possível cancelar um horário que já passou.' }
  }

  return mudarStatus(id, 'Cancelado')
}

export async function concluirAgendamento(id: string): Promise<Resultado<AgendamentoDetalhado>> {
  const atual = (await obterRepositorio().listarAgendamentos()).find((item) => item.id === id)

  if (!atual) return { ok: false, mensagem: 'Agendamento não encontrado.' }
  if (atual.status !== 'Agendado') {
    return { ok: false, mensagem: 'Só um horário agendado pode ser concluído.' }
  }

  return mudarStatus(id, 'Concluído')
}

async function mudarStatus(
  id: string,
  status: 'Cancelado' | 'Concluído',
): Promise<Resultado<AgendamentoDetalhado>> {
  const repositorio = obterRepositorio()
  try {
    await repositorio.atualizarStatus(id, status)
  } catch (erro) {
    return { ok: false, mensagem: erro instanceof Error ? erro.message : 'Não foi possível atualizar.' }
  }
  const atualizado = (await listarAgenda()).find((item) => item.id === id)
  if (!atualizado) return { ok: false, mensagem: 'Agendamento não encontrado.' }
  return { ok: true, valor: atualizado }
}

function agoraDoCliente(dataAtual: string, horaAtual: string): Date | null {
  if (!REGEX_DATA.test(dataAtual) || !REGEX_HORA.test(horaAtual)) return null
  return agoraDeDataHora(dataAtual, horaAtual)
}
