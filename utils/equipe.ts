import { chaveStorageDaBarbearia } from '@/lib/tenant'

export type AcessoColaborador = 'ativo' | 'sem-acesso' | 'pendente'

export type MetadadosProfissional = {
  especialidade?: string
  email?: string
  telefone?: string
  admissao?: string
  acesso?: AcessoColaborador
}

export type GestorEquipe = {
  id: string
  nome: string
  email: string
  telefone: string
  papel: 'gestor' | 'vendas'
  ativo: boolean
  criadoEm: string
}

export type PreferenciasEquipe = {
  mostrarInativos: boolean
  restricoesAcesso: boolean
  metadados: Record<string, MetadadosProfissional>
  gestores: GestorEquipe[]
}

export const CHAVE_EQUIPE = 'barbergold-equipe-painel'

function preferenciasVazias(): PreferenciasEquipe {
  return {
    mostrarInativos: false,
    restricoesAcesso: false,
    metadados: {},
    gestores: [],
  }
}

function lerJson<T>(chave: string, fallback: T): T {
  try {
    const bruto = window.localStorage.getItem(chave)
    if (!bruto) return fallback
    return JSON.parse(bruto) as T
  } catch {
    return fallback
  }
}

export function lerPreferenciasEquipe(barbeariaId: string): PreferenciasEquipe {
  const chave = chaveStorageDaBarbearia(CHAVE_EQUIPE, barbeariaId)
  const salvo = lerJson<Partial<PreferenciasEquipe> | null>(chave, null)
  if (!salvo) return preferenciasVazias()
  return {
    ...preferenciasVazias(),
    ...salvo,
    metadados: salvo.metadados && typeof salvo.metadados === 'object' ? salvo.metadados : {},
    gestores: Array.isArray(salvo.gestores) ? salvo.gestores : [],
  }
}

export function gravarPreferenciasEquipe(barbeariaId: string, preferencias: PreferenciasEquipe) {
  const chave = chaveStorageDaBarbearia(CHAVE_EQUIPE, barbeariaId)
  try {
    window.localStorage.setItem(chave, JSON.stringify(preferencias))
  } catch {
    // ignora
  }
}

export function iniciaisNome(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean)
  if (partes.length === 0) return '?'
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase()
  return `${partes[0][0] ?? ''}${partes[partes.length - 1]?.[0] ?? ''}`.toUpperCase()
}
