import type { Agendamento, ExpedienteDia, Servico } from '@/models/tipos'
import {
  horarioDeMinutos,
  horarioJaPassou,
  intervalosCruzam,
  minutosDoHorario,
} from '@/utils/tempo'

export interface IntervaloOcupado {
  inicioMinutos: number
  fimMinutos: number
}

export function intervalosOcupados(
  agendamentos: Agendamento[],
  servicos: Servico[],
  profissionalId: string,
  data: string,
): IntervaloOcupado[] {
  return agendamentos
    .filter(
      (agendamento) =>
        agendamento.status === 'Agendado' &&
        agendamento.profissionalId === profissionalId &&
        agendamento.data === data,
    )
    .map((agendamento) => {
      // Prioriza a duração histórica gravada no agendamento; usa o serviço atual apenas como fallback.
      const duracao =
        agendamento.duracaoMinutos > 0
          ? agendamento.duracaoMinutos
          : (servicos.find((servico) => servico.id === agendamento.servicoId)?.duracaoMinutos ?? 0)
      const inicioMinutos = minutosDoHorario(agendamento.horario)
      return { inicioMinutos, fimMinutos: inicioMinutos + duracao }
    })
}

export function gerarHorarios(entrada: {
  expediente: ExpedienteDia
  intervaloMinutos: number
  duracaoMinutos: number
  data: string
  agora?: Date
  ocupados: IntervaloOcupado[]
}): string[] {
  const { expediente, intervaloMinutos, duracaoMinutos, data, ocupados } = entrada
  const agora = entrada.agora ?? new Date()

  if (!expediente.aberto || !expediente.inicio || !expediente.fim) return []
  if (duracaoMinutos <= 0 || intervaloMinutos <= 0) return []

  const abertura = minutosDoHorario(expediente.inicio)
  const fechamento = minutosDoHorario(expediente.fim)
  const pausaInicio =
    expediente.pausaInicio && expediente.pausaFim ? minutosDoHorario(expediente.pausaInicio) : null
  const pausaFim =
    expediente.pausaInicio && expediente.pausaFim ? minutosDoHorario(expediente.pausaFim) : null
  const horarios: string[] = []

  for (let inicio = abertura; inicio + duracaoMinutos <= fechamento; inicio += intervaloMinutos) {
    const horario = horarioDeMinutos(inicio)
    if (horarioJaPassou(data, horario, agora)) continue

    const cruzaPausa =
      pausaInicio != null &&
      pausaFim != null &&
      pausaInicio < pausaFim &&
      intervalosCruzam(inicio, inicio + duracaoMinutos, pausaInicio, pausaFim)
    if (cruzaPausa) continue

    const cruzaOcupado = ocupados.some((ocupado) =>
      intervalosCruzam(inicio, inicio + duracaoMinutos, ocupado.inicioMinutos, ocupado.fimMinutos),
    )
    if (cruzaOcupado) continue

    horarios.push(horario)
  }

  return horarios
}
