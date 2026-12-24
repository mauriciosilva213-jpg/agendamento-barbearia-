export interface EventoCalendario {
  titulo: string
  data: string // YYYY-MM-DD
  horario: string // HH:MM
  duracaoMinutos?: number
  descricao?: string
  local?: string
}

function formatarDataHoraLocal(dataIso: string, horario: string, adicionarMinutos = 0): string {
  const [ano, mes, dia] = dataIso.split('-').map(Number)
  const [hora, minuto] = horario.split(':').map(Number)
  const data = new Date(ano, (mes || 1) - 1, dia || 1, hora || 0, (minuto || 0) + adicionarMinutos)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${data.getFullYear()}${pad(data.getMonth() + 1)}${pad(data.getDate())}T${pad(data.getHours())}${pad(data.getMinutes())}00`
}

function escaparIcs(texto: string): string {
  return texto
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;')
}

export function montarLinkGoogleCalendar(evento: EventoCalendario): string {
  const duracao = evento.duracaoMinutos && evento.duracaoMinutos > 0 ? evento.duracaoMinutos : 30
  const inicio = formatarDataHoraLocal(evento.data, evento.horario, 0)
  const fim = formatarDataHoraLocal(evento.data, evento.horario, duracao)
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: evento.titulo,
    dates: `${inicio}/${fim}`,
  })
  if (evento.descricao) params.set('details', evento.descricao)
  if (evento.local) params.set('location', evento.local)
  return `https://calendar.google.com/calendar/render?${params.toString()}`
}

export function gerarConteudoIcs(evento: EventoCalendario): string {
  const duracao = evento.duracaoMinutos && evento.duracaoMinutos > 0 ? evento.duracaoMinutos : 30
  const inicio = formatarDataHoraLocal(evento.data, evento.horario, 0)
  const fim = formatarDataHoraLocal(evento.data, evento.horario, duracao)
  const agora = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  const dtStamp = `${agora.getUTCFullYear()}${pad(agora.getUTCMonth() + 1)}${pad(agora.getUTCDate())}T${pad(agora.getUTCHours())}${pad(agora.getUTCMinutes())}${pad(agora.getUTCSeconds())}Z`
  const uid = `${inicio}-${Math.random().toString(36).slice(2, 10)}@barbergold`

  const linhas = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//BarberGold//Agendamento//PT',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${inicio}`,
    `DTEND:${fim}`,
    `SUMMARY:${escaparIcs(evento.titulo)}`,
  ]
  if (evento.descricao) linhas.push(`DESCRIPTION:${escaparIcs(evento.descricao)}`)
  if (evento.local) linhas.push(`LOCATION:${escaparIcs(evento.local)}`)
  linhas.push('END:VEVENT', 'END:VCALENDAR')
  return linhas.join('\r\n')
}

export function baixarArquivoIcs(evento: EventoCalendario, nomeArquivo = 'agendamento-barbergold.ics') {
  const conteudo = gerarConteudoIcs(evento)
  const blob = new Blob([conteudo], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = nomeArquivo
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
