import { chaveStorageDaBarbearia } from '@/lib/tenant'
import { dataLocal, dataParaDate } from '@/utils/tempo'

export type EscopoConta = 'negocio' | 'pessoal'
export type StatusConta = 'a-vencer' | 'atrasada' | 'paga'
export type TipoConta = 'pagar' | 'receber'

export type ContaNegocio = {
  id: string
  titulo: string
  valor: number
  vencimento: string
  tipo: TipoConta
  categoria: string
  escopo: EscopoConta
  fixa: boolean
  parcelamento: boolean
  status: StatusConta
  criadoEm: string
}

export const CHAVE_CONTAS_NEGOCIO = 'barbergold-contas-negocio'

export const CATEGORIAS_CONTA = [
  'Aluguel',
  'Fornecedor',
  'Salários',
  'Impostos',
  'Utilidades',
  'Outros',
] as const

function lerJson<T>(chave: string, fallback: T): T {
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

export function statusAtualizadoConta(conta: ContaNegocio, hoje = dataLocal()): ContaNegocio {
  if (conta.status === 'paga') return conta
  if (conta.vencimento < hoje) return { ...conta, status: 'atrasada' }
  return { ...conta, status: 'a-vencer' }
}

export function lerContasNegocio(barbeariaId: string): ContaNegocio[] {
  const chave = chaveStorageDaBarbearia(CHAVE_CONTAS_NEGOCIO, barbeariaId)
  const hoje = dataLocal()
  return lerJson<ContaNegocio[]>(chave, []).map((conta) => statusAtualizadoConta(conta, hoje))
}

export function gravarContasNegocio(barbeariaId: string, contas: ContaNegocio[]) {
  const chave = chaveStorageDaBarbearia(CHAVE_CONTAS_NEGOCIO, barbeariaId)
  const hoje = dataLocal()
  gravarJson(
    chave,
    contas.map((conta) => statusAtualizadoConta(conta, hoje)),
  )
}

export function criarContaNegocio(
  entrada: Omit<ContaNegocio, 'id' | 'status' | 'criadoEm'> & { status?: StatusConta },
): ContaNegocio {
  const hoje = dataLocal()
  return {
    ...entrada,
    id: `conta-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    status: entrada.status ?? (entrada.vencimento < hoje ? 'atrasada' : 'a-vencer'),
    criadoEm: new Date().toISOString(),
  }
}

export function formatarDataBr(dataIso: string): string {
  return dataParaDate(dataIso).toLocaleDateString('pt-BR')
}
