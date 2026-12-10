import type { AgendamentoDetalhado, DiaSemana, ExpedienteDia, Profissional } from '@/models/tipos'
import { dataLocal, dataParaDate, diaDaSemana, horarioDeMinutos, minutosDoHorario } from '@/utils/tempo'

const SLOT = 30

function somarDiasIso(dataIso: string, dias: number): string {
  const data = dataParaDate(dataIso)
  data.setDate(data.getDate() + dias)
  return dataLocal(data)
}

function rotuloDia(dataIso: string) {
  return dataParaDate(dataIso).toLocaleDateString('pt-BR', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
  })
}

/** Monta linhas resumidas de horários livres para divulgação (próximos dias abertos). */
export function montarLinhasHorariosLivres(params: {
  agenda: AgendamentoDetalhado[]
  profissionais: Profissional[]
  expediente: Record<DiaSemana, ExpedienteDia> | null | undefined
  aPartirDe?: string
  diasOlhar?: number
  maxDias?: number
  maxSlotsPorDia?: number
}): string[] {
  const ativos = params.profissionais.filter((p) => p.ativo !== false)
  if (ativos.length === 0 || !params.expediente) return []

  const inicio = params.aPartirDe ?? dataLocal()
  const diasOlhar = params.diasOlhar ?? 7
  const maxDias = params.maxDias ?? 4
  const maxSlots = params.maxSlotsPorDia ?? 4
  const linhas: string[] = []

  for (let i = 0; i < diasOlhar && linhas.length < maxDias; i += 1) {
    const dia = somarDiasIso(inicio, i)
    const chave = diaDaSemana(dia)
    const exp = params.expediente[chave]
    if (!exp?.aberto || !exp.inicio || !exp.fim) continue

    const inicioMin = minutosDoHorario(exp.inicio)
    const fimMin = minutosDoHorario(exp.fim)
    const livres: string[] = []

    for (let minuto = inicioMin; minuto + SLOT <= fimMin; minuto += SLOT) {
      if (
        exp.pausaAtiva !== false &&
        exp.pausaInicio &&
        exp.pausaFim
      ) {
        const p0 = minutosDoHorario(exp.pausaInicio)
        const p1 = minutosDoHorario(exp.pausaFim)
        if (minuto >= p0 && minuto < p1) continue
      }

      const horario = horarioDeMinutos(minuto)
      const algumLivre = ativos.some((pro) => {
        const ocupado = params.agenda.some(
          (item) =>
            item.status !== 'Cancelado' &&
            item.data === dia &&
            item.profissionalId === pro.id &&
            item.horario === horario,
        )
        return !ocupado
      })
      if (algumLivre) livres.push(horario)
      if (livres.length >= maxSlots) break
    }

    if (livres.length > 0) {
      linhas.push(`${rotuloDia(dia)}: ${livres.join(', ')}`)
    }
  }

  return linhas
}
