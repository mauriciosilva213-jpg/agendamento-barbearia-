import { DIAS_SEMANA, type DiaSemana, type ExpedienteDia } from '@/models/tipos'

export function minutosDoHorario(horario: string): number {
  const [hora, minuto] = horario.split(':').map(Number)
  return hora * 60 + minuto
}

export function horarioDeMinutos(total: number): string {
  const hora = Math.floor(total / 60)
  const minuto = total % 60
  return `${String(hora).padStart(2, '0')}:${String(minuto).padStart(2, '0')}`
}

export function dataParaDate(data: string, horario = '00:00'): Date {
  const [ano, mes, dia] = data.split('-').map(Number)
  const [hora, minuto] = horario.split(':').map(Number)
  return new Date(ano, mes - 1, dia, hora, minuto, 0, 0)
}

export function dataLocal(agora = new Date()): string {
  const mes = String(agora.getMonth() + 1).padStart(2, '0')
  const dia = String(agora.getDate()).padStart(2, '0')
  return `${agora.getFullYear()}-${mes}-${dia}`
}

export function agoraLocalIso(agora = new Date()): string {
  const hora = String(agora.getHours()).padStart(2, '0')
  const minuto = String(agora.getMinutes()).padStart(2, '0')
  const segundo = String(agora.getSeconds()).padStart(2, '0')
  return `${dataLocal(agora)}T${hora}:${minuto}:${segundo}`
}

/** Data e hora do aparelho que está usando o app, para o servidor saber o que já passou. */
export function dataHoraLocalAtual(agora = new Date()): { dataAtual: string; horaAtual: string } {
  const hora = String(agora.getHours()).padStart(2, '0')
  const minuto = String(agora.getMinutes()).padStart(2, '0')
  return { dataAtual: dataLocal(agora), horaAtual: `${hora}:${minuto}` }
}

/** Reconstrói o instante local a partir de data (AAAA-MM-DD) e hora (HH:mm). */
export function agoraDeDataHora(dataAtual: string, horaAtual: string): Date {
  const [ano, mes, dia] = dataAtual.split('-').map(Number)
  const [hora, minuto] = horaAtual.split(':').map(Number)
  return new Date(ano, mes - 1, dia, hora, minuto, 0, 0)
}

/** Aberto quando o dia está marcado e o horário atual cai entre início e fim. */
export function barbeariaAbertaAgora(
  expediente: Record<DiaSemana, ExpedienteDia> | null | undefined,
  agora = new Date(),
): boolean | null {
  if (!expediente) return null
  const dia = expediente[diaDaSemana(dataLocal(agora))]
  if (!dia?.aberto || !dia.inicio || !dia.fim) return false
  const minutos = agora.getHours() * 60 + agora.getMinutes()
  return minutos >= minutosDoHorario(dia.inicio) && minutos < minutosDoHorario(dia.fim)
}

export function diaDaSemana(data: string): DiaSemana {
  const indice = dataParaDate(data).getDay()
  const ordem: DiaSemana[] = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado']
  return ordem[indice] ?? DIAS_SEMANA[0]
}

export function horarioJaPassou(data: string, horario: string, agora = new Date()): boolean {
  const instante = dataParaDate(data, horario).getTime()
  const referencia = new Date(agora)
  referencia.setSeconds(0, 0)
  return instante < referencia.getTime()
}

export function formatarData(data: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
  }).format(dataParaDate(data))
}

export function formatarDataCurta(data: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(dataParaDate(data))
}

export function formatarPreco(valor: number): string {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

export function intervalosCruzam(
  inicioA: number,
  fimA: number,
  inicioB: number,
  fimB: number,
): boolean {
  return inicioA < fimB && inicioB < fimA
}
