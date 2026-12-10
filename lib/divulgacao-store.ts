import { promises as fs } from 'fs'
import path from 'path'

export type VisitaAgendaServidor = {
  data: string
  criadoEm: string
  origem?: string
}

export type PerfilPublicoDivulgacao = {
  nome: string
  redes: { id: string; tipo: string; valor: string; rotulo: string }[]
  atualizadoEm: string
}

type EstadoBarbearia = {
  agendaAtiva: boolean
  visitas: VisitaAgendaServidor[]
  perfil: PerfilPublicoDivulgacao | null
}

type Store = Record<string, EstadoBarbearia>

const ARQUIVO = path.join(process.cwd(), '.data', 'divulgacao.json')

function estadoVazio(): EstadoBarbearia {
  return { agendaAtiva: true, visitas: [], perfil: null }
}

async function lerStore(): Promise<Store> {
  try {
    const bruto = await fs.readFile(ARQUIVO, 'utf8')
    const parsed = JSON.parse(bruto) as Store
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

async function gravarStore(store: Store) {
  await fs.mkdir(path.dirname(ARQUIVO), { recursive: true })
  await fs.writeFile(ARQUIVO, JSON.stringify(store, null, 2), 'utf8')
}

async function comBarbearia(barbeariaId: string): Promise<{ store: Store; estado: EstadoBarbearia }> {
  const store = await lerStore()
  const estado = store[barbeariaId] ?? estadoVazio()
  store[barbeariaId] = estado
  return { store, estado }
}

export async function registrarVisitaServidor(
  barbeariaId: string,
  visita: VisitaAgendaServidor,
) {
  const { store, estado } = await comBarbearia(barbeariaId)
  estado.visitas.push(visita)
  const corte = Date.now() - 180 * 24 * 60 * 60 * 1000
  estado.visitas = estado.visitas.filter((item) => new Date(item.criadoEm).getTime() >= corte)
  await gravarStore(store)
}

export async function lerVisitasServidor(barbeariaId: string): Promise<VisitaAgendaServidor[]> {
  const { estado } = await comBarbearia(barbeariaId)
  return estado.visitas
}

export async function lerAgendaAtivaServidor(barbeariaId: string): Promise<boolean> {
  const { estado } = await comBarbearia(barbeariaId)
  return estado.agendaAtiva
}

export async function definirAgendaAtivaServidor(barbeariaId: string, ativa: boolean) {
  const { store, estado } = await comBarbearia(barbeariaId)
  estado.agendaAtiva = ativa
  await gravarStore(store)
}

export async function gravarPerfilPublicoServidor(
  barbeariaId: string,
  perfil: PerfilPublicoDivulgacao,
) {
  const { store, estado } = await comBarbearia(barbeariaId)
  estado.perfil = perfil
  await gravarStore(store)
}

export async function lerPerfilPublicoServidor(
  barbeariaId: string,
): Promise<PerfilPublicoDivulgacao | null> {
  const { estado } = await comBarbearia(barbeariaId)
  return estado.perfil
}
