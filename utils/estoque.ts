import { chaveStorageDaBarbearia } from '@/lib/tenant'

export const CHAVE_ESTOQUE_PRODUTOS = 'barbergold-estoque-produtos'
export const CHAVE_ESTOQUE_MARCAS = 'barbergold-estoque-marcas'

export type ProdutoEstoque = {
  id: string
  nome: string
  marcaId?: string
  marcaNome?: string
  quantidade: number
  minimo: number
  unidade: string
  precoCusto?: number
  precoVenda?: number
  criadoEm: string
  atualizadoEm: string
}

export type MarcaEstoque = {
  id: string
  nome: string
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
    // ignora bloqueio de armazenamento
  }
}

export function chaveProdutosEstoque(barbeariaId: string): string {
  return chaveStorageDaBarbearia(CHAVE_ESTOQUE_PRODUTOS, barbeariaId)
}

export function chaveMarcasEstoque(barbeariaId: string): string {
  return chaveStorageDaBarbearia(CHAVE_ESTOQUE_MARCAS, barbeariaId)
}

export function lerProdutosEstoque(barbeariaId: string): ProdutoEstoque[] {
  const lista = lerJson<unknown[]>(chaveProdutosEstoque(barbeariaId), [])
  if (!Array.isArray(lista)) return []
  return lista.filter((item): item is ProdutoEstoque => {
    if (!item || typeof item !== 'object') return false
    const p = item as Partial<ProdutoEstoque>
    return typeof p.id === 'string' && typeof p.nome === 'string'
  })
}

export function gravarProdutosEstoque(barbeariaId: string, produtos: ProdutoEstoque[]) {
  gravarJson(chaveProdutosEstoque(barbeariaId), produtos)
}

export function lerMarcasEstoque(barbeariaId: string): MarcaEstoque[] {
  const lista = lerJson<unknown[]>(chaveMarcasEstoque(barbeariaId), [])
  if (!Array.isArray(lista)) return []
  return lista.filter((item): item is MarcaEstoque => {
    if (!item || typeof item !== 'object') return false
    const m = item as Partial<MarcaEstoque>
    return typeof m.id === 'string' && typeof m.nome === 'string'
  })
}

export function gravarMarcasEstoque(barbeariaId: string, marcas: MarcaEstoque[]) {
  gravarJson(chaveMarcasEstoque(barbeariaId), marcas)
}

export function criarIdEstoque(prefixo: string): string {
  return `${prefixo}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}
