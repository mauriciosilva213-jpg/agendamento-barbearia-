import { chaveStorageDaBarbearia } from '@/lib/tenant'
import { dataLocal } from '@/utils/tempo'

const CHAVE_VISITAS = 'barbergold-visitas-agenda'
const CHAVE_AGENDA_ATIVA = 'barbergold-agenda-online-ativa'

export type VisitaAgenda = {
  data: string
  criadoEm: string
  origem?: string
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

export function registrarVisitaAgenda(barbeariaId: string, origem?: string) {
  const chave = chaveStorageDaBarbearia(CHAVE_VISITAS, barbeariaId)
  const lista = lerJson<VisitaAgenda[]>(chave, [])
  const agora = new Date()
  lista.push({
    data: dataLocal(agora),
    criadoEm: agora.toISOString(),
    origem,
  })
  const corte = new Date(agora)
  corte.setDate(corte.getDate() - 180)
  const filtrada = lista.filter((item) => new Date(item.criadoEm).getTime() >= corte.getTime())
  gravarJson(chave, filtrada)

  if (typeof window !== 'undefined') {
    void fetch('/api/divulgacao/visita', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ barbeariaId, origem }),
      keepalive: true,
    }).catch(() => {
      // mantém o registro local se a API falhar
    })
  }
}

export function lerVisitasAgenda(barbeariaId: string): VisitaAgenda[] {
  return lerJson<VisitaAgenda[]>(chaveStorageDaBarbearia(CHAVE_VISITAS, barbeariaId), [])
}

export async function sincronizarVisitasAgenda(barbeariaId: string): Promise<VisitaAgenda[]> {
  try {
    const resposta = await fetch(
      `/api/divulgacao/visitas?barbeariaId=${encodeURIComponent(barbeariaId)}`,
      { cache: 'no-store' },
    )
    if (!resposta.ok) return lerVisitasAgenda(barbeariaId)
    const dados = (await resposta.json()) as { ok?: boolean; visitas?: VisitaAgenda[] }
    if (dados.ok && Array.isArray(dados.visitas)) {
      gravarJson(chaveStorageDaBarbearia(CHAVE_VISITAS, barbeariaId), dados.visitas)
      return dados.visitas
    }
  } catch {
    // fallback local
  }
  return lerVisitasAgenda(barbeariaId)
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
  if (typeof window !== 'undefined') {
    void fetch('/api/divulgacao/agenda-ativa', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ barbeariaId, ativa }),
    }).catch(() => {
      // estado local permanece
    })
  }
}

export async function carregarAgendaOnlineAtiva(barbeariaId: string): Promise<boolean> {
  try {
    const resposta = await fetch(
      `/api/divulgacao/agenda-ativa?barbeariaId=${encodeURIComponent(barbeariaId)}`,
      { cache: 'no-store' },
    )
    if (!resposta.ok) return agendaOnlineAtiva(barbeariaId)
    const dados = (await resposta.json()) as { ok?: boolean; ativa?: boolean }
    if (dados.ok && typeof dados.ativa === 'boolean') {
      definirAgendaOnlineAtivaLocal(barbeariaId, dados.ativa)
      return dados.ativa
    }
  } catch {
    // fallback
  }
  return agendaOnlineAtiva(barbeariaId)
}

function definirAgendaOnlineAtivaLocal(barbeariaId: string, ativa: boolean) {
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
