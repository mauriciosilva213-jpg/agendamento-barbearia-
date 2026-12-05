import { chaveStorageDaBarbearia } from '@/lib/tenant'
import { dataLocal } from '@/utils/tempo'

const CHAVE_VISITAS = 'barbergold-visitas-agenda'
const CHAVE_AGENDA_ATIVA = 'barbergold-agenda-online-ativa'

export type VisitaAgenda = {
  data: string
  criadoEm: string
}

function lerJson<T>(chave: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback
  try {
    const bruto = window.localStorage.getItem(chave)
    if (!bruto) return fallback
    return JSON.parse(bruto) as T
  } catch {
    return fallback
  }
}

function gravarJson(chave: string, valor: unknown) {
  try {
    window.localStorage.setItem(chave, JSON.stringify(valor))
  } catch {
    // ignora
  }
}

export function registrarVisitaAgenda(barbeariaId: string) {
  const chave = chaveStorageDaBarbearia(CHAVE_VISITAS, barbeariaId)
  const lista = lerJson<VisitaAgenda[]>(chave, [])
  const agora = new Date()
  lista.push({ data: dataLocal(agora), criadoEm: agora.toISOString() })
  // Mantém no máximo 180 dias de histórico leve.
  const corte = new Date(agora)
  corte.setDate(corte.getDate() - 180)
  const filtrada = lista.filter((item) => new Date(item.criadoEm).getTime() >= corte.getTime())
  gravarJson(chave, filtrada)
}

export function lerVisitasAgenda(barbeariaId: string): VisitaAgenda[] {
  return lerJson<VisitaAgenda[]>(chaveStorageDaBarbearia(CHAVE_VISITAS, barbeariaId), [])
}

export function agendaOnlineAtiva(barbeariaId: string): boolean {
  if (typeof window === 'undefined') return true
  try {
    const valor = window.localStorage.getItem(chaveStorageDaBarbearia(CHAVE_AGENDA_ATIVA, barbeariaId))
    if (valor === null) return true
    return valor === '1'
  } catch {
    return true
  }
}

export function definirAgendaOnlineAtiva(barbeariaId: string, ativa: boolean) {
  try {
    window.localStorage.setItem(
      chaveStorageDaBarbearia(CHAVE_AGENDA_ATIVA, barbeariaId),
      ativa ? '1' : '0',
    )
  } catch {
    // ignora
  }
}

export function contarVisitasNoPeriodo(
  visitas: VisitaAgenda[],
  inicio: string,
  fim: string,
): number {
  return visitas.filter((item) => item.data >= inicio && item.data <= fim).length
}
